import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ArrowUpRight } from "../../components/Icons.js";
import { formatDate, initials, inquiryStatusLabel } from "@/utils/utils.js";
import type { Inquiry } from "@/utils/types.js";

export function DashboardInquiriesPage() {
  const [inquiries, setInquiries] = useState<Inquiry[] | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    api.get<{ inquiries: Inquiry[] }>("/inquiries/supplier")
      .then((d) => setInquiries(d.inquiries))
      .catch(console.error);
  }, []);

  const handleStatus = async (inquiry: Inquiry, status: "REPLIED" | "CLOSED") => {
    setUpdating(inquiry.id);
    try {
      await api.patch(`/inquiries/${inquiry.id}/status`, { status });
      setInquiries((curr) => curr?.map((i) => i.id === inquiry.id ? { ...i, status } : i) ?? null);
    } catch {
      // silent
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="workspace-page">
      <header className="workspace-hero compact">
        <div>
          <span className="section-number">Buyer inquiries / {String(inquiries?.length ?? 0).padStart(2, "0")}</span>
          <h1>Direct <em>conversations.</em></h1>
          <p>Every inquiry comes from a registered buyer interested in one of your published products.</p>
        </div>
      </header>

      {!inquiries ? (
        <div className="route-loading" style={{ minHeight: "auto", padding: "20px 0" }}>
          <div className="loading-line medium" />
        </div>
      ) : inquiries.length ? (
        <div className="inquiry-list">
          {inquiries.map((inq) => (
            <article className="inquiry-item" key={inq.id}>
              <div className="inquiry-item-head">
                <span className={`status-pill status-${inq.status.toLowerCase()}`}>{inquiryStatusLabel[inq.status] ?? inq.status}</span>
                <span>{formatDate(inq.createdAt)}</span>
              </div>
              <div className="inquiry-buyer">
                <span className="avatar-square">{initials(inq.name)}</span>
                <div><strong>{inq.name}</strong><small>{inq.company ?? "Independent buyer"} · {inq.email}</small></div>
              </div>
              <h2><Link to={`/dashboard/products/${inq.productId}`}>{inq.product?.name}</Link></h2>
              <p>{inq.message}</p>
              <div className="inquiry-item-foot">
                <span>{inq.quantity ? `${inq.quantity} units requested` : "Quantity not specified"}</span>
                <Link to={`/products/${inq.product?.slug}`} className="text-link">Public listing <ArrowUpRight className="icon-14" /></Link>
                <div className="inline-actions">
                  <button
                    type="button"
                    disabled={inq.status === "REPLIED" || updating === inq.id}
                    onClick={() => handleStatus(inq, "REPLIED")}
                  >
                    {updating === inq.id ? "Saving…" : "Mark replied"}
                  </button>
                  <button
                    type="button"
                    disabled={inq.status === "CLOSED" || updating === inq.id}
                    onClick={() => handleStatus(inq, "CLOSED")}
                  >
                    {updating === inq.id ? "Saving…" : "Close"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span>00</span>
          <h2>No inquiries yet.</h2>
          <p>Buyer messages about your published products will appear here.</p>
        </div>
      )}
    </div>
  );
}
