import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CatalogueBrandFilter } from "@/components/CatalogueBrandFilter.js";
import { CatalogueProductCard } from "@/components/CatalogueProductCard.js";
import { CatalogueSearch } from "@/components/CatalogueSearch.js";
import { CtaBand, SiteHero } from "@/components/site/PageKit.js";
import { ArrowRight } from "@/components/Icons.js";
import {
  catalogueBrandOptions,
  cataloguePartMatchesSearch,
  loadCatalogue,
  mergeDynamicCatalogueParts,
  type CataloguePart,
} from "@/utils/catalogue.js";
import { api } from "@/utils/api.js";
import type { Product } from "@/utils/types.js";

const INITIAL_PRODUCT_COUNT = 70;
const PRODUCT_BATCH_SIZE = 70;

export function MarketplacePage() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<CataloguePart[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [searchInput, setSearchInput] = useState(params.get("q") ?? "");
  const [retryKey, setRetryKey] = useState(0);
  const [displayedCount, setDisplayedCount] = useState(INITIAL_PRODUCT_COUNT);

  const q = params.get("q") ?? "";
  const manufacturer = params.get("manufacturer") ?? "";

  useEffect(() => {
    setDisplayedCount(INITIAL_PRODUCT_COUNT);
  }, [q, manufacturer]);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    Promise.all([
      loadCatalogue(),
      api.get<{ products: Product[] }>("/marketplace").catch(() => ({ products: [] })),
    ])
      .then(([catalogue, dynamic]) => {
        if (!active) return;
        setProducts(mergeDynamicCatalogueParts(catalogue, dynamic.products));
        setLoading(false);
      })
      .catch((error) => {
        console.error(error);
        if (!active) return;
        setProducts([]);
        setFailed(true);
        setLoading(false);
      });
    return () => { active = false; };
  }, [retryKey]);

  const brands = useMemo(() => catalogueBrandOptions(products), [products]);
  const matches = useMemo(() => {
    return products
      .filter((item) => (!q || cataloguePartMatchesSearch(item, q))
        && (!manufacturer || item.manufacturer === manufacturer));
  }, [products, q, manufacturer]);

  const visibleProducts = matches.slice(0, displayedCount);

  const search = (value: string) => {
    setSearchInput(value);
    const next = new URLSearchParams(params);
    const trimmed = value.trim();
    if (trimmed) next.set("q", trimmed);
    else next.delete("q");
    next.delete("page");
    setParams(next, { replace: true });
  };

  const clear = () => {
    setSearchInput("");
    setParams(new URLSearchParams(), { replace: true });
  };

  const hasFilters = Boolean(q || manufacturer);

  return (
    <div className="pg-page">
      <SiteHero
        eyebrow="All parts"
        title={<>The full <em>catalogue.</em></>}
        intro="Search the supplied parts catalogue by description, part number, manufacturer or equipment model."
        image="/images/hero-desktop.webp"
        imageAlt="Hammer Industrial replacement parts catalogue"
        badge={{
          kicker: `${products.length} listed parts`,
          title: "Source details preserved",
          text: "Pricing, availability and images are shown only when provided.",
        }}
        crumbs={[{ label: "Products", to: "/products" }, { label: "All parts" }]}
      >
        <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
        <Link to="/products" className="ns-btn ns-btn--ghost ns-btn--lg">Browse categories</Link>
      </SiteHero>

      <div className="catalogue-sticky-search">
        <div className="ns-container">
          <CatalogueSearch
            value={searchInput}
            onChange={search}
            onSubmit={search}
            parts={products}
            placeholder="Search part number, name, manufacturer or model"
            className="catalogue-sticky-search__box"
          />
        </div>
      </div>

      <section className="pg-section pg-section--tight">
        <div className="ns-container">
          {!loading && !failed && (
            <CatalogueBrandFilter
              brands={brands}
              selected={manufacturer}
              totalCount={products.length}
              onSelect={(brand) => {
                const next = new URLSearchParams(params);
                if (brand) next.set("manufacturer", brand);
                else next.delete("manufacturer");
                next.delete("page");
                setParams(next, { replace: true });
              }}
            />
          )}

          <div className="pg-catalog-meta">
            <p>
              {loading ? "Searching catalogue…" : (
                <>Showing <strong>{visibleProducts.length}</strong> of <strong>{matches.length}</strong> matching parts ({products.length} total)</>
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
            <div className="catalogue-part-list">
                {visibleProducts.map((part) => (
                  <CatalogueProductCard key={part.id} part={part} />
                ))}
            </div>
          ) : (
            <div className="pg-empty">
              <h2>No parts matched your search.</h2>
              <p>Try a different description, part number, manufacturer or equipment model. Our sourcing team can still help identify it.</p>
              <div className="pg-empty__actions">
                <button type="button" className="ns-btn ns-btn--ghost" onClick={clear}>Clear filters</button>
                <Link to="/quote" className="ns-btn ns-btn--primary">Request a quote <ArrowRight /></Link>
              </div>
            </div>
          )}

          {!loading && !failed && displayedCount < matches.length && (
            <div className="catalogue-load-more">
              <p aria-live="polite">Showing {visibleProducts.length} of {matches.length} matching parts</p>
              <button
                type="button"
                className="catalogue-load-more__trigger"
                onClick={() => setDisplayedCount((current) => Math.min(current + PRODUCT_BATCH_SIZE, matches.length))}
              >
                Show More Products
              </button>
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
