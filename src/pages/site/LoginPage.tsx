import { useSearchParams } from "react-router-dom";
import { AuthForm } from "../../components/forms/AuthForm.js";
import { AuthShell } from "../../components/site/AuthShell.js";

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get("role");
  const role = roleParam === "SUPPLIER" ? "SUPPLIER" : "BUYER";
  const nextPath = searchParams.get("next") ?? undefined;

  return (
    <AuthShell
      mode="login"
      eyebrow="Account access"
      title={<>Welcome <em>back.</em></>}
      intro={
        role === "SUPPLIER"
          ? "Sign in to manage your listings, inquiries and supplier profile."
          : "Sign in to manage quotes, parts lists and part requests."
      }
    >
      <AuthForm mode="login" defaultRole={role} nextPath={nextPath} />
    </AuthShell>
  );
}
