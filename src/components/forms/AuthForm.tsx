import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { FieldError } from "./FieldError.js";
import { ArrowRight, EyeIcon, EyeOffIcon } from "../Icons.js";
import type { ApiState } from "@/utils/types.js";

function buildQuery(role: "BUYER" | "SUPPLIER", nextPath?: string) {
  const params = new URLSearchParams({ role });
  if (nextPath) params.set("next", nextPath);
  return `?${params.toString()}`;
}

export function AuthForm({
  mode,
  defaultRole = "BUYER",
  nextPath,
}: {
  mode: "login" | "register";
  defaultRole?: "BUYER" | "SUPPLIER";
  nextPath?: string;
}) {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<"BUYER" | "SUPPLIER">(defaultRole);
  const [state, setState] = useState<ApiState>({ status: "idle" });
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const destinationFor = (res: { redirect: string }, selectedRole: "BUYER" | "SUPPLIER") => {
    const safeNext =
      nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : null;
    if (selectedRole === "SUPPLIER") {
      return safeNext && safeNext.startsWith("/dashboard") ? safeNext : res.redirect;
    }
    return safeNext ?? res.redirect;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setState({ status: "idle" });
    const workspaceTab = mode === "login" ? window.open("about:blank", "_blank") : null;
    if (workspaceTab) {
      workspaceTab.document.title = "Signing in…";
      workspaceTab.document.body.textContent = "Signing in to your workspace…";
    }
    const form = new FormData(e.currentTarget);
    const body = Object.fromEntries(form.entries());
    if (mode === "login") delete body.role;

    try {
      const res = await api.post<{ status: string; redirect: string }>(
        mode === "login" ? "/auth/login" : "/auth/register",
        body,
      );
      await refresh();
      const destination = destinationFor(res, role);
      if (workspaceTab && !workspaceTab.closed) {
        workspaceTab.opener = null;
        workspaceTab.location.replace(new URL(destination, window.location.origin).toString());
        setState({ status: "success", message: "Your workspace has opened in a new tab." });
      } else {
        navigate(destination);
      }
    } catch (err) {
      if (workspaceTab && !workspaceTab.closed) workspaceTab.close();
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
    <form onSubmit={handleSubmit} className="auth-form">
      {state.message && (
        <div className={`form-message ${state.status}`} role="status">
          {state.message}
        </div>
      )}

      <fieldset className="role-select">
        <legend>{mode === "login" ? "Sign in as" : "I am joining as"}</legend>
        <div className="role-options">
          <label className={role === "BUYER" ? "selected" : ""}>
            <input
              type="radio"
              name="role"
              value="BUYER"
              checked={role === "BUYER"}
              onChange={() => setRole("BUYER")}
            />
            <span className="role-index">01</span>
            <strong>Buyer</strong>
            <small>{mode === "login" ? "Request quotes & track orders" : "Source and inquire"}</small>
          </label>
          <label className={role === "SUPPLIER" ? "selected" : ""}>
            <input
              type="radio"
              name="role"
              value="SUPPLIER"
              checked={role === "SUPPLIER"}
              onChange={() => setRole("SUPPLIER")}
            />
            <span className="role-index">02</span>
            <strong>Supplier</strong>
            <small>{mode === "login" ? "Manage listings & inquiries" : "List and manage"}</small>
          </label>
        </div>
      </fieldset>

      <div className="form-row">
        {mode === "register" && (
          <label className="field">
            <span>Full name</span>
            <input name="name" autoComplete="name" placeholder="Your name" required />
            <FieldError errors={state.errors?.name} />
          </label>
        )}
        <label className="field">
          <span>Email address</span>
          <input name="email" type="email" autoComplete="email" placeholder="you@company.com" required />
          <FieldError errors={state.errors?.email} />
        </label>
      </div>

      {mode === "register" && (
        <div className="form-row">
          <label className="field">
            <span>Company {role === "SUPPLIER" && <i>required</i>}</span>
            <input name="company" autoComplete="organization" placeholder="Company name" required={role === "SUPPLIER"} />
            <FieldError errors={state.errors?.company} />
          </label>
          <label className="field">
            <span>Country</span>
            <input name="country" autoComplete="country-name" placeholder="Where you are based" />
            <FieldError errors={state.errors?.country} />
          </label>
        </div>
      )}

      <label className="field">
        <span>Password</span>
        <div className="auth-password">
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder={mode === "login" ? "Your password" : "At least 8 characters"}
            minLength={mode === "register" ? 8 : undefined}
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
        {pending
          ? mode === "login" ? "Signing in…" : "Creating account…"
          : mode === "login" ? "Sign in to Hammer Industrial" : "Create my account"}{" "}
        <ArrowRight className="icon-16" />
      </button>

      <p className="auth-switch">
        {mode === "login" ? (
          <>New to Hammer Industrial? <Link to={`/register${buildQuery(role, nextPath)}`}>Create an account</Link></>
        ) : (
          <>Already registered? <Link to={`/login${buildQuery(role, nextPath)}`}>Sign in</Link></>
        )}
      </p>

      <p className="auth-terms">
        By continuing, you agree to our <Link to="/terms">Terms</Link> and{" "}
        <Link to="/privacy">Privacy Policy</Link>.
      </p>

      <p className="auth-terms">Google sign-in is unavailable in this local build. Please use your email and password.</p>
    </form>
  );
}
