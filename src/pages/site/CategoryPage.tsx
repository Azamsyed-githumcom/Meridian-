import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CatalogueBrandFilter } from "@/components/CatalogueBrandFilter.js";
import { CatalogueProductCard } from "@/components/CatalogueProductCard.js";
import { CatalogueSearch } from "@/components/CatalogueSearch.js";
import { CtaBand, SectionHead, SiteHero } from "@/components/site/PageKit.js";
import { ArrowRight } from "@/components/Icons.js";
import { productCategories } from "@/utils/siteData.js";
import { categoryImageMeta } from "@/utils/categoryImages.js";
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

export function CategoryPage() {
  const { categorySlug } = useParams<{ categorySlug: string }>();
  const [params, setParams] = useSearchParams();
  const [parts, setParts] = useState<CataloguePart[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [displayedCount, setDisplayedCount] = useState(INITIAL_PRODUCT_COUNT);

  useEffect(() => {
    let active = true;
    setParts(null);
    setFailed(false);
    Promise.all([
      loadCatalogue(),
      api.get<{ products: Product[] }>("/marketplace").catch(() => ({ products: [] })),
    ])
      .then(([catalogue, dynamic]) => {
        if (!active) return;
        setParts(mergeDynamicCatalogueParts(catalogue, dynamic.products));
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!active) return;
        setFailed(true);
      });
    return () => { active = false; };
  }, []);

  const q = (params.get("q") ?? "").trim();
  const manufacturer = params.get("manufacturer") ?? "";

  useEffect(() => {
    setDisplayedCount(INITIAL_PRODUCT_COUNT);
  }, [q, manufacturer, categorySlug]);

  const category = productCategories.find((item) => item.slug === categorySlug);
  const allProducts = useMemo(
    () => (parts ?? []).filter((part) => part.categorySlug === categorySlug),
    [parts, categorySlug],
  );
  const brands = useMemo(() => catalogueBrandOptions(allProducts), [allProducts]);
  const matches = useMemo(() => {
    return allProducts
      .filter((part) => (!q || cataloguePartMatchesSearch(part, q))
        && (!manufacturer || part.manufacturer === manufacturer));
  }, [allProducts, q, manufacturer]);
  const visibleParts = matches.slice(0, displayedCount);

  if (!category) {
    return (
      <div className="ns-container pg-notfound">
        <span className="ns-eyebrow"><span />Category</span>
        <h1>Category not found.</h1>
        <p>The category you are looking for does not exist. Browse all products or choose a category below.</p>
        <Link to="/products" className="ns-btn ns-btn--primary">View all categories <ArrowRight /></Link>
      </div>
    );
  }

  if (!parts) {
    if (failed) {
      return (
        <div className="ns-container pg-notfound">
          <span className="ns-eyebrow"><span />Category</span>
          <h1>Category unavailable.</h1>
          <p>This category could not be loaded right now. Try again or browse the full catalogue.</p>
          <Link to="/products/all" className="ns-btn ns-btn--primary">Browse all products <ArrowRight /></Link>
        </div>
      );
    }
    return (
      <div className="route-loading">
        <div className="loading-bar-top" />
        <div className="loading-hero">
          <div className="loading-block" style={{ flex: 1, margin: "40px 4vw" }} />
          <div className="loading-lines" style={{ padding: "40px 4vw 40px 0" }}>
            <div className="loading-line title" />
            <div className="loading-line medium" />
            <div className="loading-line short" />
          </div>
        </div>
      </div>
    );
  }

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next, { replace: true });
  };

  const clear = () => setParams(new URLSearchParams(), { replace: true });
  const hasFilters = Boolean(q || manufacturer);
  const imageMeta = categoryImageMeta[category.slug];

  return (
    <div className="pg-page">
      <SiteHero
        eyebrow={category.short}
        title={category.name}
        intro={category.description}
        image={imageMeta?.src ?? category.image}
        imageAlt={category.name}
        imageSrcSet={imageMeta?.webpSrcSet}
        imageAvifSrcSet={imageMeta?.avifSrcSet}
        imageSizes="(max-width: 760px) 100vw, 660px"
        imageWidth={imageMeta?.width ?? 1200}
        imageHeight={imageMeta?.height ?? 900}
        badge={{
          kicker: "Parts listed",
          title: `${allProducts.length} parts listed`,
          text: category.subcategories.slice(0, 3).join(" · "),
        }}
        crumbs={[{ label: "Products", to: "/products" }, { label: category.name }]}
      >
        <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a Quote <ArrowRight /></Link>
        <Link to="/products/all" className="ns-btn ns-btn--ghost ns-btn--lg">Explore All Products</Link>
      </SiteHero>

      <div className="catalogue-sticky-search">
        <div className="ns-container">
          <CatalogueSearch
            value={q}
            onChange={(value) => update({ q: value.trim() })}
            onSubmit={(value) => update({ q: value.trim() })}
            parts={parts}
            categorySlug={category.slug}
            placeholder={`Search ${category.name.toLowerCase()} by part number, name or model`}
            className="catalogue-sticky-search__box"
          />
        </div>
      </div>

      <section className="pg-section pg-section--tight">
        <div className="ns-container">
          <div className="pg-cat-list-head">
            <SectionHead
              eyebrow={`${allProducts.length} part${allProducts.length === 1 ? "" : "s"}`}
              title={<>Listed in <em>{category.name}.</em></>}
              intro={category.subcategories.length
                ? `Sub-categories include ${category.subcategories.join(", ")}. Send a part number for confirmed fitment and pricing.`
                : "Send a part number for confirmed fitment and pricing."}
            />
          </div>

          <CatalogueBrandFilter
            brands={brands}
            selected={manufacturer}
            totalCount={allProducts.length}
            onSelect={(brand) => update({ manufacturer: brand })}
          />

          <div className="pg-filter-row">
            {hasFilters && (
              <button type="button" className="pg-filter-clear" onClick={clear}>Clear filters</button>
            )}
            <span className="pg-filter-count">{visibleParts.length} of {matches.length} matching parts</span>
          </div>

          {matches.length ? (
            <div className="catalogue-part-list">
                {visibleParts.map((part) => (
                  <CatalogueProductCard key={part.id} part={part} />
                ))}
            </div>
          ) : (
            <div className="pg-empty">
              <h2>{hasFilters ? "No parts matched your filters." : "No confidently classified parts in this category yet."}</h2>
              <p>Try a different part number or clear the filters. Our sourcing team can still locate the right component for your machine.</p>
              <div className="pg-empty__actions">
                <button type="button" className="ns-btn ns-btn--ghost" onClick={clear}>Clear filters</button>
                <Link to="/quote" className="ns-btn ns-btn--primary">Request a quote <ArrowRight /></Link>
              </div>
            </div>
          )}

          {displayedCount < matches.length && (
            <div className="catalogue-load-more">
              <p aria-live="polite">Showing {visibleParts.length} of {matches.length} matching parts</p>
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
        title={<>Need help choosing <em>the right part?</em></>}
        intro="Tell us your machine model and serial number. We will confirm compatibility and availability before you order."
        primary={{ to: "/quote", label: "Request a quote" }}
        secondary={{ to: "/contact", label: "Contact us" }}
      />
    </div>
  );
}
