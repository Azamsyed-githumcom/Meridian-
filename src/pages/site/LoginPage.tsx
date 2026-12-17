import { useSearchParams } from "react-router-dom";
import { AuthForm } from "../../components/forms/AuthForm.js";
import { AuthShell } from "../../components/site/AuthShell.js";

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") ?? undefined;

  return (
    <AuthShell
      mode="login"
      eyebrow="Account access"
      title={<>Welcome <em>back.</em></>}
      intro="Sign in to manage quotes, equipment details and part requests."
    >
      <AuthForm mode="login" nextPath={nextPath} />
    </AuthShell>
  );
}
