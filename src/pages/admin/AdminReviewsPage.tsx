import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { StatusBadge } from "../../components/StatusBadge.js";
import { ArrowUpRight } from "../../components/Icons.js";
import { formatDate, formatPrice, parseJson } from "@/utils/utils.js";
import type { Product } from "@/utils/types.js";

export function AdminReviewsPage() {
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[] | null>(null);
  const decision = searchParams.get("decision");

  useEffect(() => {
    api.get<{ products: Product[] }>("/admin/reviews").then((d) => setProducts(d.products)).catch(console.error);
  }, []);

  return (
    <div className="workspace-page">
      <header className="workspace-hero compact">
        <div>
          <span className="section-number">Review desk / {String(products?.length ?? 0).padStart(2, "0")} pending</span>
          <h1>Submissions<br /><em>awaiting judgment.</em></h1>
          <p>Inspect the full dossier, supplier details and image set before making a decision.</p>
        </div>
      </header>

      {decision && (
        <div className="form-message success" role="status">
          Submission {decision === "approved" ? "approved and published." : "returned to the supplier with feedback."}
        </div>
      )}

      {!products ? (
        <div className="route-loading" style={{ minHeight: "auto", padding: "20px 0" }}>
          <div className="loading-line medium" />
        </div>
      ) : products.length ? (
        <div className="review-queue">
          {products.map((p, i) => {
            const images = parseJson<string[]>(p.images, []);
            return (
              <Link to={`/admin/reviews/${p.id}`} className="review-queue-row" key={p.id}>
                <span className="review-queue-num">{String(i + 1).padStart(2, "0")}</span>
                <div className="review-queue-image">
                  {images[0] && <img src={images[0]} alt="" style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }} />}
                </div>
                <div className="review-queue-main">
                  <span className="review-queue-kicker">{p.category.name} · {p.supplier.supplierProfile?.companyName ?? p.supplier.company}</span>
                  <h2>{p.name}</h2>
                  <p>{p.summary}</p>
                </div>
                <div className="review-queue-meta">
                  <span>{formatPrice(p.price)}</span>
                  <span>{p.submittedAt ? formatDate(p.submittedAt) : "—"}</span>
                  <StatusBadge status={p.status} />
                </div>
                <ArrowUpRight className="icon-18" />
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <span>00</span>
          <h2>The queue is clear.</h2>
          <p>New supplier submissions will appear here.</p>
          <Link to="/admin/products" className="button-dark">View published products</Link>
        </div>
      )}
    </div>
  );
}
