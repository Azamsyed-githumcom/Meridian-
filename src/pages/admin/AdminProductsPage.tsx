import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ArrowUpRight } from "../../components/Icons.js";
import { formatDate, formatPrice, parseJson } from "@/utils/utils.js";
import type { Product } from "@/utils/types.js";

export function AdminProductsPage() {
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [acting, setActing] = useState<string | null>(null);
  const unpublished = searchParams.get("unpublished");

  const load = () => {
    api.get<{ products: Product[] }>("/admin/products").then((d) => setProducts(d.products)).catch(console.error);
  };

  useEffect(load, []);

  const handleFeature = async (product: Product) => {
    setActing(product.id);
    try {
      await api.post(`/admin/products/${product.id}/feature`);
      load();
    } catch { /* silent */ } finally { setActing(null); }
  };

  const handleUnpublish = async (product: Product) => {
    if (!window.confirm(`Unpublish ${product.name}? It will leave the public catalogue.`)) return;
    setActing(product.id);
    try {
      await api.post(`/admin/products/${product.id}/unpublish`);
      load();
    } catch { /* silent */ } finally { setActing(null); }
  };

  return (
    <div className="workspace-page">
      <header className="workspace-hero compact">
        <div>
          <span className="section-number">Publication control / {String(products?.length ?? 0).padStart(2, "0")} live</span>
          <h1>Published <em>products.</em></h1>
          <p>Feature lines in the editorial selection or remove them from the public catalogue.</p>
        </div>
      </header>

      {unpublished && <div className="form-message success" role="status">Product removed from the public catalogue and returned to review.</div>}

      {!products ? (
        <div className="route-loading" style={{ minHeight: "auto", padding: "20px 0" }}>
          <div className="loading-line medium" />
        </div>
      ) : products.length ? (
        <div className="product-admin-list">
          {products.map((p) => {
            const images = parseJson<string[]>(p.images, []);
            return (
              <article className="product-admin-row" key={p.id}>
                <div className="product-admin-image">
                  {images[0] && <img src={images[0]} alt="" style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }} />}
                </div>
                <div className="product-admin-main">
                  <div className="product-admin-kicker">
                    <span>{p.category.name}</span>
                    <span>{p.supplier.supplierProfile?.companyName ?? p.supplier.company}</span>
                  </div>
                  <h2>{p.name}</h2>
                  <p>{p.summary}</p>
                  <div className="product-admin-meta">
                    <span>{formatPrice(p.price)}</span>
                    <span>Published {p.reviewedAt ? formatDate(p.reviewedAt) : "—"}</span>
                    <span>{p.views} views</span>
                    {p.featured && <span className="verified-tag">Featured</span>}
                  </div>
                </div>
                <div className="product-admin-actions">
                  <Link to={`/products/${p.slug}`} className="icon-button" aria-label={`View ${p.name}`} target="_blank">
                    <ArrowUpRight className="icon-16" />
                  </Link>
                  <button
                    type="button"
                    className="button-outline small"
                    disabled={acting === p.id}
                    onClick={() => handleFeature(p)}
                  >
                    {p.featured ? "Remove feature" : "Feature"}
                  </button>
                  <button
                    type="button"
                    className="button-text-danger"
                    disabled={acting === p.id}
                    onClick={() => handleUnpublish(p)}
                  >
                    {acting === p.id ? "Unpublishing…" : "Unpublish"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state"><span>00</span><h2>No published products.</h2></div>
      )}
    </div>
  );
}
