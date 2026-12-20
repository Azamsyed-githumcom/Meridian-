import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { ProductGallery } from "@/components/ProductGallery.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { ArrowLeft, ArrowUpRight, CheckCircleIcon, XCircleIcon } from "@/components/Icons.js";
import { formatDate, formatPrice, initials, parseJson, type SpecItem } from "@/utils/utils.js";
import type { Category, Product } from "@/utils/types.js";

type ReviewData = { product: Product & { supplier: { products: { id: string }[] } } };

export function AdminReviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<ReviewData | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [busy, setBusy] = useState<"APPROVE" | "REJECT" | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(() => {
    if (!id) return;
    api.get<ReviewData>(`/admin/supplier-quotations/${id}`)
      .then((d) => { setData(d); setCategoryId(d.product.categoryId); setRejectionReason(d.product.rejectionReason ?? ""); })
      .catch((err) => { if (err instanceof ApiError && err.status === 404) setNotFound(true); else setMessage({ tone: "error", text: "Could not load submission." }); });
  }, [id]);

  useEffect(load, [load]);
  useEffect(() => { api.get<{ categories: Category[] }>("/admin/categories").then((d) => setCategories(d.categories)).catch(() => undefined); }, []);

  const product = data?.product;
  const images = useMemo(() => parseJson<string[]>(product?.images ?? "[]", []), [product?.images]);
  const specs = useMemo(() => parseJson<SpecItem[]>(product?.specifications ?? "[]", []), [product?.specifications]);
  const profile = product?.supplier.supplierProfile;

  const decide = async (decision: "APPROVE" | "REJECT") => {
    if (!id) return;
    if (decision === "REJECT" && rejectionReason.trim().length < 10) { setMessage({ tone: "error", text: "Rejection reason must be at least 10 characters." }); return; }
    setBusy(decision);
    setMessage(null);
    try {
      await api.post(`/admin/supplier-quotations/${id}/decision`, { decision, categoryId: decision === "APPROVE" ? categoryId : undefined, rejectionReason: decision === "REJECT" ? rejectionReason : undefined });
      window.dispatchEvent(new Event("hi:admin-nav-refresh"));
      navigate(`/admin/supplier-quotations?decision=${decision === "APPROVE" ? "approved" : "rejected"}`);
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof ApiError ? err.message : "Could not save decision." });
    } finally { setBusy(null); }
  };

  if (notFound) return <div className="ad-page"><div className="ad-empty"><strong>Submission not found.</strong><Link to="/admin/supplier-quotations" className="ad-btn ad-btn-primary">Back to queue</Link></div></div>;
  if (!product) return <div className="ad-page ad-loading"><div className="ad-skeleton ad-skeleton-hero" /><div className="ad-skeleton ad-skeleton-chart" /></div>;

  return (
    <div className="ad-page">
      <Link to="/admin/supplier-quotations" className="ad-link ad-back-link"><ArrowLeft className="icon-14" /> Back to supplier quotations</Link>
      {message && <div className={message.tone === "error" ? "ad-error" : "sd-toast sd-toast-success"} role="status">{message.text}</div>}

      <section className="ad-card">
        <div className="ad-review-head">
          <div className="ad-review-head-copy">
            <span className="ad-chip ad-chip-space">{product.category?.name ?? "Uncategorized"}</span>
            <h1 className="ad-review-title">{product.name}</h1>
            <div className="ad-review-meta">
              <StatusBadge status={product.status} />
              <span>Submitted {product.submittedAt ? formatDate(product.submittedAt) : "\u2014"}</span>
              <span>{formatPrice(product.price)} / unit</span>
              <span>MOQ {product.moq}</span>
              <span>SKU {product.partNumber ?? "\u2014"}</span>
            </div>
          </div>
          <div className="ad-supplier-card">
            <span className="ad-supplier-avatar">{initials(profile?.companyName ?? product.supplier.name)}</span>
            <div>
              <span className="ad-detail-label">Supplier</span>
              <strong>{profile?.companyName ?? product.supplier.company ?? product.supplier.name}</strong>
              <small>{profile?.location ?? product.supplier.country ?? "\u2014"}</small>
            </div>
          </div>
        </div>
      </section>

      <div className="ad-grid ad-grid-main">
        <div className="ad-review-columns">
          <section className="ad-card">
            <div className="ad-card-head"><div><h2>Images</h2><p>{images.length} image{images.length === 1 ? "" : "s"} submitted.</p></div></div>
            <ProductGallery images={images} name={product.name} compact />
          </section>
          <section className="ad-card">
            <div className="ad-card-head"><div><h2>Product details</h2><p>Information supplied by the seller.</p></div></div>
            <p className="ad-review-summary">{product.summary}</p>
            <p className="ad-review-copy">{product.description}</p>
            <div className="ad-detail-grid ad-review-facts">
              {[
                ["Category", product.category?.name ?? "\u2014"],
                ["Origin", product.origin ?? "Not specified"],
                ["Lead time", product.leadTime || "\u2014"],
                ["Availability", (product.availability ?? "ON_REQUEST").replace(/_/g, " ")],
                ["Brand", product.equipmentBrand || "\u2014"],
                ["Model", product.equipmentModel || "\u2014"],
              ].map(([label, value]) => (
                <div className="ad-detail-item" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </section>
          <section className="ad-card">
            <div className="ad-card-head"><div><h2>Specifications</h2><p>{specs.length} specification field{specs.length === 1 ? "" : "s"}.</p></div></div>
            {specs.length ? (
              <div className="ad-detail-table-wrap">
                <table className="ad-table">
                  <thead><tr><th>Specification</th><th>Value</th></tr></thead>
                  <tbody>{specs.map((s, i) => <tr key={`${s.label}-${i}`}><td>{s.label}</td><td>{s.value}</td></tr>)}</tbody>
                </table>
              </div>
            ) : <p className="ad-detail-empty">No specifications were provided.</p>}
          </section>
        </div>

        <div className="ad-review-columns">
          <section className="ad-card">
            <div className="ad-card-head"><div><h2>Supplier file</h2><p>Account and public profile details.</p></div></div>
            <dl className="sd-detail-list">
              {[
                ["Contact", product.supplier.name],
                ["Email", product.supplier.email],
                ["Company", profile?.companyName ?? product.supplier.company ?? "\u2014"],
                ["Country", profile?.country ?? product.supplier.country ?? "\u2014"],
                ["Member since", formatDate(product.supplier.createdAt)],
                ["Published lines", String(product.supplier.products?.length ?? 0)],
                ["Account", product.supplier.active ? "Active" : "Suspended"],
              ].map(([l, v]) => (
                <div key={l}><dt>{l}</dt><dd>{v}</dd></div>
              ))}
            </dl>
            {profile?.slug && <Link to={`/suppliers/${profile.slug}`} target="_blank" className="ad-link ad-review-profile-link">View public profile <ArrowUpRight className="icon-14" /></Link>}
          </section>

          <section className="ad-card">
            <div className="ad-card-head"><div><h2>Decision</h2><p>Approve to publish, or reject with actionable feedback.</p></div></div>
            {product.status === "PENDING" ? (
              <div className="ad-review-decision">
                <label className="sd-field"><span>Category on approval</span>
                  <select className="sd-select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                    <option value="">Keep supplier category</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <label className="sd-field"><span>Rejection reason</span>
                  <textarea rows={5} value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="Explain what needs to be fixed before resubmission..." />
                  <small className="ad-field-hint">Required only when rejecting.</small>
                </label>
                <div className="ad-review-actions">
                  <button type="button" className="ad-btn ad-btn-primary" disabled={busy !== null} onClick={() => decide("APPROVE")}><CheckCircleIcon className="ad-icon" /> {busy === "APPROVE" ? "Approving..." : "Approve & publish"}</button>
                  <button type="button" className="ad-btn ad-btn-danger-outline" disabled={busy !== null} onClick={() => decide("REJECT")}><XCircleIcon className="ad-icon" /> {busy === "REJECT" ? "Rejecting..." : "Reject with feedback"}</button>
                </div>
              </div>
            ) : (
              <div className="ad-review-decision">
                <StatusBadge status={product.status} />
                <p className="ad-detail-empty">Reviewed {product.reviewedAt ? formatDate(product.reviewedAt) : "\u2014"}.</p>
                {product.rejectionReason && <div className="ad-detail-block ad-detail-block-danger"><span className="ad-detail-label">Feedback sent</span><p>{product.rejectionReason}</p></div>}
                <Link to="/admin/supplier-quotations" className="ad-btn ad-btn-outline">Return to queue</Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
