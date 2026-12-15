import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ArrowUpRight } from "../../components/Icons.js";
import { initials } from "@/utils/utils.js";
import type { SupplierProfile } from "@/utils/types.js";

type SuppliersData = {
  suppliers: (SupplierProfile & { user: { products: { id: string }[] } })[];
};

export function SuppliersPage() {
  const [data, setData] = useState<SuppliersData | null>(null);

  useEffect(() => {
    api.get<SuppliersData>("/suppliers").then(setData).catch(console.error);
  }, []);

  if (!data) {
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

      <div className="directory-grid">
        {suppliers.map((s, i) => (
          <Link to={`/suppliers/${s.slug}`} className="directory-item" key={s.id}>
            <div className="directory-image">
              {s.heroImageUrl ? (
                <img src={s.heroImageUrl} alt="" loading="lazy" style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }} />
              ) : (
                <span className="directory-monogram">{initials(s.companyName)}</span>
              )}
              <span className="directory-index">{String(i + 1).padStart(2, "0")}</span>
            </div>
            <div className="directory-body">
              <div className="directory-kicker">
                <span>{s.location}</span>
                {s.verified && <span className="verified-tag">Verified</span>}
              </div>
              <h2>{s.companyName}</h2>
              <p>{s.tagline}</p>
              <div className="directory-foot">
                <span>{s.user.products.length} published lines</span>
                <ArrowUpRight className="icon-18" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
