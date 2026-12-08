import { AuthPanel } from "@/components/auth/auth-panel";
import { LoginForm } from "@/components/auth/auth-forms";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; expired?: string; flow?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthPanel title="Welcome back" description="Sign in to continue to your workspace.">
      {params.expired === "1" && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100" role="status">
          Your session expired. Sign in again to continue.
        </p>
      )}
      {params.flow === "failed" && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100" role="status">
          That link is invalid or has expired. Request a new one and try again.
        </p>
      )}
      <LoginForm next={params.next} />
    </AuthPanel>
  );
}
