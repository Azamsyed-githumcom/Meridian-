import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ProductCard } from "@/components/ProductCard.js";
import { CtaBand, SiteHero } from "@/components/site/PageKit.js";
import { ArrowRight, SearchIcon } from "@/components/Icons.js";
import type { Product, Category } from "@/utils/types.js";

const PAGE_SIZE = 24;

type PartsData = {
  products: Product[];
  total: number;
  page: number;
  totalPages: number;
  categories: Category[];
  manufacturers: string[];
  brands: string[];
};

type PartsMeta = Omit<PartsData, "products">;

export function MarketplacePage() {
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PartsMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [searchInput, setSearchInput] = useState(params.get("q") ?? "");
  const [retryKey, setRetryKey] = useState(0);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const requestRef = useRef(0);

  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const manufacturer = params.get("manufacturer") ?? "";
  const brand = params.get("brand") ?? "";
  const availability = params.get("availability") ?? "";
  const sort = params.get("sort") ?? "featured";

  const filterQuery = useMemo(() => {
    const next = new URLSearchParams(params);
    next.delete("page");
    return next.toString();
  }, [params]);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed === q) return;
      const next = new URLSearchParams(params);
      if (trimmed) next.set("q", trimmed);
      else next.delete("q");
      next.delete("page");
      setParams(next, { replace: true });
    }, 350);
    return () => window.clearTimeout(handle);
  }, [searchInput, q, params, setParams]);

  useEffect(() => {
    const requestId = ++requestRef.current;
    const query = new URLSearchParams(filterQuery);
    query.set("page", "1");
    query.set("limit", String(PAGE_SIZE));
    setLoading(true);
    setLoadingMore(false);
    setFailed(false);
    api.get<PartsData>(`/products?${query.toString()}`)
      .then((next) => {
        if (requestId !== requestRef.current) return;
        setMeta(next);
        setItems(next.products);
        setLoading(false);
      })
      .catch((error) => {
        console.error(error);
        if (requestId !== requestRef.current) return;
        setItems([]);
        setFailed(true);
        setLoading(false);
      });
  }, [filterQuery, retryKey]);

  const hasMore = Boolean(meta && meta.page < meta.totalPages);

  const loadMore = useCallback(async () => {
    if (!meta || loading || loadingMore || !hasMore) return;
    const requestId = requestRef.current;
    setLoadingMore(true);
    try {
      const query = new URLSearchParams(filterQuery);
      query.set("page", String(meta.page + 1));
      query.set("limit", String(PAGE_SIZE));
      const next = await api.get<PartsData>(`/products?${query.toString()}`);
      if (requestId !== requestRef.current) return;
      setItems((previous) => {
        const seen = new Set(previous.map((item) => item.id));
        return [...previous, ...next.products.filter((item) => !seen.has(item.id))];
      });
      setMeta((previous) => previous ? { ...previous, page: next.page, total: next.total, totalPages: next.totalPages } : next);
    } catch (error) {
      console.error(error);
    } finally {
      if (requestId === requestRef.current) setLoadingMore(false);
    }
  }, [filterQuery, hasMore, loading, loadingMore, meta]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadMore();
      },
      { rootMargin: "240px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    next.delete("page");
    setParams(next);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = new URLSearchParams(params);
    const trimmed = searchInput.trim();
    if (trimmed) next.set("q", trimmed);
    else next.delete("q");
    next.delete("page");
    setParams(next);
  };

  const clearSearch = () => {
    setSearchInput("");
    update({ q: "" });
  };

  const clear = () => {
    setSearchInput("");
    setParams(new URLSearchParams(), { replace: true });
  };

  const hasFilters = Boolean(q || category || manufacturer || brand || availability);

  return (
    <div className="pg-page">
      <SiteHero
        eyebrow="All parts"
        title={<>The full <em>catalogue.</em></>}
        intro="Search every replacement part by product name, part number, manufacturer or supplier company. Confirmed fitment is only a quote away."
        image="/images/hero-desktop.webp"
        imageAlt="Hammer Industrial replacement parts catalogue"
        badge={{
          kicker: "Full catalogue",
          title: "OEM & aftermarket parts",
          text: "Excavator, dozer and loader components ready to quote.",
        }}
        crumbs={[{ label: "Products", to: "/products" }, { label: "All parts" }]}
      >
        <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
        <Link to="/products" className="ns-btn ns-btn--ghost ns-btn--lg">Browse categories</Link>
      </SiteHero>

      <section className="pg-section pg-section--tight">
        <div className="ns-container">
          <div className="pg-catalog-panel">
            <form className="pg-catalog-search" onSubmit={submit} role="search">
              <SearchIcon />
              <input
                name="q"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by product name, part number or company…"
                aria-label="Search all products"
                autoComplete="off"
              />
              {searchInput && (
                <button type="button" className="pg-catalog-clear-input" onClick={clearSearch} aria-label="Clear search">&times;</button>
              )}
              <button type="submit" className="ns-btn ns-btn--primary">Search</button>
            </form>

            <div className="pg-catalog-filters">
              <label>
                Category
                <select value={category} onChange={(event) => update({ category: event.target.value })}>
                  <option value="">All categories</option>
                  {(meta?.categories ?? []).map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
                </select>
              </label>
              <label>
                Manufacturer
                <select value={manufacturer} onChange={(event) => update({ manufacturer: event.target.value })}>
                  <option value="">All manufacturers</option>
                  {(meta?.manufacturers ?? []).map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label>
                Equipment brand
                <select value={brand} onChange={(event) => update({ brand: event.target.value })}>
                  <option value="">All brands</option>
                  {(meta?.brands ?? []).map((item) => <option key={item} value={item}>{item}</option>)}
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
              <label>
                Sort
                <select value={sort} onChange={(event) => update({ sort: event.target.value })}>
                  <option value="featured">Featured</option>
                  <option value="name">Name (A–Z)</option>
                  <option value="part-number">Part number</option>
                  <option value="views">Most viewed</option>
                  <option value="availability">Availability</option>
                </select>
              </label>
              {hasFilters && (
                <button type="button" className="pg-filter-clear" onClick={clear}>Clear all</button>
              )}
            </div>
          </div>

          <div className="pg-catalog-meta">
            <p>
              {loading ? "Searching catalogue…" : meta ? (
                <>Showing <strong>{items.length}</strong> of <strong>{meta.total}</strong> part{meta.total === 1 ? "" : "s"}</>
              ) : "Catalogue"}
              {q && !loading && meta ? <> for &ldquo;{q}&rdquo;</> : null}
            </p>
            {hasFilters && !loading && (
              <button type="button" className="pg-filter-clear" onClick={clear}>Reset filters</button>
            )}
          </div>

          {loading ? (
            <div className="pg-product-grid" aria-hidden="true">
              {Array.from({ length: 8 }).map((_, index) => <div key={index} className="pg-catalog-skeleton" />)}
            </div>
          ) : failed ? (
            <div className="pg-empty">
              <h2>The catalogue could not be loaded.</h2>
              <p>Check your connection and try again. Our sourcing team can also locate the part directly from a part number or machine model.</p>
              <div className="pg-empty__actions">
                <button type="button" className="ns-btn ns-btn--ghost" onClick={() => setRetryKey((key) => key + 1)}>Try again</button>
                <Link to="/quote" className="ns-btn ns-btn--primary">Request a quote <ArrowRight /></Link>
              </div>
            </div>
          ) : items.length ? (
            <>
              <div className="pg-product-grid">
                {items.map((product, index) => (
                  <ProductCard key={product.id} product={product} index={index} />
                ))}
              </div>
              <div ref={sentinelRef} className="pg-catalog-sentinel">
                {loadingMore ? (
                  <span className="pg-catalog-loading" role="status"><span className="pg-spinner" aria-hidden="true" /> Loading more parts…</span>
                ) : !hasMore && meta ? (
                  <span className="pg-catalog-end">All {meta.total} parts shown</span>
                ) : null}
              </div>
            </>
          ) : (
            <div className="pg-empty">
              <h2>No parts matched your search.</h2>
              <p>Try a different product name, part number, manufacturer or company. Our sourcing team can still locate the right component for your machine.</p>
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
