import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { CategoryForm } from "../../components/forms/CategoryForm.js";
import { Modal, Toast } from "@/components/dashboard/DashboardUI.js";
import { ArrowUpRight, CompassIcon } from "../../components/Icons.js";
import type { Category } from "@/utils/types.js";

type CategoryRow = Category & { _count: { products: number } };
type Form = { name: string; slug: string; description: string; imageUrl: string; position: string; isActive: boolean };

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryRow[] | null>(null);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [form, setForm] = useState<Form>({ name: "", slug: "", description: "", imageUrl: "", position: "0", isActive: true });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const load = useCallback(() => {
    setError(null);
    api.get<{ categories: CategoryRow[] }>("/admin/categories").then((d) => setCategories(d.categories)).catch((err) => setError(err instanceof ApiError ? err.message : "Could not load categories."));
  }, []);
  useEffect(load, [load]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 3200); return () => window.clearTimeout(t); }, [toast]);

  const openEdit = (cat: CategoryRow) => { setEditing(cat); setForm({ name: cat.name, slug: cat.slug, description: cat.description ?? "", imageUrl: cat.imageUrl ?? "", position: String(cat.position ?? 0), isActive: cat.isActive !== false }); };
  const toggleActive = async (cat: CategoryRow) => {
    setBusy(cat.id);
    try {
      const nextActive = cat.isActive === false;
      await api.patch(`/admin/categories/${cat.id}`, { isActive: nextActive });
      setToast({ message: nextActive ? "Category activated." : "Category deactivated and hidden from the public catalogue.", tone: "success" });
      load();
    } catch (err) {
      setToast({ message: err instanceof ApiError ? err.message : "Could not update category status.", tone: "error" });
    } finally {
      setBusy(null);
    }
  };
  const move = async (cat: CategoryRow, direction: -1 | 1) => {
    const list = categories ?? [];
    const index = list.findIndex((item) => item.id === cat.id);
    const target = list[index + direction];
    if (!target) return;
    setBusy(cat.id);
    try {
      await Promise.all([
        api.patch(`/admin/categories/${cat.id}`, { position: target.position }),
        api.patch(`/admin/categories/${target.id}`, { position: cat.position }),
      ]);
      setToast({ message: "Category order updated.", tone: "success" });
      load();
    } catch (err) {
      setToast({ message: err instanceof ApiError ? err.message : "Could not reorder categories.", tone: "error" });
    } finally {
      setBusy(null);
    }
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(editing.id);
    try {
      await api.patch(`/admin/categories/${editing.id}`, { ...form, position: Number(form.position) });
      setToast({ message: "Category updated.", tone: "success" }); setEditing(null); load();
    } catch (err) { setToast({ message: err instanceof ApiError ? err.message : "Could not update category.", tone: "error" }); }
    finally { setBusy(null); }
  };
  const remove = async (cat: CategoryRow) => {
    if (!window.confirm(`Delete the ${cat.name} category?`)) return;
    setBusy(cat.id); setError(null);
    try { await api.delete(`/admin/categories/${cat.id}`); setToast({ message: "Category deleted.", tone: "success" }); load(); }
    catch (err) { setError(err instanceof ApiError ? err.message : "Could not delete category."); }
    finally { setBusy(null); }
  };

  return (
    <div className="ad-page">
      <section className="ad-hero ad-hero-single">
        <div className="ad-hero-copy">
          <span className="ad-hero-kicker"><span className="ad-hero-pulse" />Catalogue<span className="ad-hero-sep">/</span>Categories</span>
          <h1>Category <em>index.</em></h1>
          <p>Categories shape how buyers navigate the catalogue and how suppliers file submissions.</p>
        </div>
      </section>
      {error && <div className="ad-error" role="alert"><span>{error}</span><button type="button" className="ad-btn ad-btn-sm" onClick={load}>Retry</button></div>}

      <div className="ad-grid ad-grid-main">
        <section className="ad-card">
          <div className="ad-card-head">
            <div><h2>Current categories</h2><p>{categories?.length ?? 0} categories in the catalogue taxonomy.</p></div>
          </div>
          {!categories ? (
            <div className="sd-skeleton-list" aria-busy="true"><div className="sd-skeleton sd-skeleton-line" /><div className="sd-skeleton sd-skeleton-line" /></div>
          ) : categories.length ? (
            <div className="ad-table-wrap">
              <table className="ad-table">
                <thead><tr><th>Category</th><th>Description</th><th>Products</th><th>Actions</th></tr></thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td>
                        <div className="ad-product">
                          <span className="ad-thumb">
                            {cat.imageUrl ? <img src={cat.imageUrl} alt="" loading="lazy" /> : <CompassIcon className="ad-icon" />}
                          </span>
                          <span className="ad-product-copy">
                            <strong>{cat.name}</strong>
                            <small>/{cat.slug} · {cat.isActive === false ? "Inactive" : "Active"}</small>
                          </span>
                        </div>
                      </td>
                      <td>{cat.description || "-"}</td>
                      <td>{cat._count.products}</td>
                      <td>
                        <div className="ad-actions">
                          <Link to={`/products/category/${cat.slug}`} className="ad-row-link" aria-label={`View ${cat.name}`} target="_blank"><ArrowUpRight className="icon-14" /></Link>
                          <button type="button" className="ad-btn ad-btn-sm" onClick={() => openEdit(cat)}>Edit</button>
                          <button type="button" className="ad-btn ad-btn-sm" disabled={busy === cat.id} onClick={() => toggleActive(cat)}>{cat.isActive === false ? "Activate" : "Deactivate"}</button>
                          <button type="button" className="ad-btn ad-btn-sm" disabled={busy === cat.id || categories[0]?.id === cat.id} onClick={() => move(cat, -1)} aria-label={`Move ${cat.name} up`}>↑</button>
                          <button type="button" className="ad-btn ad-btn-sm" disabled={busy === cat.id || categories[categories.length - 1]?.id === cat.id} onClick={() => move(cat, 1)} aria-label={`Move ${cat.name} down`}>↓</button>
                          <button type="button" className="ad-btn ad-btn-sm ad-btn-danger-outline" disabled={busy === cat.id} onClick={() => remove(cat)}>{busy === cat.id ? "Working..." : "Delete"}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="ad-empty"><span className="ad-empty-icon"><CompassIcon className="ad-icon-lg" /></span><strong>No categories yet</strong><p>Add your first category using the form.</p></div>
          )}
        </section>
        <aside className="ad-card ad-category-aside">
          <div className="ad-card-head">
            <div><h2>Add a category</h2><p>Extend the catalogue index.</p></div>
          </div>
          <CategoryForm onCreated={() => { load(); window.dispatchEvent(new Event("hi:admin-nav-refresh")); }} />
        </aside>
      </div>

      <Modal open={!!editing} title={editing ? `Edit ${editing.name}` : "Edit category"} onClose={() => busy ? undefined : setEditing(null)} footer={<><button type="button" className="sd-btn sd-btn-ghost" onClick={() => setEditing(null)} disabled={!!busy}>Cancel</button><button type="submit" form="admin-category-edit" className="sd-btn sd-btn-primary" disabled={!!busy}>{busy ? "Saving..." : "Save changes"}</button></>}>
        {editing && (
          <form id="admin-category-edit" className="sd-form sd-form-grid" onSubmit={save}>
            <label className="sd-field"><span>Name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
            <label className="sd-field"><span>Slug</span><input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required /></label>
            <label className="sd-field sd-field-full"><span>Description</span><textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></label>
            <label className="sd-field sd-field-full"><span>Image URL</span><input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} required /></label>
            <label className="sd-field"><span>Position</span><input type="number" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /></label>
            <label className="sd-field" style={{ alignContent: "end" }}><span style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active in catalogue</span></label>
          </form>
        )}
      </Modal>
      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />}
    </div>
  );
}
