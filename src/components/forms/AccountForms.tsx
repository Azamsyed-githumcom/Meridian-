import { useState } from "react";
import { api, ApiError } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { FieldError } from "./FieldError.js";
import { ArrowRight } from "../Icons.js";
import type { ApiState } from "@/utils/types.js";

type ProfileValues = {
  name: string;
  company: string;
  country: string;
  city: string;
  phone: string;
  bio: string;
};

export function ProfileForm({ values }: { values: ProfileValues }) {
  const { refresh } = useAuth();
  const [state, setState] = useState<ApiState>({ status: "idle" });
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setState({ status: "idle" });
    const form = new FormData(e.currentTarget);
    try {
      const res = await api.put<{ status: string; message: string }>("/account/profile", Object.fromEntries(form));
      await refresh();
      setState({ status: "success", message: res.message });
    } catch (err) {
      if (err instanceof ApiError) setState({ status: "error", message: err.message, errors: err.errors });
      else setState({ status: "error", message: "Something went wrong." });
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="stack-form">
      {state.message && <div className={`form-message ${state.status}`} role="status">{state.message}</div>}
      <div className="form-row">
        <label className="field"><span>Full name</span><input name="name" defaultValue={values.name} required /><FieldError errors={state.errors?.name} /></label>
        <label className="field"><span>Company</span><input name="company" defaultValue={values.company} /></label>
      </div>
      <div className="form-row">
        <label className="field"><span>Country</span><input name="country" defaultValue={values.country} /></label>
        <label className="field"><span>City</span><input name="city" defaultValue={values.city} /></label>
      </div>
      <div className="form-row">
        <label className="field"><span>Phone</span><input name="phone" defaultValue={values.phone} /></label>
      </div>
      <label className="field"><span>About your work</span><textarea name="bio" rows={4} defaultValue={values.bio} placeholder="What are you sourcing, and for whom?" /><FieldError errors={state.errors?.bio} /></label>
      <button type="submit" className="button-dark" disabled={pending} aria-busy={pending}>
        {pending ? "Saving…" : "Save profile"} <ArrowRight className="icon-16" />
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, setState] = useState<ApiState>({ status: "idle" });
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setState({ status: "idle" });
    const form = new FormData(e.currentTarget);
    try {
      const res = await api.put<{ status: string; message: string }>("/account/password", Object.fromEntries(form));
      setState({ status: "success", message: res.message });
      (e.currentTarget as HTMLFormElement).reset();
    } catch (err) {
      if (err instanceof ApiError) setState({ status: "error", message: err.message, errors: err.errors });
      else setState({ status: "error", message: "Something went wrong." });
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="stack-form">
      {state.message && <div className={`form-message ${state.status}`} role="status">{state.message}</div>}
      <label className="field">
        <span>Current password</span>
        <input name="currentPassword" type="password" autoComplete="current-password" required />
        <FieldError errors={state.errors?.currentPassword} />
      </label>
      <label className="field">
        <span>New password</span>
        <input name="newPassword" type="password" autoComplete="new-password" minLength={8} required />
        <FieldError errors={state.errors?.newPassword} />
      </label>
      <button type="submit" className="button-dark" disabled={pending} aria-busy={pending}>
        {pending ? "Updating…" : "Update password"} <ArrowRight className="icon-16" />
      </button>
    </form>
  );
}
