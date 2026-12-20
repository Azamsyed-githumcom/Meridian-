import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { Modal, Toast } from "@/components/dashboard/DashboardUI.js";
import { ArrowUpRight, SearchIcon, ShieldCheck, StoreIcon } from "@/components/Icons.js";
import { formatDate, formatPrice, initials } from "@/utils/utils.js";
import type { AdminSupplierRecord, AdminOrder, AdminQuotation, Product } from "@/utils/types.js";

type Detail = { supplier: AdminSupplierRecord; products: Product[]; orders: AdminOrder[]; quotations: AdminQuotation[] };

export function AdminSuppliersPage() {
  const [rows, setRows] = useState<AdminSupplierRecord[] | null>(null);
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => { setError(null); api.get<{ suppliers: AdminSupplierRecord[] }>("/admin/suppliers").then((d) => setRows(d.suppliers)).catch((err) => setError(err instanceof ApiError ? err.message : "Could not load suppliers.")); }, []);
  useEffect(load, [load]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 3000); return () => window.clearTimeout(t); }, [toast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!rows) return [];
    if (!q) return rows;
    return rows.filter((s) => [s.name, s.email, s.company, s.supplierProfile?.companyName, s.supplierProfile?.location].some((v) => (v ?? "").toLowerCase().includes(q)));
  }, [rows, query]);

  const openDetail = async (id: string) => { try { setDetail(await api.get<Detail>(`/admin/suppliers/${id}`)); } catch (err) { setToast({ message: err instanceof ApiError ? err.message : "Could not load supplier.", tone: "error" }); } };
  const run = async (id: string, action: () => Promise<unknown>, ok: string) => {
    setBusy(id);
    try { await action(); setToast({ message: ok, tone: "success" }); await load(); if (detail?.supplier.id === id) setDetail(await api.get<Detail>(`/admin/suppliers/${id}`)); }
    catch (err) { setToast({ message: err instanceof ApiError ? err.message : "Action failed.", tone: "error" }); }
    finally { setBusy(null); }
  };

  return (
    <div className="ad-page">
      <section className="ad-hero ad-hero-single">
        <div className="ad-hero-copy">
          <span className="ad-hero-kicker"><span className="ad-hero-pulse" />Directory<span className="ad-hero-sep">/</span>Suppliers</span>
          <h1>Supplier <em>directory.</em></h1>
          <p>Monitor supplier accounts, verification, product activity and commercial performance.</p>
        </div>
      </section>

      <section className="ad-card">
        <div className="ad-card-head ad-card-head-center">
          <div><h2>Suppliers</h2><p>{rows?.length ?? 0} supplier accounts.</p></div>
          <label className="sd-search"><SearchIcon className="sd-icon" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search suppliers..." /></label>
        </div>
        {error && <div className="ad-error" role="alert"><span>{error}</span><button type="button" className="ad-btn ad-btn-sm" onClick={load}>Retry</button></div>}
        {!rows ? <div className="sd-skeleton-list" aria-busy="true"><div className="sd-skeleton sd-skeleton-line" /><div className="sd-skeleton sd-skeleton-line" /></div>
          : <div className="ad-table-wrap"><table className="ad-table"><thead><tr><th>Supplier</th><th>Status</th><th>Products</th><th>Orders</th><th>Open quotes</th><th>Revenue</th><th>Actions</th></tr></thead><tbody>
            {filtered.map((s) => (
              <tr key={s.id}>
                <td><div className="ad-product"><span className="ad-supplier-avatar">{initials(s.supplierProfile?.companyName ?? s.name)}</span><span className="ad-product-copy"><strong>{s.supplierProfile?.companyName ?? s.company ?? s.name}</strong><small>{s.email} · {s.supplierProfile?.location ?? s.country ?? "—"}</small></span></div></td>
                <td><div className="ad-status-stack"><span className={`status-pill ${s.active ? "status-active" : "status-suspended"}`}>{s.active ? "Active" : "Suspended"}</span>{s.supplierProfile?.verified && <span className="status-pill status-approved">Verified</span>}</div></td>
                <td>{s.metrics?.approved ?? 0} live / {s.metrics?.products ?? 0}</td>
                <td>{s.metrics?.orders ?? 0}</td>
                <td>{s.metrics?.openQuotes ?? 0}</td>
                <td>{formatPrice(s.metrics?.orderValue ?? 0)}</td>
                <td><div className="ad-actions">
                  <button type="button" className="ad-btn ad-btn-sm" onClick={() => openDetail(s.id)}>View</button>
                  <button type="button" className="ad-btn ad-btn-sm" disabled={busy === s.id} onClick={() => run(s.id, () => api.post(`/admin/suppliers/${s.id}/verify`, { verified: !s.supplierProfile?.verified }), s.supplierProfile?.verified ? "Supplier unverified." : "Supplier verified.")}>{s.supplierProfile?.verified ? "Unverify" : "Verify"}</button>
                  <button type="button" className="ad-btn ad-btn-sm" disabled={busy === s.id} onClick={() => run(s.id, () => api.post(`/admin/suppliers/${s.id}/suspend`, { active: !s.active }), s.active ? "Supplier suspended." : "Supplier reactivated.")}>{s.active ? "Suspend" : "Activate"}</button>
                </div></td>
              </tr>
            ))}
          </tbody></table></div>}
      </section>

      <Modal open={!!detail} title={detail?.supplier.supplierProfile?.companyName ?? detail?.supplier.name ?? "Supplier"} onClose={() => setDetail(null)} size="lg" footer={<button type="button" className="sd-btn sd-btn-ghost" onClick={() => setDetail(null)}>Close</button>}>
        {detail && (
          <div className="ad-detail-stack">
            <div className="ad-detail-grid">
              {[
                ["Email", detail.supplier.email],
                ["Location", detail.supplier.supplierProfile?.location ?? detail.supplier.country ?? "-"],
                ["Joined", formatDate(detail.supplier.createdAt)],
                ["Products", String(detail.products.length)],
                ["Orders", String(detail.orders.length)],
                ["Quotes", String(detail.quotations.length)],
              ].map(([l, v]) => (
                <div className="ad-detail-item" key={l}>
                  <span>{l}</span>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            <div className="ad-actions">
              {detail.supplier.supplierProfile?.slug && <Link to={`/suppliers/${detail.supplier.supplierProfile.slug}`} target="_blank" className="ad-btn ad-btn-sm">Public profile <ArrowUpRight className="icon-14" /></Link>}
              <button type="button" className="ad-btn ad-btn-sm" disabled={busy === detail.supplier.id} onClick={() => run(detail.supplier.id, () => api.post(`/admin/suppliers/${detail.supplier.id}/verify`, { verified: !detail.supplier.supplierProfile?.verified }), "Supplier verification updated.")}>{detail.supplier.supplierProfile?.verified ? "Unverify" : "Verify"}</button>
              <button type="button" className="ad-btn ad-btn-sm" disabled={busy === detail.supplier.id} onClick={() => run(detail.supplier.id, () => api.post(`/admin/suppliers/${detail.supplier.id}/suspend`, { active: !detail.supplier.active }), "Supplier status updated.")}>{detail.supplier.active ? "Suspend" : "Activate"}</button>
              <button type="button" className="ad-btn ad-btn-sm ad-btn-danger-outline" disabled={busy === detail.supplier.id} onClick={() => { if (window.confirm("Delete this supplier account?")) run(detail.supplier.id, async () => { await api.delete(`/admin/suppliers/${detail.supplier.id}`); setDetail(null); }, "Supplier deleted."); }}>Delete account</button>
            </div>
            <div className="ad-detail-sections">
              <div>
                <h3 className="ad-detail-heading">Recent products <small>{detail.products.length} total</small></h3>
                {detail.products.length ? (
                  <div className="ad-detail-table-wrap">
                    <table className="ad-table">
                      <thead><tr><th>Product</th><th>Status</th><th>Price</th></tr></thead>
                      <tbody>
                        {detail.products.slice(0, 8).map((p) => (
                          <tr key={p.id}>
                            <td>{p.name}</td>
                            <td><StatusBadge status={p.status} /></td>
                            <td>{formatPrice(p.price)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="ad-detail-empty">No products.</p>}
              </div>
            </div>
          </div>
        )}
      </Modal>
      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />}
    </div>
  );
}
