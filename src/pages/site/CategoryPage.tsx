import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { ProductCard } from "@/components/ProductCard.js";
import { CtaBand, SectionHead, SiteHero } from "@/components/site/PageKit.js";
import { ArrowRight, SearchIcon } from "@/components/Icons.js";
import { categoryCardsFromApi } from "@/utils/siteData.js";
import type { Category, Product } from "@/utils/types.js";

type CategoryData = { products: Product[]; categories: Category[] };

const EMPTY_CATEGORIES: Category[] = [];
const availabilityOrder = { IN_STOCK: 0, LIMITED: 1, ON_REQUEST: 2 } as const;

export function CategoryPage() {
  const { categorySlug } = useParams<{ categorySlug: string }>();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<CategoryData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!categorySlug) return;
    let active = true;
    setData(null);
    setNotFound(false);
    setFailed(false);
    api.get<CategoryData>(`/products/category/${encodeURIComponent(categorySlug)}`)
      .then((next) => {
        if (!active) return;
        setData({ products: next.products ?? [], categories: next.categories ?? [] });
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setFailed(true);
      });
    return () => { active = false; };
  }, [categorySlug]);

  const categoryCards = useMemo(
    () => categoryCardsFromApi(data?.categories ?? EMPTY_CATEGORIES),
    [data],
  );
  const category = categoryCards.find((item) => item.slug === categorySlug);

  if (!data) {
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

  if (notFound || !category) {
    return (
      <div className="ns-container pg-notfound">
        <span className="ns-eyebrow"><span />Category</span>
        <h1>Category not found.</h1>
        <p>The category you are looking for does not exist. Browse all products or choose a category below.</p>
        <Link to="/products" className="ns-btn ns-btn--primary">View all categories <ArrowRight /></Link>
      </div>
    );
  }

  const allProducts = data.products.filter((product) => product.category?.slug === category.slug);
  const q = (params.get("q") ?? "").trim();
  const availability = params.get("availability") ?? "";
  const manufacturer = params.get("manufacturer") ?? "";
  const brand = params.get("brand") ?? "";
  const partType = params.get("partType") ?? "";
  const sort = params.get("sort") ?? "featured";

  const matches = allProducts
    .filter((product) => {
      if (q) {
        const haystack = `${product.name} ${product.summary} ${product.description} ${product.partNumber ?? ""} ${product.manufacturer ?? ""} ${product.equipmentBrand ?? ""} ${product.equipmentModel ?? ""} ${product.partType ?? ""}`.toLowerCase();
        if (!haystack.includes(q.toLowerCase())) return false;
      }
      if (availability && product.availability !== availability) return false;
      if (manufacturer && product.manufacturer !== manufacturer) return false;
      if (brand && product.equipmentBrand !== brand) return false;
      if (partType && product.partType !== partType) return false;
      return true;
    })
    .sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "views") return b.views - a.views;
      if (sort === "availability") {
        return availabilityOrder[a.availability ?? "ON_REQUEST"] - availabilityOrder[b.availability ?? "ON_REQUEST"];
      }
      return Number(b.featured) - Number(a.featured);
    });

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next, { replace: true });
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    update({ q: String(form.get("q") ?? "").trim() });
  };

  const clear = () => setParams(new URLSearchParams(), { replace: true });
  const hasFilters = Boolean(q || availability || manufacturer || brand || partType);

  return (
    <div className="pg-page">
      <SiteHero
        eyebrow={category.short}
        title={category.name}
        intro={category.description}
        image={category.image}
        imageAlt={category.name}
        badge={{
          kicker: "In stock & ready to quote",
          title: `${allProducts.length} parts listed`,
          text: category.subcategories.slice(0, 3).join(" · "),
        }}
        crumbs={[{ label: "Products", to: "/products" }, { label: category.name }]}
      >
        <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a Quote <ArrowRight /></Link>
        <Link to="/products/all" className="ns-btn ns-btn--ghost ns-btn--lg">Explore All Products</Link>
      </SiteHero>

      <section className="pg-section pg-section--tight">
        <div className="ns-container">
          <div className="pg-cat-strip" aria-label="Product categories">
            <Link to="/products">
              All categories
            </Link>
            {categoryCards.map((item) => (
              <Link
                key={item.slug}
                to={`/products/category/${item.slug}`}
                className={item.slug === category.slug ? "is-active" : ""}
              >
                <item.icon /> {item.name}
              </Link>
            ))}
          </div>

          <div className="pg-cat-list-head">
            <SectionHead
              eyebrow={`${allProducts.length} part${allProducts.length === 1 ? "" : "s"}`}
              title={<>Available in <em>{category.name}.</em></>}
              intro={category.subcategories.length
                ? `Sub-categories include ${category.subcategories.join(", ")}. Send a part number for confirmed fitment and pricing.`
                : "Send a part number for confirmed fitment and pricing."}
            />
          </div>

          <div className="pg-cat-toolbar">
            <form className="pg-cat-search" onSubmit={submit} role="search">
              <SearchIcon />
              <input
                key={q}
                name="q"
                defaultValue={q}
                placeholder={`Search ${category.name.toLowerCase()} by name, part number or model`}
                aria-label="Search this category"
              />
              <button type="submit" className="ns-btn ns-btn--primary">Search</button>
            </form>
            <label className="pg-cat-sort">
              Sort
              <select value={sort} onChange={(event) => update({ sort: event.target.value })}>
                <option value="featured">Featured</option>
                <option value="name">Name (A–Z)</option>
                <option value="availability">Availability</option>
                <option value="views">Most viewed</option>
              </select>
            </label>
          </div>

          <div className="pg-filter-row">
            {hasFilters && (
              <button type="button" className="pg-filter-clear" onClick={clear}>Clear filters</button>
            )}
            <span className="pg-filter-count">{matches.length} of {allProducts.length} parts</span>
          </div>

          {matches.length ? (
            <div className="pg-product-grid">
              {matches.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          ) : (
            <div className="pg-empty">
              <h2>{hasFilters ? "No parts matched your filters." : "No approved parts in this category yet."}</h2>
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
        title={<>Need help choosing <em>the right part?</em></>}
        intro="Tell us your machine model and serial number. We will confirm compatibility and availability before you order."
        primary={{ to: "/quote", label: "Request a quote" }}
        secondary={{ to: "/contact", label: "Contact us" }}
      />
    </div>
  );
}
