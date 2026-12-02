import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ProductCard } from "../../components/ProductCard.js";
import { ArrowRight, ArrowUpRight, SearchIcon } from "../../components/Icons.js";
import { formatPrice } from "@/utils/utils.js";
import type { Product, Category } from "@/utils/types.js";

type MarketplaceData = {
  products: Product[];
  total: number;
  page: number;
  totalPages: number;
  categories: Category[];
  countries: { country: string }[];
};

export function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<MarketplaceData | null>(null);

  const q = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";
  const country = searchParams.get("country") ?? "";
  const sort = searchParams.get("sort") ?? "newest";
  const minRaw = searchParams.get("min") ?? "";
  const maxRaw = searchParams.get("max") ?? "";
  const page = Number(searchParams.get("page")) || 1;

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    api.get<MarketplaceData>(`/products?${params.toString()}`).then(setData).catch(console.error);
  }, [searchParams]);

  const hrefWith = (patch: Record<string, string | undefined>, targetPage?: number) => {
    const p = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === undefined || v === "") p.delete(k);
      else p.set(k, v);
    });
    if (targetPage) p.set("page", String(targetPage));
    else p.delete("page");
    return `/marketplace?${p.toString()}`;
  };

  if (!data) {
    return (
      <div className="route-loading">
        <div className="loading-bar-top" />
        <div className="loading-lines" style={{ padding: "60px 4vw" }}>
          <div className="loading-line title" />
          <div className="loading-line medium" />
        </div>
        <div className="loading-grid" style={{ padding: "0 4vw" }}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <div key={i} className="loading-card" />)}
        </div>
      </div>
    );
  }

  const { products, total, totalPages, categories, countries } = data;
  const activeCategory = categories.find((c) => c.slug === category);
  const refinedCount = (country ? 1 : 0) + (minRaw ? 1 : 0) + (maxRaw ? 1 : 0);
  const start = total === 0 ? 0 : (page - 1) * 24 + 1;
  const end = Math.min(page * 24, total);

  const activeFilters: { label: string; href: string }[] = [];
  if (q) activeFilters.push({ label: `"${q}"`, href: hrefWith({ q: "" }) });
  if (activeCategory) activeFilters.push({ label: activeCategory.name, href: hrefWith({ category: "" }) });
  if (country) activeFilters.push({ label: country, href: hrefWith({ country: "" }) });
  if (minRaw) activeFilters.push({ label: `from ${formatPrice(Number(minRaw))}`, href: hrefWith({ min: "" }) });
  if (maxRaw) activeFilters.push({ label: `to ${formatPrice(Number(maxRaw))}`, href: hrefWith({ max: "" }) });

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const newParams = new URLSearchParams(searchParams);
    const qVal = String(form.get("q") ?? "").trim();
    if (qVal) newParams.set("q", qVal); else newParams.delete("q");
    const country2 = String(form.get("country") ?? "");
    if (country2) newParams.set("country", country2); else newParams.delete("country");
    const min2 = String(form.get("min") ?? "");
    if (min2) newParams.set("min", min2); else newParams.delete("min");
    const max2 = String(form.get("max") ?? "");
    if (max2) newParams.set("max", max2); else newParams.delete("max");
    const sort2 = String(form.get("sort") ?? "newest");
    newParams.set("sort", sort2);
    newParams.delete("page");
    setSearchParams(newParams);
  };

  return (
    <div className="catalogue-page">
      <header className="catalogue-hero">
        <div className="catalogue-title">
          <span className="section-number">The index / Approved catalogue</span>
          <h1>The <em>catalogue.</em></h1>
          <p>A working sourcebook of reviewed products. Search by name or material, narrow by origin and price, then go straight to the people who make it.</p>
        </div>
        <div className="catalogue-figure" aria-live="polite">
          <span>{String(total).padStart(2, "0")}</span>
          <small>published lines</small>
        </div>
      </header>

      <div className="catalogue-body">
        <form onSubmit={handleSearchSubmit} className="catalogue-toolbar" aria-label="Search and refine the catalogue">
          <div className="catalogue-search" role="search">
            <SearchIcon className="icon-20" />
            <label htmlFor="catalogue-q" className="sr-only">Search products</label>
            <input id="catalogue-q" type="search" name="q" defaultValue={q} placeholder="Search products, materials, origins" />
            <button type="submit" className="catalogue-search-button">Search</button>
          </div>

          <nav className="catalogue-categories" aria-label="Product categories">
            <Link to={hrefWith({ category: "" })} className={!category ? "active" : ""}>All lines</Link>
            {categories.map((cat) => (
              <Link to={hrefWith({ category: cat.slug })} key={cat.id} className={category === cat.slug ? "active" : ""}>
                {cat.name}
              </Link>
            ))}
          </nav>

          <div className="catalogue-controls">
            <details className="filter-drawer" open={refinedCount > 0}>
              <summary>
                Refine
                {refinedCount > 0 && <span className="filter-count">{refinedCount}</span>}
              </summary>
              <div className="filter-drawer-panel">
                <label>
                  <span>Origin</span>
                  <select name="country" defaultValue={country} aria-label="Filter by origin">
                    <option value="">Any country</option>
                    {countries.map((c) => (
                      <option key={c.country} value={c.country}>{c.country}</option>
                    ))}
                  </select>
                </label>
                <div className="price-inputs">
                  <label>
                    <span>Min price</span>
                    <input type="number" name="min" min="0" placeholder="0" defaultValue={minRaw} />
                  </label>
                  <label>
                    <span>Max price</span>
                    <input type="number" name="max" min="0" placeholder="Any" defaultValue={maxRaw} />
                  </label>
                </div>
                <button type="submit" className="button-dark small">Apply filters <ArrowRight className="icon-14" /></button>
              </div>
            </details>

            <label className="catalogue-sort">
              <span>Sort by</span>
              <select name="sort" defaultValue={sort} onChange={(e) => {
                const p = new URLSearchParams(searchParams);
                p.set("sort", e.target.value);
                p.delete("page");
                setSearchParams(p);
              }} aria-label="Sort products">
                <option value="newest">Newest</option>
                <option value="featured">Featured</option>
                <option value="price-asc">Price, low to high</option>
                <option value="price-desc">Price, high to low</option>
                <option value="name">Name, A–Z</option>
              </select>
            </label>

            <button type="submit" className="button-dark catalogue-apply">Apply</button>
            {activeFilters.length > 0 && <Link to="/marketplace" className="catalogue-clear">Clear all</Link>}
          </div>
        </form>

        {activeFilters.length > 0 && (
          <div className="active-filters" aria-label="Applied filters">
            <span>Filtered by</span>
            {activeFilters.map((f) => (
              <Link to={f.href} key={f.label}>{f.label} <span aria-hidden="true">×</span></Link>
            ))}
          </div>
        )}

        <div className="results-meta">
          <span>Showing {start}–{end} of {total} lines</span>
          <span>{activeCategory ? activeCategory.name : "All disciplines"}</span>
        </div>

        {products.length > 0 ? (
          <div className="catalogue-grid">
            {products.map((p, i) => (
              <ProductCard key={p.id} product={p} index={(page - 1) * 24 + i} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span>00</span>
            <h2>No lines match this brief.</h2>
            <p>Try a broader search or clear a filter.</p>
            <Link to="/marketplace" className="button-dark">Reset the catalogue <ArrowRight className="icon-16" /></Link>
          </div>
        )}

        {totalPages > 1 && (
          <nav className="catalogue-pagination" aria-label="Catalogue pages">
            {page > 1 ? (
              <Link to={hrefWith({}, page - 1)} className="button-outline small">← Previous</Link>
            ) : <span />}
            <span>Page {page} of {totalPages}</span>
            {page < totalPages ? (
              <Link to={hrefWith({}, page + 1)} className="button-outline small">Next →</Link>
            ) : <span />}
          </nav>
        )}
      </div>

      <section className="catalogue-closing">
        <p>Looking for something specific?</p>
        <h2>Describe the brief.<br /><em>We&apos;ll help you find the maker.</em></h2>
        <Link to="/register?role=BUYER" className="text-link">Create a buyer account <ArrowUpRight className="icon-16" /></Link>
      </section>
    </div>
  );
}
