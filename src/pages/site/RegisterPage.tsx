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
          <h2>Join the<br /><em>index.</em></h2>
          <p>Create your Meridian account to start sourcing or listing products.</p>
        </div>
        <AuthForm mode="register" defaultRole={role} />
      </div>
    </div>
  );
}
