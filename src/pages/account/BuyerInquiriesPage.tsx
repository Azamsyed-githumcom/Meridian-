import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ArrowUpRight } from "../../components/Icons.js";
import { formatDate, inquiryStatusLabel } from "@/utils/utils.js";
import type { Inquiry } from "@/utils/types.js";

export function BuyerInquiriesPage() {
  const [inquiries, setInquiries] = useState<Inquiry[] | null>(null);

  useEffect(() => {
    api.get<{ inquiries: Inquiry[] }>("/inquiries/buyer").then((d) => setInquiries(d.inquiries)).catch(console.error);
  }, []);

  if (!inquiries) {
    return (
      <div className="route-loading">
        <div className="loading-bar-top" />
        <div className="loading-lines" style={{ padding: "60px 4vw" }}>
          <div className="loading-line title" />
          <div className="loading-line medium" />
        </div>
      </div>
    );
  }

  return (
    <div className="account-page">
      <header className="account-header">
        <div>
          <span className="section-number">Buyer account / Inquiries</span>
          <h1>Your conversations<br /><em>with makers.</em></h1>
        </div>
        <div className="directory-count">{String(inquiries.length).padStart(2, "0")} inquiries</div>
      </header>

      {inquiries.length ? (
        <div className="inquiry-list">
          {inquiries.map((inq) => (
            <article className="inquiry-item" key={inq.id}>
              <div className="inquiry-item-head">
                <span className={`status-pill status-${inq.status.toLowerCase()}`}>{inquiryStatusLabel[inq.status] ?? inq.status}</span>
                <span>{formatDate(inq.createdAt)}</span>
              </div>
              <h2><Link to={`/products/${inq.product?.slug}`}>{inq.product?.name}</Link></h2>
              <p>{inq.message}</p>
              <div className="inquiry-item-foot">
                <span>Supplier: {inq.supplier?.supplierProfile?.companyName ?? inq.supplier?.company}</span>
                <span>{inq.quantity ? `${inq.quantity} units` : "Quantity not specified"}</span>
                {inq.supplier?.supplierProfile && (
                  <Link to={`/suppliers/${inq.supplier.supplierProfile.slug}`} className="text-link">
                    Studio dossier <ArrowUpRight className="icon-14" />
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span>00</span>
          <h2>No inquiries yet.</h2>
          <p>When you contact a supplier from a product page, the conversation will appear here.</p>
          <Link to="/products/all" className="button-dark">Browse the catalogue</Link>
        </div>
      )}
    </div>
  );
}
