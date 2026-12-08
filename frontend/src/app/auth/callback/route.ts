import { NextResponse, type NextRequest } from "next/server";

import { authCallbackNextPath } from "@/lib/auth/validation";
import { getSiteUrl } from "@/lib/auth/site-url";
import { syncProfileFromAuthUser } from "@/lib/auth/profile-sync";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const callbackUrl = new URL(request.url);
  const code = callbackUrl.searchParams.get("code");
  const destination = authCallbackNextPath(callbackUrl.searchParams.get("next"));
  const supabase = await createSupabaseServerClient();

  if (!code) {
    const loginUrl = new URL("/login", getSiteUrl());
    loginUrl.searchParams.set("flow", "failed");
    return NextResponse.redirect(loginUrl);
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    const loginUrl = new URL("/login", getSiteUrl());
    loginUrl.searchParams.set("flow", "failed");
    return NextResponse.redirect(loginUrl);
  }

  try {
    await syncProfileFromAuthUser(data.user);
  } catch {
    // A later sign-in retries the idempotent profile upsert.
    console.error("Profile synchronization will be retried at sign-in.");
  }

  return NextResponse.redirect(new URL(destination, getSiteUrl()));
}
