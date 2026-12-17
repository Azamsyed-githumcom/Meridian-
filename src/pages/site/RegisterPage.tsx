import { useSearchParams } from "react-router-dom";
import { AuthForm } from "../../components/forms/AuthForm.js";
import { AuthShell } from "../../components/site/AuthShell.js";

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const role = (searchParams.get("role") ?? "BUYER") as "BUYER" | "SUPPLIER";
  const nextPath = searchParams.get("next") ?? undefined;

  return (
    <AuthShell
      mode="register"
      eyebrow="New account"
      title={<>Create your <em>account.</em></>}
      intro="Set up a free account to request quotes, track responses and manage your fleet's parts."
    >
      <AuthForm mode="register" defaultRole={role} nextPath={nextPath} />
    </AuthShell>
  );
}
