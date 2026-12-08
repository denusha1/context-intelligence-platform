import { AuthPanel } from "@/components/auth/auth-panel";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";

export default function ForgotPasswordPage() {
  return (
    <AuthPanel title="Reset your password" description="We'll send reset instructions if an account matches that address.">
      <ForgotPasswordForm />
    </AuthPanel>
  );
}
