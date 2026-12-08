import { AuthPanel } from "@/components/auth/auth-panel";
import { RegisterForm } from "@/components/auth/auth-forms";

export default function RegisterPage() {
  return (
    <AuthPanel title="Create your account" description="Start connecting your engineering team's knowledge.">
      <RegisterForm />
    </AuthPanel>
  );
}
