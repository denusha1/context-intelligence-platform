import { redirect } from "next/navigation";
import Link from "next/link";

import { logoutAction } from "@/lib/auth/actions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type BackendUser = { id: string; email: string | null; role: "authenticated" };

async function loadBackendUser(): Promise<BackendUser> {
  const supabase = await createSupabaseServerClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || !claims?.claims?.sub) redirect("/login?expired=1");

  // The cookie-backed session is used only to forward its access token. FastAPI
  // verifies the signature, issuer, audience, expiry, and user role itself.
  const { data: session } = await supabase.auth.getSession();
  if (!session.session?.access_token) redirect("/login?expired=1");

  const apiBase = (process.env.API_INTERNAL_BASE_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");
  let response: Response;
  try {
    response = await fetch(`${apiBase}/auth/me`, {
      headers: { Authorization: `Bearer ${session.session.access_token}` },
      cache: "no-store",
    });
  } catch {
    throw new Error("The account service is temporarily unavailable.");
  }
  if (response.status === 401) redirect("/login?expired=1");
  if (!response.ok) throw new Error("The account service is temporarily unavailable.");
  return (await response.json()) as BackendUser;
}

export default async function WorkspacePage() {
  const user = await loadBackendUser();
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-8 sm:px-10">
      <header className="flex items-center justify-between border-b pb-5">
        <Link href="/" className="font-semibold tracking-tight">Context Intelligence <span className="text-blue-600">Platform</span></Link>
        <form action={logoutAction}><button className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800">Sign out</button></form>
      </header>
      <section className="py-14">
        <p className="text-sm font-medium text-blue-600">Workspace access confirmed</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Welcome to CIP</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-300">You are signed in as {user.email ?? "an authenticated user"}.</p>
        <p className="mt-8 rounded-xl border bg-white p-5 text-sm text-slate-600 dark:bg-slate-900 dark:text-slate-300">
          Your Supabase session was verified by the API. Your workspace features will appear here as they are enabled.
        </p>
      </section>
    </main>
  );
}
