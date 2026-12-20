import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ProductCard } from "@/components/ProductCard.js";
import { CtaBand, SiteHero } from "@/components/site/PageKit.js";
import { ArrowRight, SearchIcon } from "@/components/Icons.js";
import type { Category, Product } from "@/utils/types.js";

type PartsData = { products: Product[]; categories?: Category[] };

const availabilityOrder = { IN_STOCK: 0, LIMITED: 1, ON_REQUEST: 2 } as const;

export function MarketplacePage() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [searchInput, setSearchInput] = useState(params.get("q") ?? "");
  const [retryKey, setRetryKey] = useState(0);

  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const manufacturer = params.get("manufacturer") ?? "";
  const brand = params.get("brand") ?? "";
  const availability = params.get("availability") ?? "";
  const sort = params.get("sort") ?? "featured";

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
    let active = true;
    setLoading(true);
    setFailed(false);
    api.get<PartsData>("/products/all")
      .then((next) => {
        if (!active) return;
        setProducts(next.products ?? []);
        setCategories(next.categories ?? []);
        setLoading(false);
      })
      .catch((error) => {
        console.error(error);
        if (!active) return;
        setProducts([]);
        setCategories([]);
        setFailed(true);
        setLoading(false);
      });
    return () => { active = false; };
  }, [retryKey]);

  const manufacturers = useMemo(
    () => [...new Set(products.map((item) => item.manufacturer).filter((value): value is string => Boolean(value)))].sort(),
    [products],
  );
  const brands = useMemo(
    () => [...new Set(products.map((item) => item.equipmentBrand).filter((value): value is string => Boolean(value)))].sort(),
    [products],
  );

  const matches = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products
      .filter((item) => {
        if (needle) {
          const haystack = `${item.name} ${item.summary} ${item.description} ${item.partNumber ?? ""} ${item.manufacturer ?? ""} ${item.equipmentBrand ?? ""} ${item.equipmentModel ?? ""} ${item.partType ?? ""} ${item.supplier?.company ?? ""}`.toLowerCase();
          if (!haystack.includes(needle)) return false;
        }
        if (category && item.category?.slug !== category) return false;
        if (manufacturer && item.manufacturer !== manufacturer) return false;
        if (brand && item.equipmentBrand !== brand) return false;
        if (availability && item.availability !== availability) return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === "name") return a.name.localeCompare(b.name);
        if (sort === "part-number") return (a.partNumber ?? "").localeCompare(b.partNumber ?? "");
        if (sort === "views") return b.views - a.views;
        if (sort === "availability") {
          return availabilityOrder[a.availability ?? "ON_REQUEST"] - availabilityOrder[b.availability ?? "ON_REQUEST"];
        }
        return Number(b.featured) - Number(a.featured);
      });
  }, [products, q, category, manufacturer, brand, availability, sort]);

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
                  {categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
                </select>
              </label>
              <label>
                Manufacturer
                <select value={manufacturer} onChange={(event) => update({ manufacturer: event.target.value })}>
                  <option value="">All manufacturers</option>
                  {manufacturers.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label>
                Equipment brand
                <select value={brand} onChange={(event) => update({ brand: event.target.value })}>
                  <option value="">All brands</option>
                  {brands.map((item) => <option key={item} value={item}>{item}</option>)}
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
              {loading ? "Searching catalogue…" : (
                <>Showing <strong>{matches.length}</strong> of <strong>{products.length}</strong> part{products.length === 1 ? "" : "s"}</>
              )}
              {q && !loading ? <> for &ldquo;{q}&rdquo;</> : null}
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
          ) : matches.length ? (
            <>
              <div className="pg-product-grid">
                {matches.map((product, index) => (
                  <ProductCard key={product.id} product={product} index={index} />
                ))}
              </div>
              <div className="pg-catalog-sentinel">
                <span className="pg-catalog-end">All {matches.length} parts shown</span>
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
