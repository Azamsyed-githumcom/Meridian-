import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { CategoryForm } from "../../components/forms/CategoryForm.js";
import { ArrowUpRight } from "../../components/Icons.js";
import type { Category } from "@/utils/types.js";

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<(Category & { _count: { products: number } })[] | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    api.get<{ categories: (Category & { _count: { products: number } })[] }>("/admin/categories")
      .then((d) => setCategories(d.categories))
      .catch(console.error);
  };

  useEffect(load, []);

  const handleDelete = async (cat: Category & { _count: { products: number } }) => {
    if (!window.confirm(`Delete the ${cat.name} category?`)) return;
    setDeleting(cat.id);
    setError(null);
    try {
      await api.delete(`/admin/categories/${cat.id}`);
      load();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? "Could not delete.";
      setError(msg);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="workspace-page">
      <header className="workspace-hero compact">
        <div>
          <span className="section-number">Taxonomy / {String(categories?.length ?? 0).padStart(2, "0")} disciplines</span>
          <h1>Category <em>index.</em></h1>
          <p>Categories shape how buyers navigate the catalogue and how suppliers file submissions.</p>
        </div>
      </header>

      {error && <div className="form-message error" role="status">{error}</div>}

      <div className="profile-editor-layout">
        <div className="workspace-block">
          <div className="block-heading"><span>Current disciplines</span><h2>The catalogue taxonomy.</h2></div>
          <div className="category-admin-list">
            {!categories ? (
              <div className="loading-line medium" style={{ marginTop: 20 }} />
            ) : categories.map((cat, i) => (
              <article className="category-admin-row" key={cat.id}>
                <span className="review-queue-num">{String(i + 1).padStart(2, "0")}</span>
                <div className="category-admin-image">
                  <img src={cat.imageUrl} alt="" loading="lazy" style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }} />
                </div>
                <div>
                  <h3>{cat.name}</h3>
                  <p>{cat.description}</p>
                  <small>{cat._count.products} products · /{cat.slug}</small>
                </div>
                <div className="category-admin-actions">
                  <Link to={`/marketplace?category=${cat.slug}`} className="icon-button" aria-label={`View ${cat.name}`} target="_blank">
                    <ArrowUpRight className="icon-16" />
                  </Link>
                  <button
                    type="button"
                    className="button-text-danger"
                    disabled={deleting === cat.id}
                    onClick={() => handleDelete(cat)}
                  >
                    {deleting === cat.id ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
        <aside className="workspace-aside">
          <div className="side-card">
            <span className="section-number">Add a discipline</span>
            <h3>Extend the index.</h3>
            <CategoryForm onCreated={load} />
          </div>
        </aside>
      </div>
    </div>
  );
}
