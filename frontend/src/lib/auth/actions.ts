"use server";

import { redirect } from "next/navigation";

import type { AuthActionState } from "@/lib/auth/types";
import { getSiteUrl } from "@/lib/auth/site-url";
import {
  isValidEmail,
  isValidNewPassword,
  normalizeEmail,
  safeNextPath,
} from "@/lib/auth/validation";
import { syncProfileFromAuthUser } from "@/lib/auth/profile-sync";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const invalidRegistration = "Unable to start registration. Check the details or try signing in.";
const invalidCredentials = "Email or password is incorrect.";

function callbackUrl(next: "/app" | "/reset-password"): string {
  const url = new URL("/auth/callback", getSiteUrl());
  url.searchParams.set("next", next);
  return url.toString();
}

function textField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function passwordField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function registerAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const fullName = textField(formData, "fullName").slice(0, 160);
  const email = normalizeEmail(textField(formData, "email"));
  const password = passwordField(formData, "password");
  const passwordConfirmation = passwordField(formData, "passwordConfirmation");

  if (!isValidEmail(email)) return { error: "Enter a valid email address." };
  if (!isValidNewPassword(password)) {
    return { error: "Use 12–128 characters with an uppercase letter, lowercase letter, and number." };
  }
  if (password !== passwordConfirmation) return { error: "Passwords do not match." };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: callbackUrl("/app"),
      data: fullName ? { full_name: fullName } : {},
    },
  });

  if (error || !data.user) return { error: invalidRegistration };

  // Supabase returns an empty identities array for an existing address when
  // email enumeration protection is enabled. Do not sync caller data then.
  const isNewIdentity = Boolean(data.session || data.user.identities?.length);
  if (isNewIdentity) {
    try {
      await syncProfileFromAuthUser(data.user);
    } catch {
      // The verification callback retries this idempotent sync after confirmation.
      console.error("Profile synchronization will be retried after verification.");
    }
  }

  if (data.session) redirect("/app");
  redirect("/verify-email");
}

export async function loginAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = normalizeEmail(textField(formData, "email"));
  const password = passwordField(formData, "password");
  const nextPath = safeNextPath(textField(formData, "next"));
  if (!isValidEmail(email) || !password) return { error: invalidCredentials };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: invalidCredentials };

  try {
    await syncProfileFromAuthUser(data.user);
  } catch {
    await supabase.auth.signOut({ scope: "local" });
    return { error: "Sign-in could not be completed. Please try again shortly." };
  }
  redirect(nextPath);
}

export async function logoutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "global" });
  redirect("/login");
}

export async function forgotPasswordAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = normalizeEmail(textField(formData, "email"));
  if (!isValidEmail(email)) return { error: "Enter a valid email address." };

  const supabase = await createSupabaseServerClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: callbackUrl("/reset-password"),
  });
  // Keep the response the same whether or not the address has an account.
  return { message: "If an account matches that address, a password reset email will arrive shortly." };
}

export async function updatePasswordAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const password = passwordField(formData, "password");
  const passwordConfirmation = passwordField(formData, "passwordConfirmation");
  if (!isValidNewPassword(password)) {
    return { error: "Use 12–128 characters with an uppercase letter, lowercase letter, and number." };
  }
  if (password !== passwordConfirmation) return { error: "Passwords do not match." };

  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { error: "This reset link is invalid or has expired. Request a new one." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Password could not be updated. Request a new reset link and try again." };
  redirect("/app");
}
