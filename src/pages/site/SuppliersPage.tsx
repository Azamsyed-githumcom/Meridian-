import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ArrowUpRight } from "../../components/Icons.js";
import { initials } from "@/utils/utils.js";
import type { SupplierProfile, User } from "@/utils/types.js";

type SupplierRow = User & {
  supplierProfile: SupplierProfile;
  metrics?: { products?: number; approved?: number; pending?: number };
};

type SuppliersData = { suppliers: SupplierRow[] };

export function SuppliersPage() {
  const [data, setData] = useState<SuppliersData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    api.get<SuppliersData>("/suppliers")
      .then((next) => {
        if (!active) return;
        setData({ suppliers: next.suppliers ?? [] });
      })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);

  if (!data) {
    if (failed) {
      return (
        <div className="state-page">
          <span className="section-number">Supplier directory</span>
          <h1>Supplier directory unavailable.</h1>
          <p>The directory could not be loaded right now. Please try again shortly.</p>
          <div className="state-actions">
            <Link to="/" className="button-dark">Return home</Link>
          </div>
        </div>
      );
    }
    return (
      <div className="route-loading">
        <div className="loading-bar-top" />
        <div className="loading-lines" style={{ padding: "60px 4vw" }}>
          <div className="loading-line title" />
          <div className="loading-line medium" />
        </div>
        <div className="loading-grid" style={{ padding: "0 4vw", gridTemplateColumns: "repeat(3, 1fr)" }}>
          {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="loading-card" />)}
        </div>
      </div>
    );
  }

  const { suppliers } = data;

  return (
    <div className="directory-page">
      <header className="directory-hero">
        <span className="section-number">Supplier directory / Edition 01</span>
        <h1>The people<br /><em>behind the pieces.</em></h1>
        <p>Studios, workshops and manufacturers whose products have passed the Hammer Industrial review standard.</p>
        <div className="directory-count">{String(suppliers.length).padStart(2, "0")} supplier studios</div>
      </header>

      {suppliers.length ? (
        <div className="directory-grid">
          {suppliers.map((s, i) => {
            const profile = s.supplierProfile;
            const published = s.metrics?.approved ?? s.metrics?.products;
            return (
              <Link to={`/suppliers/${profile.slug}`} className="directory-item" key={s.id}>
                <div className="directory-image">
                  {profile.heroImageUrl ? (
                    <img src={profile.heroImageUrl} alt="" loading="lazy" style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }} />
                  ) : (
                    <span className="directory-monogram">{initials(profile.companyName)}</span>
                  )}
                  <span className="directory-index">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <div className="directory-body">
                  <div className="directory-kicker">
                    <span>{profile.location || s.country || "—"}</span>
                    {profile.verified && <span className="verified-tag">Verified</span>}
                  </div>
                  <h2>{profile.companyName || s.company || s.name}</h2>
                  <p>{profile.tagline}</p>
                  <div className="directory-foot">
                    <span>{published === undefined ? "View profile" : `${published} published lines`}</span>
                    <ArrowUpRight className="icon-18" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <span>00</span>
          <h2>No suppliers are listed yet.</h2>
          <p>Approved supplier profiles will appear here once they have been added.</p>
          <Link to="/products/all" className="button-dark">Browse the catalogue</Link>
        </div>
      )}
    </div>
  );
}
