import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ArrowRight, ArrowUpRight } from "../../components/Icons.js";
import { formatDate, parseJson, timeAgo } from "@/utils/utils.js";
import type { Product, ActivityLog } from "@/utils/types.js";

type OverviewData = {
  pendingCount: number;
  approvedCount: number;
  supplierCount: number;
  buyerCount: number;
  pending: Product[];
  activity: (ActivityLog & { actor?: { id: string; name: string } | null })[];
};

export function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);

  useEffect(() => {
    api.get<OverviewData>("/admin/overview").then(setData).catch(console.error);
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

  const { pendingCount, approvedCount, supplierCount, buyerCount, pending, activity } = data;

  return (
    <div className="workspace-page">
      <header className="workspace-hero">
        <div>
          <span className="section-number">Administration / {formatDate(new Date())}</span>
          <h1>The review<br /><em>desk.</em></h1>
          <p>Oversee submissions, publication and the people who make the marketplace work.</p>
        </div>
        <Link to="/admin/reviews" className="button-dark">Open review queue <ArrowRight className="icon-16" /></Link>
      </header>

      <section className="metric-strip">
        <div><span>01 / Awaiting review</span><strong>{String(pendingCount).padStart(2, "0")}</strong><small>Action required</small></div>
        <div><span>02 / Published</span><strong>{String(approvedCount).padStart(2, "0")}</strong><small>Live in catalogue</small></div>
        <div><span>03 / Suppliers</span><strong>{String(supplierCount).padStart(2, "0")}</strong><small>Registered studios</small></div>
        <div><span>04 / Buyers</span><strong>{String(buyerCount).padStart(2, "0")}</strong><small>Registered buyers</small></div>
      </section>

      <div className="workspace-columns">
        <section className="workspace-block">
          <div className="block-heading">
            <span>Submission queue</span>
            <Link to="/admin/reviews" className="text-link">All pending <ArrowRight className="icon-16" /></Link>
          </div>
          {pending.length ? (
            <div className="data-table">
              <div className="data-row data-head"><span>Product</span><span>Supplier</span><span>Submitted</span><span /></div>
              {pending.map((p) => {
                const images = parseJson<string[]>(p.images, []);
                return (
                  <Link to={`/admin/reviews/${p.id}`} className="data-row link-row" key={p.id}>
                    <span className="data-product">
                      {images[0] && <img src={images[0]} alt="" width={44} height={44} style={{ objectFit: "cover" }} />}
                      <strong>{p.name}</strong>
                    </span>
                    <span>{p.supplier.supplierProfile?.companyName ?? p.supplier.company}</span>
                    <span>{p.submittedAt ? formatDate(p.submittedAt) : "—"}</span>
                    <span><ArrowUpRight className="icon-16" /></span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="compact-empty"><p>The review queue is clear.</p></div>
          )}
        </section>

        <aside className="workspace-aside">
          <div className="side-card">
            <span className="section-number">Platform activity</span>
            <ul className="timeline">
              {activity.map((item) => (
                <li key={item.id}><span>{timeAgo(item.createdAt)}</span><p>{item.message}</p></li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
