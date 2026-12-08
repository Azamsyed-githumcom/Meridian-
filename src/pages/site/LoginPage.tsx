import { useSearchParams } from "react-router-dom";
import { AuthForm } from "../../components/forms/AuthForm.js";

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") ?? undefined;

  return (
    <div className="auth-page">
      <div className="auth-panel">
        <div className="auth-panel-head">
          <span className="section-number">Account access</span>
          <h2>Welcome<br /><em>back.</em></h2>
          <p>Sign in to manage quotes, equipment details and part requests.</p>
        </div>
        <AuthForm mode="login" nextPath={nextPath} />
      </div>
    </div>
  );
}
