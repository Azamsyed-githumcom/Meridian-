import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { Modal, Toast } from "@/components/dashboard/DashboardUI.js";
import { ArrowUpRight, PackageIcon, SearchIcon } from "@/components/Icons.js";
import { formatDate, formatPrice, parseJson } from "@/utils/utils.js";
import type { Category, Product } from "@/utils/types.js";

type Response = { products: Product[]; counts: Record<string, number> };
const TABS = ["ALL", "APPROVED", "PENDING", "REJECTED", "DRAFT"] as const;
type EditForm = { name: string; summary: string; price: string; moq: string; leadTime: string; categoryId: string; status: string; availability: string; featured: boolean };

export function AdminProductsPage() {
  const [data, setData] = useState<Response | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [status, setStatus] = useState<(typeof TABS)[number]>("ALL");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<EditForm>({ name: "", summary: "", price: "", moq: "", leadTime: "", categoryId: "", status: "APPROVED", availability: "ON_REQUEST", featured: false });
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api.get<Response>(`/admin/products${status !== "ALL" ? `?status=${status}` : ""}`).then(setData).catch((err) => setError(err instanceof ApiError ? err.message : "Could not load products."));
  }, [status]);
  useEffect(load, [load]);
  useEffect(() => { api.get<{ categories: Category[] }>("/admin/categories").then((d) => setCategories(d.categories)).catch(() => undefined); }, []);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 3000); return () => window.clearTimeout(t); }, [toast]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data?.products ?? [];
    if (!q) return list;
    return list.filter((p) => [p.name, p.partNumber, p.summary, p.supplier?.supplierProfile?.companyName, p.supplier?.company, p.category?.name].some((v) => (v ?? "").toLowerCase().includes(q)));
  }, [data, query]);

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({ name: p.name, summary: p.summary ?? "", price: String(p.price ?? ""), moq: String(p.moq ?? 1), leadTime: p.leadTime ?? "", categoryId: p.categoryId, status: p.status, availability: p.availability ?? "ON_REQUEST", featured: !!p.featured });
  };

  const mutate = async (id: string, action: () => Promise<unknown>, ok: string) => {
    setBusy(id);
    try { await action(); setToast({ message: ok, tone: "success" }); window.dispatchEvent(new Event("hi:admin-nav-refresh")); load(); }
    catch (err) { setToast({ message: err instanceof ApiError ? err.message : "Action failed.", tone: "error" }); }
    finally { setBusy(null); }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(editing.id);
    try {
      await api.patch(`/admin/products/${editing.id}`, { name: form.name, summary: form.summary, price: Number(form.price), moq: Number(form.moq), leadTime: form.leadTime, categoryId: form.categoryId, status: form.status, availability: form.availability, featured: form.featured });
      setToast({ message: "Product updated.", tone: "success" }); setEditing(null); load();
    } catch (err) { setToast({ message: err instanceof ApiError ? err.message : "Could not update product.", tone: "error" }); }
    finally { setBusy(null); }
  };

  return (
    <div className="ad-page">
      <section className="ad-hero ad-hero-single">
        <div className="ad-hero-copy">
          <span className="ad-hero-kicker"><span className="ad-hero-pulse" />Catalogue<span className="ad-hero-sep">/</span>Products</span>
          <h1>Product <em>catalogue control.</em></h1>
          <p>Search, edit, feature, publish, unpublish or remove product listings across the marketplace.</p>
        </div>
      </section>

      <section className="ad-card">
        <div className="ad-card-head ad-card-head-center">
          <div><h2>Products</h2><p>{data?.products?.length ?? 0} products in current view.</p></div>
          <div className="ad-card-actions">
            <Link to="/admin/products/new" className="ad-btn ad-btn-primary">Add Product</Link>
            <label className="sd-search"><SearchIcon className="sd-icon" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products, supplier, category..." /></label>
          </div>
        </div>
        <div className="sd-tabs sd-tabs-wrap ad-tabs">
          {TABS.map((tab) => <button key={tab} type="button" className={status === tab ? "active" : ""} onClick={() => setStatus(tab)}>{tab === "ALL" ? "All" : tab.charAt(0) + tab.slice(1).toLowerCase()} <span className="sd-tab-count">{data?.counts?.[tab] ?? 0}</span></button>)}
        </div>
        {error && <div className="ad-error" role="alert"><span>{error}</span><button type="button" className="ad-btn ad-btn-sm" onClick={load}>Retry</button></div>}
        {!data ? <div className="sd-skeleton-list" aria-busy="true"><div className="sd-skeleton sd-skeleton-line" /><div className="sd-skeleton sd-skeleton-line" /></div>
          : rows.length ? <div className="ad-table-wrap"><table className="ad-table"><thead><tr><th>Product</th><th>Supplier</th><th>Category</th><th>Price</th><th>Status</th><th>Updated</th><th>Actions</th></tr></thead><tbody>
            {rows.map((p) => {
              const images = parseJson<string[]>(p.images, []);
              return (
                <tr key={p.id}>
                  <td><div className="ad-product"><span className="ad-thumb">{images[0] ? <img src={images[0]} alt="" /> : <PackageIcon className="ad-icon" />}</span><span className="ad-product-copy"><strong>{p.name}</strong><small>{p.partNumber ?? "No part number"}{p.featured ? " · Featured" : ""}</small></span></div></td>
                  <td>{p.supplier?.supplierProfile?.companyName ?? p.supplier?.company ?? p.supplier?.name ?? "—"}</td>
                  <td>{p.category?.name ?? "—"}</td>
                  <td>{formatPrice(p.price)}</td>
                  <td><StatusBadge status={p.status} /></td>
                  <td>{formatDate(p.updatedAt)}</td>
                  <td><div className="ad-actions">
                    <Link to={`/products/${p.slug}`} className="ad-row-link" target="_blank" aria-label={`View ${p.name}`}><ArrowUpRight className="icon-14" /></Link>
                    <button type="button" className="ad-btn ad-btn-sm" onClick={() => openEdit(p)}>Edit</button>
                    <button type="button" className="ad-btn ad-btn-sm" disabled={busy === p.id} onClick={() => mutate(p.id, () => api.post(`/admin/products/${p.id}/feature`), p.featured ? "Feature removed." : "Product featured.")}>{p.featured ? "Unfeature" : "Feature"}</button>
                    {p.status === "APPROVED"
                      ? <button type="button" className="ad-btn ad-btn-sm" disabled={busy === p.id} onClick={() => mutate(p.id, () => api.post(`/admin/products/${p.id}/unpublish`), "Product unpublished.")}>Unpublish</button>
                      : <button type="button" className="ad-btn ad-btn-sm" disabled={busy === p.id} onClick={() => mutate(p.id, () => api.post(`/admin/products/${p.id}/publish`), "Product published.")}>Publish</button>}
                    <button type="button" className="ad-btn ad-btn-sm ad-btn-danger-outline" disabled={busy === p.id} onClick={() => { if (window.confirm(`Delete ${p.name}?`)) mutate(p.id, () => api.delete(`/admin/products/${p.id}`), "Product deleted."); }}>Delete</button>
                  </div></td>
                </tr>
              );
            })}
          </tbody></table></div>
          : <div className="ad-empty"><span className="ad-empty-icon"><PackageIcon className="ad-icon-lg" /></span><strong>No products found</strong><p>Try another filter or search.</p></div>}
      </section>

      <Modal open={!!editing} title={editing ? `Edit ${editing.name}` : "Edit product"} onClose={() => busy ? undefined : setEditing(null)} size="lg" footer={<><button type="button" className="sd-btn sd-btn-ghost" onClick={() => setEditing(null)} disabled={!!busy}>Cancel</button><button type="submit" form="admin-product-edit" className="sd-btn sd-btn-primary" disabled={!!busy}>{busy ? "Saving..." : "Save changes"}</button></>}>
        {editing && (
          <form id="admin-product-edit" className="sd-form sd-form-grid" onSubmit={save}>
            <label className="sd-field sd-field-full"><span>Name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
            <label className="sd-field sd-field-full"><span>Summary</span><textarea rows={3} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></label>
            <label className="sd-field"><span>Price (CAD)</span><input type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></label>
            <label className="sd-field"><span>MOQ</span><input type="number" min="1" value={form.moq} onChange={(e) => setForm({ ...form, moq: e.target.value })} required /></label>
            <label className="sd-field"><span>Lead time</span><input value={form.leadTime} onChange={(e) => setForm({ ...form, leadTime: e.target.value })} /></label>
            <label className="sd-field"><span>Category</span><select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>{categories.filter((c) => c.isActive !== false || c.id === form.categoryId).map((c) => <option key={c.id} value={c.id}>{c.name}{c.isActive === false ? " (inactive)" : ""}</option>)}</select></label>
            <label className="sd-field"><span>Status</span><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="APPROVED">Approved</option><option value="PENDING">Pending</option><option value="REJECTED">Rejected</option><option value="DRAFT">Draft</option></select></label>
            <label className="sd-field"><span>Availability</span><select value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}><option value="IN_STOCK">In stock</option><option value="LIMITED">Limited</option><option value="ON_REQUEST">On request</option></select></label>
            <label className="sd-field" style={{ alignContent: "end" }}><span style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured product</span></label>
          </form>
        )}
      </Modal>
      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />}
    </div>
  );
}
