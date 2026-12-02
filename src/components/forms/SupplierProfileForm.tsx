import { useState } from "react";
import { api, ApiError } from "@/utils/api.js";
import { FieldError } from "./FieldError.js";
import { ArrowRight } from "../Icons.js";
import type { ApiState } from "@/utils/types.js";

export type SupplierProfileValues = {
  companyName: string;
  tagline: string;
  description: string;
  location: string;
  country: string;
  website: string;
  foundedYear: string;
  specialties: string;
  heroImageUrl: string;
};

export function SupplierProfileForm({
  values,
  onSaved,
}: {
  values: SupplierProfileValues;
  onSaved?: () => void;
}) {
  const [state, setState] = useState<ApiState>({ status: "idle" });
  const [pending, setPending] = useState(false);
  const [hero, setHero] = useState(values.heroImageUrl);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setState({ status: "idle" });
    const form = new FormData(e.currentTarget);
    try {
      const res = await api.put<{ status: string; message: string }>("/account/supplier-profile", Object.fromEntries(form));
      setState({ status: "success", message: res.message });
      onSaved?.();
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
        <label className="field"><span>Company name</span><input name="companyName" defaultValue={values.companyName} required /><FieldError errors={state.errors?.companyName} /></label>
        <label className="field"><span>Tagline</span><input name="tagline" defaultValue={values.tagline} required /><FieldError errors={state.errors?.tagline} /></label>
      </div>
      <label className="field"><span>About the studio</span><textarea name="description" rows={6} defaultValue={values.description} required /><FieldError errors={state.errors?.description} /></label>
      <div className="form-row">
        <label className="field"><span>Location</span><input name="location" defaultValue={values.location} required /><FieldError errors={state.errors?.location} /></label>
        <label className="field"><span>Country</span><input name="country" defaultValue={values.country} required /><FieldError errors={state.errors?.country} /></label>
      </div>
      <div className="form-row three">
        <label className="field"><span>Website</span><input name="website" defaultValue={values.website} placeholder="https://" /><FieldError errors={state.errors?.website} /></label>
        <label className="field"><span>Founded</span><input name="foundedYear" type="number" min="1800" max="2100" defaultValue={values.foundedYear} /><FieldError errors={state.errors?.foundedYear} /></label>
        <label className="field"><span>Specialties</span><input name="specialties" defaultValue={values.specialties} placeholder="Furniture, Lighting" /><FieldError errors={state.errors?.specialties} /></label>
      </div>
      <label className="field">
        <span>Cover image URL</span>
        <input
          name="heroImageUrl"
          defaultValue={values.heroImageUrl}
          placeholder="https://…"
          onChange={(e) => setHero(e.target.value)}
        />
        <FieldError errors={state.errors?.heroImageUrl} />
      </label>
      {hero && /^https?:\/\//i.test(hero) && (
        <div className="profile-image-preview">
          <img src={hero} alt="Studio cover preview" style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }} />
          <span>Cover preview</span>
        </div>
      )}
      <button type="submit" className="button-dark" disabled={pending} aria-busy={pending}>
        {pending ? "Saving…" : "Save studio profile"} <ArrowRight className="icon-16" />
      </button>
    </form>
  );
}
