import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createSupabaseServerClient: vi.fn(),
  syncProfileFromAuthUser: vi.fn(),
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  getClaims: vi.fn(),
  updateUser: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: mocks.createSupabaseServerClient,
}));
vi.mock("@/lib/auth/profile-sync", () => ({
  syncProfileFromAuthUser: mocks.syncProfileFromAuthUser,
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT_TO:${path}`);
  },
}));

import {
  forgotPasswordAction,
  loginAction,
  logoutAction,
  registerAction,
  updatePasswordAction,
} from "./actions";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  Object.entries(fields).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("Supabase authentication actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createSupabaseServerClient.mockResolvedValue({
      auth: {
        signUp: mocks.signUp,
        signInWithPassword: mocks.signInWithPassword,
        signOut: mocks.signOut,
        resetPasswordForEmail: mocks.resetPasswordForEmail,
        getClaims: mocks.getClaims,
        updateUser: mocks.updateUser,
      },
    });
    mocks.syncProfileFromAuthUser.mockResolvedValue(undefined);
  });

  it("registers with Supabase, syncs the returned identity, and starts email verification", async () => {
    const user = { id: "verified-by-supabase", identities: [{}], user_metadata: { full_name: "Test Person" } };
    mocks.signUp.mockResolvedValue({ data: { user, session: null }, error: null });
    const data = form({
      email: " Person@Example.com ",
      password: "SecurePassword42",
      passwordConfirmation: "SecurePassword42",
      fullName: "Test Person",
    });

    await expect(registerAction({}, data)).rejects.toThrow("REDIRECT_TO:/verify-email");
    expect(mocks.signUp).toHaveBeenCalledWith(expect.objectContaining({ email: "person@example.com" }));
    expect(mocks.syncProfileFromAuthUser).toHaveBeenCalledWith(user);
  });

  it("rejects invalid registration before calling Supabase", async () => {
    const result = await registerAction(
      {},
      form({ email: "not-an-email", password: "weak", passwordConfirmation: "different" }),
    );
    expect(result.error).toMatch(/valid email/i);
    expect(mocks.signUp).not.toHaveBeenCalled();
  });

  it("uses a generic error for invalid login credentials", async () => {
    mocks.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: new Error("Invalid login credentials for existing account"),
    });
    const result = await loginAction(
      {},
      form({ email: "member@example.com", password: "guess", next: "https://attacker.example" }),
    );
    expect(result.error).toBe("Email or password is incorrect.");
    expect(result.error).not.toContain("existing account");
  });

  it("signs in, synchronizes the verified profile, and only redirects internally", async () => {
    const user = { id: "auth-issued-user", user_metadata: { full_name: "Member" } };
    mocks.signInWithPassword.mockResolvedValue({ data: { user }, error: null });
    await expect(
      loginAction(
        {},
        form({ email: "member@example.com", password: "correct", next: "//attacker.example" }),
      ),
    ).rejects.toThrow("REDIRECT_TO:/app");
    expect(mocks.syncProfileFromAuthUser).toHaveBeenCalledWith(user);
  });

  it("does not reveal whether a password-reset email has an account", async () => {
    mocks.resetPasswordForEmail.mockResolvedValue({ error: new Error("No user") });
    const result = await forgotPasswordAction({}, form({ email: "member@example.com" }));
    expect(result.message).toMatch(/if an account matches/i);
    expect(result.message).not.toContain("No user");
  });

  it("updates passwords only for an authenticated recovery session", async () => {
    mocks.getClaims.mockResolvedValue({ data: { claims: { sub: "user-id" } }, error: null });
    mocks.updateUser.mockResolvedValue({ error: null });
    await expect(
      updatePasswordAction(
        {},
        form({ password: "NewSecurePassword42", passwordConfirmation: "NewSecurePassword42" }),
      ),
    ).rejects.toThrow("REDIRECT_TO:/app");
    expect(mocks.updateUser).toHaveBeenCalledWith({ password: "NewSecurePassword42" });
  });

  it("clears the Supabase session on logout", async () => {
    mocks.signOut.mockResolvedValue({ error: null });
    await expect(logoutAction()).rejects.toThrow("REDIRECT_TO:/login");
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "global" });
  });
});
