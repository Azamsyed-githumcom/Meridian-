import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ProductCard } from "@/components/ProductCard.js";
import { CtaBand, PageHero } from "@/components/site/PageKit.js";
import { ArrowRight, SearchIcon } from "@/components/Icons.js";
import type { Product, Category } from "@/utils/types.js";

type PartsData = {
  products: Product[];
  total: number;
  page: number;
  totalPages: number;
  categories: Category[];
  manufacturers: string[];
  brands: string[];
};

export function MarketplacePage() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<PartsData | null>(null);

  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const manufacturer = params.get("manufacturer") ?? "";
  const brand = params.get("brand") ?? "";
  const availability = params.get("availability") ?? "";
  const sort = params.get("sort") ?? "featured";

  useEffect(() => {
    let active = true;
    api.get<PartsData>(`/products?${params.toString()}`)
      .then((next) => { if (active) setData(next); })
      .catch(console.error);
    return () => { active = false; };
  }, [params]);

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    next.delete("page");
    setParams(next);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    update({ q: String(form.get("q") ?? "").trim() });
  };

  const clear = () => setParams(new URLSearchParams(), { replace: true });
  const hasFilters = Boolean(q || category || manufacturer || brand || availability);
  const goToPage = (page: number) => {
    const next = new URLSearchParams(params);
    next.set("page", String(page));
    setParams(next);
  };

  return (
    <div className="pg-page">
      <PageHero
        eyebrow="All parts"
        title={<>The full <em>catalogue.</em></>}
        intro="Search every replacement part by number, description, manufacturer or equipment model. Confirmed fitment is only a quote away."
        crumbs={[{ label: "Products", to: "/products" }, { label: "All parts" }]}
      >
        <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
        <Link to="/products" className="ns-btn ns-btn--ghost ns-btn--lg">Browse categories</Link>
      </PageHero>

      <section className="pg-section pg-section--tight">
        <div className="ns-container">
          <div className="pg-cat-toolbar">
            <form className="pg-cat-search" onSubmit={submit} role="search">
              <SearchIcon />
              <input
                key={q}
                name="q"
                defaultValue={q}
                placeholder="Part number, description, manufacturer or equipment model"
                aria-label="Search all products"
              />
              <button type="submit" className="ns-btn ns-btn--primary">Search</button>
            </form>
            <label className="pg-cat-sort">
              Sort
              <select value={sort} onChange={(event) => update({ sort: event.target.value })}>
                <option value="featured">Featured</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </label>
          </div>

          <div className="pg-filter-row">
            <label>
              Category
              <select value={category} onChange={(event) => update({ category: event.target.value })}>
                <option value="">All categories</option>
                {(data?.categories ?? []).map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
              </select>
            </label>
            <label>
              Manufacturer
              <select value={manufacturer} onChange={(event) => update({ manufacturer: event.target.value })}>
                <option value="">All manufacturers</option>
                {(data?.manufacturers ?? []).map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              Equipment brand
              <select value={brand} onChange={(event) => update({ brand: event.target.value })}>
                <option value="">All brands</option>
                {(data?.brands ?? []).map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              Availability
              <select value={availability} onChange={(event) => update({ availability: event.target.value })}>
                <option value="">Any availability</option>
                <option value="IN_STOCK">In stock</option>
                <option value="LIMITED">Limited stock</option>
                <option value="ON_REQUEST">On request</option>
              </select>
            </label>
            {hasFilters && (
              <button type="button" className="pg-filter-clear" onClick={clear}>Clear filters</button>
            )}
            <span className="pg-filter-count">{data ? `${data.total} parts` : "Loading…"}</span>
          </div>

          {!data ? (
            <div className="route-loading" style={{ minHeight: 260 }}>
              <div className="loading-lines" style={{ padding: "40px 0" }}>
                <div className="loading-line title" />
                <div className="loading-line medium" />
              </div>
            </div>
          ) : data.products.length ? (
            <>
              <div className="pg-product-grid">
                {data.products.map((product, index) => (
                  <ProductCard key={product.id} product={product} index={index} />
                ))}
              </div>

              {data.totalPages > 1 && (
                <nav className="pg-pagination" aria-label="Pagination">
                  <button
                    type="button"
                    className="ns-btn ns-btn--ghost"
                    onClick={() => goToPage(data.page - 1)}
                    disabled={data.page <= 1}
                  >
                    Previous
                  </button>
                  <span>Page {data.page} of {data.totalPages}</span>
                  <button
                    type="button"
                    className="ns-btn ns-btn--ghost"
                    onClick={() => goToPage(data.page + 1)}
                    disabled={data.page >= data.totalPages}
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          ) : (
            <div className="pg-empty">
              <h2>No parts matched your search.</h2>
              <p>Try a different part number or clear the filters. Our sourcing team can still locate the right component for your machine.</p>
              <div className="pg-empty__actions">
                <button type="button" className="ns-btn ns-btn--ghost" onClick={clear}>Clear filters</button>
                <Link to="/quote" className="ns-btn ns-btn--primary">Request a quote <ArrowRight /></Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <CtaBand
        title={<>Can&apos;t find <em>your part?</em></>}
        intro="Not every component is listed online. Send a part number, machine model or photo and our specialists will source it."
        primary={{ to: "/quote", label: "Request a quote" }}
        secondary={{ to: "/contact", label: "Contact us" }}
      />
    </div>
  );
}
