import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { AuthShell } from "@/components/site/AuthShell.js";
import { FieldError } from "@/components/forms/FieldError.js";
import { ArrowRight, EyeIcon, EyeOffIcon } from "@/components/Icons.js";
import type { ApiState } from "@/utils/types.js";

export function AdminLoginPage() {
  const { user, loading, refresh } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState<ApiState>({ status: "idle" });
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (!loading && user?.role === "ADMIN") {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setState({ status: "idle" });
    const form = new FormData(e.currentTarget);

    try {
      const res = await api.post<{ status: string; redirect: string }>("/auth/admin-login", {
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
      });
      await refresh();
      navigate(res.redirect.startsWith("/admin") ? res.redirect : "/admin", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setState({ status: "error", message: err.message, errors: err.errors });
      } else {
        setState({ status: "error", message: "Something went wrong. Please try again." });
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell
      mode="login"
      eyebrow="Administrator access"
      title={<>Admin <em>sign in.</em></>}
      intro="Restricted Hammer Industrial administration workspace. Sign in with an approved administrator account."
    >
      <form onSubmit={handleSubmit} className="auth-form">
        {state.message && (
          <div className={`form-message ${state.status}`} role="status">
            {state.message}
          </div>
        )}

        <label className="field">
          <span>Administrator email</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="admin@company.com"
            required
          />
          <FieldError errors={state.errors?.email} />
        </label>

        <label className="field">
          <span>Password</span>
          <div className="auth-password">
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Your password"
              required
            />
            <button
              type="button"
              className="auth-password__toggle"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
          <FieldError errors={state.errors?.password} />
        </label>

        <button type="submit" className="button-dark wide" disabled={pending} aria-busy={pending}>
          {pending ? "Signing in…" : "Sign in to administration"} <ArrowRight className="icon-16" />
        </button>

        <p className="auth-switch">
          <Link to="/login">Return to standard sign in</Link>
        </p>
        <p className="auth-terms">
          Only active administrator accounts can continue. Buyer and supplier accounts are rejected.
        </p>
      </form>
    </AuthShell>
  );
}
