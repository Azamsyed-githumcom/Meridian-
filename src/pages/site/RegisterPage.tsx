import { useSearchParams } from "react-router-dom";
import { AuthForm } from "../../components/forms/AuthForm.js";
import { AuthShell } from "../../components/site/AuthShell.js";

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const role = searchParams.get("role") === "SUPPLIER" ? "SUPPLIER" : "BUYER";
  const nextPath = searchParams.get("next") ?? undefined;

  return (
    <AuthShell
      mode="register"
      eyebrow="New account"
      title={<>Create your <em>account.</em></>}
      intro={
        role === "SUPPLIER"
          ? "Create a supplier account to list products, manage inquiries and grow your storefront."
          : "Set up a free account to request quotes, track responses and manage your fleet's parts."
      }
    >
      <AuthForm mode="register" defaultRole={role} nextPath={nextPath} />
    </AuthShell>
  );
}
