import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { SupplierProfileForm } from "@/components/forms/SupplierProfileForm.js";
import { DashboardSkeleton, ErrorBanner, PageHeader } from "@/components/dashboard/DashboardUI.js";
import { ArrowUpRight, CheckCircleIcon, ShieldCheck, StoreIcon } from "@/components/Icons.js";
import type { SupplierProfile } from "@/utils/types.js";

type ProfileResponse = { profile: SupplierProfile | null; completion: number };

const FIELD_LABELS: { key: keyof SupplierProfile; label: string }[] = [
  { key: "companyName", label: "Company name" },
  { key: "tagline", label: "Tagline" },
  { key: "description", label: "About the business" },
  { key: "location", label: "Location" },
  { key: "country", label: "Country" },
  { key: "website", label: "Website" },
  { key: "specialties", label: "Specialties" },
  { key: "foundedYear", label: "Founded year" },
  { key: "heroImageUrl", label: "Cover image" },
  { key: "logoUrl", label: "Logo" },
  { key: "phone", label: "Phone" },
  { key: "address", label: "Street address" },
  { key: "businessType", label: "Business type" },
];

export function DashboardProfilePage() {
  const { refresh } = useAuth();
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api
      .get<ProfileResponse>("/dashboard/profile")
      .then(setData)
      .catch(() => setError("Couldn't load your store profile. Please try again."));
  }, []);

  useEffect(load, [load]);

  const handleSaved = () => {
    load();
    refresh().catch(() => undefined);
  };

  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return <DashboardSkeleton rows={2} />;

  const { profile, completion } = data;
  const missing = FIELD_LABELS.filter(({ key }) => {
    const value = profile?.[key];
    return value === null || value === undefined || String(value).trim() === "";
  });

  return (
    <div className="sd-page">
      <PageHeader
        title="Store Profile"
        subtitle="This information appears on your public supplier page alongside approved products."
        actions={
          profile ? (
            <Link to={`/suppliers/${profile.slug}`} className="sd-btn sd-btn-ghost">
              View public storefront <ArrowUpRight className="sd-icon" />
            </Link>
          ) : undefined
        }
      />

      <div className="sd-grid sd-grid-profile">
        <section className="sd-card">
          <div className="sd-card-head">
            <div>
              <h2>Store details</h2>
              <p>Keep your capabilities, contact details, and branding up to date.</p>
            </div>
          </div>
          <SupplierProfileForm
            onSaved={handleSaved}
            values={{
              companyName: profile?.companyName ?? "",
              tagline: profile?.tagline ?? "",
              description: profile?.description ?? "",
              location: profile?.location ?? "",
              country: profile?.country ?? "",
              website: profile?.website ?? "",
              foundedYear: profile?.foundedYear ? String(profile.foundedYear) : "",
              specialties: profile?.specialties ?? "",
              heroImageUrl: profile?.heroImageUrl ?? "",
              logoUrl: profile?.logoUrl ?? "",
              phone: profile?.phone ?? "",
              contactName: profile?.contactName ?? "",
              address: profile?.address ?? "",
              businessType: profile?.businessType ?? "",
              employees: profile?.employees ?? "",
              certifications: profile?.certifications ?? "",
            }}
          />
        </section>

        <aside className="sd-stack">
          <div className="sd-card">
            <div className="sd-card-head">
              <div>
                <h2>Profile strength</h2>
                <p>Complete profiles build buyer trust.</p>
              </div>
              <StoreIcon className="sd-icon" />
            </div>
            <div className="sd-progress-value">{completion}%</div>
            <div className="sd-progress" aria-label={`Profile completeness ${completion}%`}>
              <span style={{ width: `${completion}%` }} />
            </div>
            {missing.length ? (
              <>
                <p className="sd-muted">Still missing:</p>
                <ul className="sd-check-list sd-check-list-missing">
                  {missing.slice(0, 6).map((item) => (
                    <li key={item.key}>{item.label}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="sd-muted"><CheckCircleIcon className="sd-icon sd-icon-green" /> Your profile is complete.</p>
            )}
          </div>

          <div className={`sd-card sd-verify-card ${profile?.verified ? "is-verified" : ""}`}>
            <ShieldCheck className="sd-icon-lg" />
            <div>
              <h3>{profile?.verified ? "Verified supplier" : "Verification pending"}</h3>
              <p>
                {profile?.verified
                  ? "Your business has been checked by the Hammer Industrial team and displays a verified badge."
                  : "Verification is managed by administrators after your profile and listings are reviewed."}
              </p>
            </div>
          </div>

          <div className="sd-card">
            <div className="sd-card-head"><div><h2>Buyer trust checklist</h2></div></div>
            <ul className="sd-check-list">
              <li>Company name, location, and contact details</li>
              <li>Clear description of parts and capabilities</li>
              <li>Cover image and logo that represent your brand</li>
              <li>Specialties buyers can search for</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
