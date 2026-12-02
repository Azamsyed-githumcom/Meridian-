import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ProductGallery } from "../../components/ProductGallery.js";
import { ReviewForm } from "../../components/forms/ReviewForm.js";
import { StatusBadge } from "../../components/StatusBadge.js";
import { ArrowLeft } from "../../components/Icons.js";
import { formatDate, formatPrice, initials, parseJson, type SpecItem } from "@/utils/utils.js";
import type { Product } from "@/utils/types.js";

type ReviewData = { product: Product & { supplier: { products: { id: string }[] } } };

export function AdminReviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<ReviewData | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.get<ReviewData>(`/admin/reviews/${id}`)
      .then(setData)
      .catch((err) => { if (err?.status === 404) setNotFound(true); });
  }, [id]);

  if (notFound) {
    return (
      <div className="state-page">
        <h1>Submission not found.</h1>
        <Link to="/admin/reviews" className="button-dark">Back to queue</Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="route-loading">
        <div className="loading-bar-top" />
        <div className="loading-lines" style={{ padding: "40px 0" }}>
          <div className="loading-line title" />
          <div className="loading-line medium" />
        </div>
      </div>
    );
  }

  const { product } = data;
  const images = parseJson<string[]>(product.images, []);
  const specs = parseJson<SpecItem[]>(product.specifications, []);
  const profile = product.supplier.supplierProfile;

  return (
    <div className="workspace-page review-detail-page">
      <Link to="/admin/reviews" className="back-link"><ArrowLeft className="icon-16" /> Back to queue</Link>

      <header className="review-header">
        <div>
          <span className="section-number">Submission file / {product.category.name}</span>
          <h1>{product.name}</h1>
          <div className="review-header-meta">
            <StatusBadge status={product.status} />
            <span>Submitted {product.submittedAt ? formatDate(product.submittedAt) : "—"}</span>
            <span>{formatPrice(product.price)} / unit</span>
            <span>MOQ {product.moq}</span>
          </div>
        </div>
        <div className="review-header-supplier">
          <span className="avatar-square">{initials(profile?.companyName ?? product.supplier.name)}</span>
          <div>
            <small>Supplier</small>
            <strong>{profile?.companyName ?? product.supplier.company}</strong>
            <small>{profile?.location ?? product.supplier.country}</small>
          </div>
        </div>
      </header>

      <div className="review-workspace">
        <div className="review-primary">
          <section className="review-panel">
            <div className="panel-heading"><span>01 / Image set</span><span>{images.length} images</span></div>
            <ProductGallery images={images} name={product.name} compact />
          </section>
          <section className="review-panel">
            <div className="panel-heading"><span>02 / Product narrative</span></div>
            <p className="review-summary">{product.summary}</p>
            <p className="review-description">{product.description}</p>
            <div className="review-facts">
              <div><span>Category</span><strong>{product.category.name}</strong></div>
              <div><span>Origin</span><strong>{product.origin ?? "Not specified"}</strong></div>
              <div><span>Lead time</span><strong>{product.leadTime}</strong></div>
              <div><span>Minimum order</span><strong>{product.moq} units</strong></div>
            </div>
          </section>
          <section className="review-panel">
            <div className="panel-heading"><span>03 / Specifications</span><span>{specs.length} fields</span></div>
            {specs.length ? (
              <dl className="review-specs">
                {specs.map((s, i) => (
                  <div key={`${s.label}-${i}`}><dt>{s.label}</dt><dd>{s.value}</dd></div>
                ))}
              </dl>
            ) : <p className="muted">No specifications were provided.</p>}
          </section>
        </div>

        <aside className="review-side">
          <section className="review-panel">
            <div className="panel-heading"><span>Supplier file</span></div>
            <div className="supplier-file">
              <span className="avatar-large">{initials(product.supplier.name)}</span>
              <h2>{product.supplier.name}</h2>
              <p>{product.supplier.email}</p>
              <dl>
                <div><dt>Company</dt><dd>{profile?.companyName ?? product.supplier.company ?? "—"}</dd></div>
                <div><dt>Country</dt><dd>{profile?.country ?? product.supplier.country ?? "—"}</dd></div>
                <div><dt>Member since</dt><dd>{formatDate(product.supplier.createdAt)}</dd></div>
                <div><dt>Published lines</dt><dd>{product.supplier.products?.length ?? 0}</dd></div>
                <div><dt>Account status</dt><dd>{product.supplier.active ? "Active" : "Suspended"}</dd></div>
              </dl>
              {profile?.website && <a href={profile.website} target="_blank" rel="noreferrer" className="text-link">Company website ↗</a>}
              {profile && <Link to={`/suppliers/${profile.slug}`} className="text-link" target="_blank">View public dossier ↗</Link>}
            </div>
          </section>

          <section className="review-panel decision-panel">
            <div className="panel-heading"><span>04 / Decision</span></div>
            {product.status === "PENDING" ? (
              <ReviewForm productId={product.id} productName={product.name} />
            ) : (
              <div className="decided-state">
                <StatusBadge status={product.status} />
                <p>This submission was reviewed on {product.reviewedAt ? formatDate(product.reviewedAt) : "—"}.</p>
                {product.rejectionReason && <div className="rejection-note"><strong>Feedback sent</strong><p>{product.rejectionReason}</p></div>}
                <Link to="/admin/reviews" className="button-outline">Return to queue</Link>
              </div>
            )}
          </section>

          <section className="review-panel">
            <div className="panel-heading"><span>Review standard</span></div>
            <ul className="checklist compact">
              <li>Images show the actual product</li>
              <li>Specifications are complete</li>
              <li>Pricing and MOQ are credible</li>
              <li>Supplier information is coherent</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
