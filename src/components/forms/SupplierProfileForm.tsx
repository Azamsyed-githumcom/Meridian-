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
  logoUrl?: string;
  phone?: string;
  contactName?: string;
  address?: string;
  businessType?: string;
  employees?: string;
  certifications?: string;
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
  const [logo, setLogo] = useState(values.logoUrl ?? "");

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
    <form onSubmit={handleSubmit} className="stack-form sd-profile-form">
      {state.message && <div className={`form-message ${state.status}`} role="status">{state.message}</div>}

      <fieldset className="sd-fieldset">
        <legend>Business identity</legend>
        <div className="form-row">
          <label className="field">
            <span>Company name *</span>
            <input name="companyName" defaultValue={values.companyName} required />
            <FieldError errors={state.errors?.companyName} />
          </label>
          <label className="field">
            <span>Tagline *</span>
            <input name="tagline" defaultValue={values.tagline} required />
            <FieldError errors={state.errors?.tagline} />
          </label>
        </div>
        <label className="field">
          <span>About the business *</span>
          <textarea name="description" rows={5} defaultValue={values.description} required />
          <FieldError errors={state.errors?.description} />
        </label>
        <div className="form-row three">
          <label className="field">
            <span>Business type</span>
            <input name="businessType" defaultValue={values.businessType ?? ""} placeholder="e.g. Manufacturer, Distributor" />
            <FieldError errors={state.errors?.businessType} />
          </label>
          <label className="field">
            <span>Team size</span>
            <input name="employees" defaultValue={values.employees ?? ""} placeholder="e.g. 50–100" />
            <FieldError errors={state.errors?.employees} />
          </label>
          <label className="field">
            <span>Founded</span>
            <input name="foundedYear" type="number" min="1800" max="2100" defaultValue={values.foundedYear} />
            <FieldError errors={state.errors?.foundedYear} />
          </label>
        </div>
        <div className="form-row">
          <label className="field">
            <span>Specialties</span>
            <input name="specialties" defaultValue={values.specialties} placeholder="Hydraulic pumps, Undercarriage" />
            <FieldError errors={state.errors?.specialties} />
          </label>
          <label className="field">
            <span>Certifications</span>
            <input name="certifications" defaultValue={values.certifications ?? ""} placeholder="ISO 9001, OEM authorised" />
            <FieldError errors={state.errors?.certifications} />
          </label>
        </div>
      </fieldset>

      <fieldset className="sd-fieldset">
        <legend>Contact &amp; location</legend>
        <div className="form-row">
          <label className="field">
            <span>Primary contact name</span>
            <input name="contactName" defaultValue={values.contactName ?? ""} placeholder="Full name" />
            <FieldError errors={state.errors?.contactName} />
          </label>
          <label className="field">
            <span>Phone</span>
            <input name="phone" defaultValue={values.phone ?? ""} placeholder="+1 555 000 0000" />
            <FieldError errors={state.errors?.phone} />
          </label>
        </div>
        <div className="form-row">
          <label className="field">
            <span>Location *</span>
            <input name="location" defaultValue={values.location} placeholder="City, Province/State" required />
            <FieldError errors={state.errors?.location} />
          </label>
          <label className="field">
            <span>Country *</span>
            <input name="country" defaultValue={values.country} required />
            <FieldError errors={state.errors?.country} />
          </label>
        </div>
        <label className="field">
          <span>Street address</span>
          <input name="address" defaultValue={values.address ?? ""} placeholder="Street, unit, postal code" />
          <FieldError errors={state.errors?.address} />
        </label>
        <label className="field">
          <span>Website</span>
          <input name="website" defaultValue={values.website} placeholder="https://" />
          <FieldError errors={state.errors?.website} />
        </label>
      </fieldset>

      <fieldset className="sd-fieldset">
        <legend>Branding</legend>
        <div className="form-row">
          <label className="field">
            <span>Logo URL</span>
            <input name="logoUrl" value={logo} onChange={(e) => setLogo(e.target.value)} placeholder="https://…" />
            <FieldError errors={state.errors?.logoUrl} />
          </label>
          <label className="field">
            <span>Cover image URL</span>
            <input name="heroImageUrl" value={hero} onChange={(e) => setHero(e.target.value)} placeholder="https://…" />
            <FieldError errors={state.errors?.heroImageUrl} />
          </label>
        </div>
        {(logo || hero) && (
          <div className="sd-brand-previews">
            {logo && /^https?:\/\//i.test(logo) && (
              <div className="profile-image-preview sd-logo-preview">
                <img src={logo} alt="Logo preview" />
                <span>Logo</span>
              </div>
            )}
            {hero && /^https?:\/\//i.test(hero) && (
              <div className="profile-image-preview">
                <img src={hero} alt="Cover preview" style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }} />
                <span>Cover preview</span>
              </div>
            )}
          </div>
        )}
      </fieldset>

      <button type="submit" className="sd-btn sd-btn-primary" disabled={pending} aria-busy={pending}>
        {pending ? "Saving…" : "Save store profile"} <ArrowRight className="icon-16" />
      </button>
    </form>
  );
}
