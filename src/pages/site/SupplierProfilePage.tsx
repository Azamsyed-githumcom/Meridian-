import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ProductCard } from "../../components/ProductCard.js";
import { ArrowRight, ArrowUpRight } from "../../components/Icons.js";
import { initials } from "@/utils/utils.js";
import type { Product, SupplierProfile } from "@/utils/types.js";

type SupplierData = {
  supplier: SupplierProfile & {
    user: {
      products: Product[];
    };
  };
};

export function SupplierProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<SupplierData | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setData(null);
    setNotFound(false);
    api.get<SupplierData>(`/suppliers/${slug}`)
      .then(setData)
      .catch((err) => { if (err?.status === 404) setNotFound(true); });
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
    return (
      <div className="route-loading">
        <div className="loading-bar-top" />
        <div className="loading-block" style={{ margin: "40px 4vw", height: 400 }} />
      </div>
    );
  }

  const { supplier } = data;
  const products = supplier.user.products;
  const countries = [...new Set(products.map((p) => p.origin).filter(Boolean))] as string[];

  return (
    <div className="supplier-page">
      <header className="supplier-hero">
        <div className="supplier-hero-image">
          {supplier.heroImageUrl && (
            <img src={supplier.heroImageUrl} alt="" loading="eager" style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }} />
          )}
        </div>
        <div className="supplier-hero-content">
          <span className="section-number">Supplier dossier / {supplier.country}</span>
          <h1>{supplier.companyName}</h1>
          <p>{supplier.tagline}</p>
          <div className="supplier-hero-meta">
            <span>{supplier.location}</span>
            {supplier.foundedYear && <span>Est. {supplier.foundedYear}</span>}
            {supplier.verified && <span className="verified-tag">Verified studio</span>}
          </div>
        </div>
        <div className="supplier-monogram" aria-hidden="true">{initials(supplier.companyName)}</div>
      </header>

      <section className="supplier-overview">
        <div className="supplier-about">
          <span className="section-number">01 / The workshop</span>
          <h2>How they work.</h2>
          <p>{supplier.description || "This supplier is completing their profile."}</p>
          {supplier.website && (
            <a href={supplier.website} target="_blank" rel="noreferrer" className="text-link">
              Visit company website <ArrowUpRight className="icon-16" />
            </a>
          )}
        </div>
        <dl className="supplier-facts">
          <div><dt>Published lines</dt><dd>{String(products.length).padStart(2, "0")}</dd></div>
          <div><dt>Based in</dt><dd>{supplier.country}</dd></div>
          <div><dt>Founded</dt><dd>{supplier.foundedYear ?? "—"}</dd></div>
          <div><dt>Specialties</dt><dd>{supplier.specialties ?? "—"}</dd></div>
          <div><dt>Product origins</dt><dd>{countries.length ? countries.join(", ") : "—"}</dd></div>
        </dl>
      </section>

      <section className="supplier-products">
        <div className="related-heading">
          <div>
            <span className="section-number">02 / Published work</span>
            <h2>Approved lines from <em>{supplier.companyName}.</em></h2>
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
