import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { SupplierProfileForm } from "../../components/forms/SupplierProfileForm.js";
import { ArrowUpRight } from "../../components/Icons.js";
import type { SupplierProfile } from "@/utils/types.js";

export function DashboardProfilePage() {
  const [profile, setProfile] = useState<SupplierProfile | null | undefined>(undefined);

  const load = () => {
    api.get<{ profile: SupplierProfile | null }>("/dashboard/profile")
      .then((d) => setProfile(d.profile))
      .catch(console.error);
  };

  useEffect(load, []);

  if (profile === undefined) {
    return (
      <div className="route-loading">
        <div className="loading-lines" style={{ padding: "40px 0" }}>
          <div className="loading-line title" />
          <div className="loading-line medium" />
        </div>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <header className="workspace-hero compact">
        <div>
          <span className="section-number">Studio profile / Public dossier</span>
          <h1>How buyers<br /><em>see you.</em></h1>
          <p>This information appears on your public supplier page alongside approved products.</p>
        </div>
        {profile && (
          <Link to={`/suppliers/${profile.slug}`} className="text-link">View public page <ArrowUpRight className="icon-16" /></Link>
        )}
      </header>

      <div className="profile-editor-layout">
        <section className="workspace-block">
          <div className="block-heading"><span>Studio details</span><h2>Build trust with specifics.</h2></div>
          <SupplierProfileForm
            onSaved={load}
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
            }}
          />
        </section>
        <aside className="workspace-aside">
          <div className="side-card">
            <span className="section-number">Profile checklist</span>
            <ul className="checklist">
              <li>Company name and location</li>
              <li>Clear description of production</li>
              <li>Cover image that represents the studio</li>
              <li>Specialties buyers can search for</li>
            </ul>
          </div>
          <div className="side-card side-card-dark">
            <span className="section-number">Review badge</span>
            <h3>{profile?.verified ? "Verified studio" : "Verification pending"}</h3>
            <p>{profile?.verified ? "Your studio has been checked by the Hammer Industrial team." : "Verification is managed by administrators after your profile is complete."}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
