import Link from "next/link";

import { AuthPanel } from "@/components/auth/auth-panel";

export default function VerifyEmailPage() {
  return (
    <AuthPanel title="Check your inbox" description="Use the verification link in your email to finish setting up your account.">
      <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
        After you verify your email, we&apos;ll securely return you to your workspace. If you don&apos;t see the message, check your spam folder.
      </p>
      <Link className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-lg border text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800" href="/login">
        Back to sign in
      </Link>
    </AuthPanel>
  );
}
