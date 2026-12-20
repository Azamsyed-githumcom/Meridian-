import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiError } from "@/utils/api.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { Modal, Toast } from "@/components/dashboard/DashboardUI.js";
import { SearchIcon, UserIcon } from "@/components/Icons.js";
import { formatDate, formatPrice, initials } from "@/utils/utils.js";
import type { AdminBuyerRecord, BuyerQuotation, Inquiry, AdminOrder } from "@/utils/types.js";

type Detail = { buyer: AdminBuyerRecord; inquiries: Inquiry[]; quotations: BuyerQuotation[]; orders: AdminOrder[] };

export function AdminBuyersPage() {
  const [rows, setRows] = useState<AdminBuyerRecord[] | null>(null);
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => { setError(null); api.get<{ buyers: AdminBuyerRecord[] }>("/admin/buyers").then((d) => setRows(d.buyers)).catch((err) => setError(err instanceof ApiError ? err.message : "Could not load buyers.")); }, []);
  useEffect(load, [load]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 3000); return () => window.clearTimeout(t); }, [toast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!rows) return [];
    if (!q) return rows;
    return rows.filter((b) => [b.name, b.email, b.company, b.country].some((v) => (v ?? "").toLowerCase().includes(q)));
  }, [rows, query]);

  const openDetail = async (id: string) => { try { setDetail(await api.get<Detail>(`/admin/buyers/${id}`)); } catch (err) { setToast({ message: err instanceof ApiError ? err.message : "Could not load buyer.", tone: "error" }); } };
  const run = async (id: string, action: () => Promise<unknown>, ok: string) => {
    setBusy(id);
    try { await action(); setToast({ message: ok, tone: "success" }); await load(); if (detail?.buyer.id === id) { try { setDetail(await api.get<Detail>(`/admin/buyers/${id}`)); } catch { setDetail(null); } } }
    catch (err) { setToast({ message: err instanceof ApiError ? err.message : "Action failed.", tone: "error" }); }
    finally { setBusy(null); }
  };

  return (
    <div className="ad-page">
      <section className="ad-hero ad-hero-single">
        <div className="ad-hero-copy">
          <span className="ad-hero-kicker"><span className="ad-hero-pulse" />Directory<span className="ad-hero-sep">/</span>Buyers</span>
          <h1>Buyer <em>directory.</em></h1>
          <p>Track buyer accounts, quote activity, orders and account status.</p>
        </div>
      </section>

      <section className="ad-card">
        <div className="ad-card-head ad-card-head-center">
          <div><h2>Buyers</h2><p>{rows?.length ?? 0} buyer accounts.</p></div>
          <label className="sd-search"><SearchIcon className="sd-icon" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search buyers..." /></label>
        </div>
        {error && <div className="ad-error" role="alert"><span>{error}</span><button type="button" className="ad-btn ad-btn-sm" onClick={load}>Retry</button></div>}
        {!rows ? <div className="sd-skeleton-list" aria-busy="true"><div className="sd-skeleton sd-skeleton-line" /><div className="sd-skeleton sd-skeleton-line" /></div>
          : <div className="ad-table-wrap"><table className="ad-table"><thead><tr><th>Buyer</th><th>Status</th><th>Inquiries</th><th>Quotations</th><th>Orders</th><th>Spend</th><th>Actions</th></tr></thead><tbody>
            {filtered.map((b) => (
              <tr key={b.id}>
                <td><div className="ad-product"><span className="ad-supplier-avatar" style={{ background: "linear-gradient(145deg,#2f5f9e,#4b7ab8)" }}>{initials(b.name)}</span><span className="ad-product-copy"><strong>{b.name}</strong><small>{b.email} · {b.company ?? b.country ?? "—"}</small></span></div></td>
                <td><span className={`status-pill ${b.active ? "status-active" : "status-suspended"}`}>{b.active ? "Active" : "Suspended"}</span></td>
                <td>{b.metrics?.inquiries ?? 0}</td><td>{b.metrics?.quotations ?? 0}</td><td>{b.metrics?.orders ?? 0}</td><td>{formatPrice(b.metrics?.orderValue ?? 0)}</td>
                <td><div className="ad-actions">
                  <button type="button" className="ad-btn ad-btn-sm" onClick={() => openDetail(b.id)}>View</button>
                  <button type="button" className="ad-btn ad-btn-sm" disabled={busy === b.id} onClick={() => run(b.id, () => api.post(`/admin/buyers/${b.id}/suspend`, { active: !b.active }), b.active ? "Buyer suspended." : "Buyer reactivated.")}>{b.active ? "Suspend" : "Activate"}</button>
                </div></td>
              </tr>
            ))}
          </tbody></table></div>}
      </section>

      <Modal open={!!detail} title={detail?.buyer.name ?? "Buyer"} onClose={() => setDetail(null)} size="lg" footer={<button type="button" className="sd-btn sd-btn-ghost" onClick={() => setDetail(null)}>Close</button>}>
        {detail && (
          <div className="ad-detail-stack">
            <div className="ad-detail-grid">
              {[
                ["Email", detail.buyer.email],
                ["Company", detail.buyer.company ?? "-"],
                ["Country", detail.buyer.country ?? "-"],
                ["Joined", formatDate(detail.buyer.createdAt)],
                ["Inquiries", String(detail.inquiries.length)],
                ["Quotations", String(detail.quotations.length)],
                ["Orders", String(detail.orders.length)],
                ["Spend", formatPrice(detail.buyer.metrics?.orderValue ?? 0)],
              ].map(([l, v]) => (
                <div className="ad-detail-item" key={l}>
                  <span>{l}</span>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            <div className="ad-actions">
              <button type="button" className="ad-btn ad-btn-sm" disabled={busy === detail.buyer.id} onClick={() => run(detail.buyer.id, () => api.post(`/admin/buyers/${detail.buyer.id}/suspend`, { active: !detail.buyer.active }), "Buyer status updated.")}>{detail.buyer.active ? "Suspend" : "Activate"}</button>
              <button type="button" className="ad-btn ad-btn-sm ad-btn-danger-outline" disabled={busy === detail.buyer.id} onClick={() => { if (window.confirm("Delete this buyer account?")) run(detail.buyer.id, async () => { await api.delete(`/admin/buyers/${detail.buyer.id}`); setDetail(null); }, "Buyer deleted."); }}>Delete account</button>
            </div>
            <div className="ad-detail-sections">
              <div>
                <h3 className="ad-detail-heading">Recent quotations <small>{detail.quotations.length} total</small></h3>
                {detail.quotations.length ? (
                  <div className="ad-detail-table-wrap">
                    <table className="ad-table">
                      <thead><tr><th>Reference</th><th>Product</th><th>Status</th><th>Date</th></tr></thead>
                      <tbody>
                        {detail.quotations.slice(0, 8).map((q) => (
                          <tr key={q.id}>
                            <td><strong className="ad-mono">{q.reference}</strong></td>
                            <td>{q.productName}</td>
                            <td><StatusBadge status={q.status} /></td>
                            <td>{formatDate(q.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="ad-detail-empty">No quotations.</p>}
              </div>
              <div>
                <h3 className="ad-detail-heading">Recent orders <small>{detail.orders.length} total</small></h3>
                {detail.orders.length ? (
                  <div className="ad-detail-table-wrap">
                    <table className="ad-table">
                      <thead><tr><th>Order</th><th>Product</th><th>Status</th><th>Total</th></tr></thead>
                      <tbody>
                        {detail.orders.slice(0, 8).map((o) => (
                          <tr key={o.id}>
                            <td><strong className="ad-mono">{o.orderNumber}</strong></td>
                            <td>{o.productName}</td>
                            <td><StatusBadge status={o.status} /></td>
                            <td>{formatPrice(o.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="ad-detail-empty">No orders.</p>}
              </div>
            </div>
          </div>
        )}
      </Modal>
      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />}
    </div>
  );
}
