import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { StatusBadge } from "../../components/StatusBadge.js";
import { ArrowUpRight, Plus } from "../../components/Icons.js";
import { formatDate, formatPrice, parseJson } from "@/utils/utils.js";
import type { Product } from "@/utils/types.js";

export function DashboardProductsPage() {
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const statusFilter = searchParams.get("status");
  const notice = searchParams.get("submitted")
    ? "Submission received. Your product is now in the review queue."
    : searchParams.get("updated")
      ? "Changes saved. The product has returned to review."
      : searchParams.get("deleted")
        ? "Draft removed from your workspace."
        : null;

  const load = () => {
    const params = statusFilter ? `?status=${statusFilter}` : "";
    api.get<{ products: Product[] }>(`/products/supplier/list${params}`)
      .then((d) => setProducts(d.products))
      .catch(console.error);
  };

  useEffect(load, [statusFilter]);

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Remove ${product.name}? This cannot be undone.`)) return;
    setDeleting(product.id);
    try {
      await api.delete(`/products/${product.id}`);
      setProducts((curr) => curr?.filter((p) => p.id !== product.id) ?? null);
    } catch {
      alert("Could not remove this product.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="workspace-page">
      <header className="workspace-hero compact">
        <div>
          <span className="section-number">Product management / {String(products?.length ?? 0).padStart(2, "0")} lines</span>
          <h1>Your <em>catalogue.</em></h1>
          <p>Approved lines are public. Anything in review or awaiting changes stays private.</p>
        </div>
        <Link to="/dashboard/products/new" className="button-dark"><Plus className="icon-16" /> New submission</Link>
      </header>

      {notice && <div className="form-message success" role="status">{notice}</div>}

      <div className="filter-tabs">
        {[
          { label: "All", value: null },
          { label: "In review", value: "PENDING" },
          { label: "Published", value: "APPROVED" },
          { label: "Changes requested", value: "REJECTED" },
        ].map((tab) => (
          <Link
            key={tab.label}
            to={tab.value ? `/dashboard/products?status=${tab.value}` : "/dashboard/products"}
            className={statusFilter === tab.value ? "active" : ""}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {!products ? (
        <div className="route-loading" style={{ minHeight: "auto", padding: "20px 0" }}>
          <div className="loading-line title" style={{ marginBottom: 20 }} />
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
                    <StatusBadge status={p.status} />
                  </div>
                  <h2>{p.name}</h2>
                  <p>{p.summary}</p>
                  <div className="product-admin-meta">
                    <span>{formatPrice(p.price)} / unit</span>
                    <span>MOQ {p.moq}</span>
                    <span>Updated {formatDate(p.updatedAt)}</span>
                  </div>
                  {p.status === "REJECTED" && p.rejectionReason && (
                    <div className="rejection-note"><strong>Reviewer feedback</strong><p>{p.rejectionReason}</p></div>
                  )}
                </div>
                <div className="product-admin-actions">
                  <Link to={`/dashboard/products/${p.id}`} className="button-outline small">
                    {p.status === "REJECTED" ? "Revise & resubmit" : p.status === "APPROVED" ? "Edit listing" : "View submission"} <ArrowUpRight className="icon-14" />
                  </Link>
                  {p.status !== "APPROVED" && (
                    <button
                      type="button"
                      className="button-text-danger"
                      disabled={deleting === p.id}
                      onClick={() => handleDelete(p)}
                    >
                      {deleting === p.id ? "Removing…" : "Remove"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <span>00</span>
          <h2>Nothing in this view.</h2>
          <p>Submit a product dossier to begin the review process.</p>
          <Link to="/dashboard/products/new" className="button-dark">New submission <Plus className="icon-16" /></Link>
        </div>
      )}
    </div>
  );
}
