import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { StatusBadge } from "../../components/StatusBadge.js";
import { ArrowRight, ArrowUpRight, Plus } from "../../components/Icons.js";
import { formatDate, formatPrice, parseJson, timeAgo } from "@/utils/utils.js";
import type { Product, ActivityLog } from "@/utils/types.js";

type DashboardData = {
  pending: number;
  approved: number;
  rejected: number;
  newInquiries: number;
  products: (Product & { category: { name: string } })[];
  activities: ActivityLog[];
};

export function DashboardOverviewPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    api.get<DashboardData>("/dashboard/overview").then(setData).catch(console.error);
  }, []);

  if (!data) {
    return (
      <div className="route-loading">
        <div className="loading-lines" style={{ padding: "40px 0" }}>
          <div className="loading-line title" />
          <div className="loading-line medium" />
        </div>
      </div>
    );
  }

  const { pending, approved, rejected, newInquiries, products, activities } = data;
  const total = pending + approved + rejected;

  return (
    <div className="workspace-page">
      <header className="workspace-hero">
        <div>
          <span className="section-number">Overview / {formatDate(new Date())}</span>
          <h1>Your studio,<br /><em>in motion.</em></h1>
          <p>Track submissions, respond to feedback and keep your published catalogue current.</p>
        </div>
        <Link to="/dashboard/products/new" className="button-dark">
          Submit a product <Plus className="icon-16" />
        </Link>
      </header>

      <section className="metric-strip">
        <div><span>01 / Published</span><strong>{String(approved).padStart(2, "0")}</strong><small>Visible to buyers</small></div>
        <div><span>02 / In review</span><strong>{String(pending).padStart(2, "0")}</strong><small>Awaiting admin decision</small></div>
        <div><span>03 / Feedback</span><strong>{String(rejected).padStart(2, "0")}</strong><small>Ready to revise</small></div>
        <div><span>04 / Inquiries</span><strong>{String(newInquiries).padStart(2, "0")}</strong><small>New buyer messages</small></div>
      </section>

      <div className="workspace-columns">
        <section className="workspace-block">
          <div className="block-heading">
            <span>Recent submissions</span>
            <Link to="/dashboard/products" className="text-link">All products <ArrowRight className="icon-16" /></Link>
          </div>
          {products.length ? (
            <div className="data-table">
              <div className="data-row data-head"><span>Product</span><span>Category</span><span>Price</span><span>Status</span><span /></div>
              {products.map((p) => {
                const images = parseJson<string[]>(p.images, []);
                return (
                  <div className="data-row" key={p.id}>
                    <span className="data-product">
                      {images[0] && <img src={images[0]} alt="" width={44} height={44} style={{ objectFit: "cover" }} />}
                      <strong>{p.name}</strong>
                    </span>
                    <span>{p.category.name}</span>
                    <span>{formatPrice(p.price)}</span>
                    <span><StatusBadge status={p.status} /></span>
                    <span><Link to={`/dashboard/products/${p.id}`} aria-label={`Open ${p.name}`}><ArrowUpRight className="icon-16" /></Link></span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="compact-empty">
              <p>No products yet.</p>
              <Link to="/dashboard/products/new" className="text-link">Submit your first product <ArrowRight className="icon-16" /></Link>
            </div>
          )}
        </section>

        <aside className="workspace-aside">
          <div className="side-card">
            <span className="section-number">Pipeline</span>
            <div className="pipeline-bar">
              <span style={{ width: `${total ? (approved / total) * 100 : 0}%` }} className="pipeline-approved" />
              <span style={{ width: `${total ? (pending / total) * 100 : 0}%` }} className="pipeline-pending" />
              <span style={{ width: `${total ? (rejected / total) * 100 : 0}%` }} className="pipeline-rejected" />
            </div>
            <ul className="pipeline-legend">
              <li><i className="dot-approved" /> Published {approved}</li>
              <li><i className="dot-pending" /> In review {pending}</li>
              <li><i className="dot-rejected" /> Feedback {rejected}</li>
            </ul>
          </div>
          <div className="side-card">
            <span className="section-number">Studio activity</span>
            {activities.length ? (
              <ul className="timeline">
                {activities.map((a) => (
                  <li key={a.id}><span>{timeAgo(a.createdAt)}</span><p>{a.message}</p></li>
                ))}
              </ul>
            ) : <p>Activity will appear here as you work.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
