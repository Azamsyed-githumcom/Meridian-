import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { ProductCard } from "../../components/ProductCard.js";
import { ArrowRight, ArrowUpRight } from "../../components/Icons.js";
import { initials } from "@/utils/utils.js";
import type { Product, SupplierProfile, User } from "@/utils/types.js";

type SupplierData = {
  supplier: User & { supplierProfile: SupplierProfile };
  products: Product[];
};

export function SupplierProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<SupplierData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setData(null);
    setNotFound(false);
    setFailed(false);
    api.get<SupplierData>(`/suppliers/${encodeURIComponent(slug)}`)
      .then((next) => {
        if (!active) return;
        setData({ supplier: next.supplier, products: next.products ?? [] });
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setFailed(true);
      });
    return () => { active = false; };
  }, [slug]);

  if (notFound) {
    return (
      <div className="state-page">
        <span className="section-number">404 / Not found</span>
        <h1>Supplier not found.</h1>
        <div className="state-actions">
          <Link to="/suppliers" className="button-dark">View all suppliers</Link>
        </div>
      </div>
    );
  }

  if (!data) {
    if (failed) {
      return (
        <div className="state-page">
          <span className="section-number">Supplier dossier</span>
          <h1>Supplier unavailable.</h1>
          <p>This profile could not be loaded right now. Please try again shortly.</p>
          <div className="state-actions">
            <Link to="/suppliers" className="button-dark">View all suppliers</Link>
          </div>
        </div>
      );
    }
    return (
      <div className="route-loading">
        <div className="loading-bar-top" />
        <div className="loading-block" style={{ margin: "40px 4vw", height: 400 }} />
      </div>
    );
  }

  const { supplier } = data;
  const profile = supplier.supplierProfile;
  const products = data.products;
  const countries = [...new Set(products.map((p) => p.origin).filter((value): value is string => Boolean(value)))];
  const name = profile.companyName || supplier.company || supplier.name;

  return (
    <div className="supplier-page">
      <header className="supplier-hero">
        <div className="supplier-hero-image">
          {profile.heroImageUrl && (
            <img src={profile.heroImageUrl} alt="" loading="eager" style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }} />
          )}
        </div>
        <div className="supplier-hero-content">
          <span className="section-number">Supplier dossier / {profile.country || supplier.country}</span>
          <h1>{name}</h1>
          <p>{profile.tagline}</p>
          <div className="supplier-hero-meta">
            <span>{profile.location || supplier.city || profile.country || "—"}</span>
            {profile.foundedYear && <span>Est. {profile.foundedYear}</span>}
            {profile.verified && <span className="verified-tag">Verified studio</span>}
          </div>
        </div>
        <div className="supplier-monogram" aria-hidden="true">{initials(name)}</div>
      </header>

      <section className="supplier-overview">
        <div className="supplier-about">
          <span className="section-number">01 / The workshop</span>
          <h2>How they work.</h2>
          <p>{profile.description || "This supplier is completing their profile."}</p>
          {profile.website && (
            <a href={profile.website} target="_blank" rel="noreferrer" className="text-link">
              Visit company website <ArrowUpRight className="icon-16" />
            </a>
          )}
        </div>
        <dl className="supplier-facts">
          <div><dt>Published lines</dt><dd>{String(products.length).padStart(2, "0")}</dd></div>
          <div><dt>Based in</dt><dd>{profile.country || supplier.country || "—"}</dd></div>
          <div><dt>Founded</dt><dd>{profile.foundedYear ?? "—"}</dd></div>
          <div><dt>Specialties</dt><dd>{profile.specialties ?? "—"}</dd></div>
          <div><dt>Product origins</dt><dd>{countries.length ? countries.join(", ") : "—"}</dd></div>
        </dl>
      </section>

      <section className="supplier-products">
        <div className="related-heading">
          <div>
            <span className="section-number">02 / Published work</span>
            <h2>Approved lines from <em>{name}.</em></h2>
          </div>
          <Link to="/products/all" className="text-link">Browse catalogue <ArrowRight className="icon-16" /></Link>
        </div>
        {products.length ? (
          <div className="related-grid">
            {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        ) : (
          <div className="empty-state">
            <span>00</span>
            <h2>No published lines yet.</h2>
            <p>This supplier&apos;s submissions are currently being reviewed.</p>
            <Link to="/register?role=BUYER" className="button-dark">Join as a buyer <ArrowRight className="icon-16" /></Link>
          </div>
        )}
      </section>
    </div>
  );
}
