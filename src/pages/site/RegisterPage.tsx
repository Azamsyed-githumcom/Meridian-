import { useSearchParams } from "react-router-dom";
import { AuthForm } from "../../components/forms/AuthForm.js";

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const role = (searchParams.get("role") ?? "BUYER") as "BUYER" | "SUPPLIER";

  return (
    <div className="auth-page">
      <div className="auth-panel">
        <div className="auth-panel-head">
          <span className="section-number">New account</span>
          <h2>Create your<br /><em>account.</em></h2>
          <p>Create an account to manage quotes, fleet parts and supplier information.</p>
        </div>
        <AuthForm mode="register" defaultRole={role} />
      </div>
    </div>
  );
}
