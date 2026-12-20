import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { CtaBand, SectionHead, SiteHero } from "@/components/site/PageKit.js";
import { ArrowRight, ArrowUpRight, SearchIcon } from "@/components/Icons.js";
import { categoryCardsFromApi } from "@/utils/siteData.js";
import type { Category, Product } from "@/utils/types.js";

type CatalogueData = { products: Product[]; categories?: Category[] };

const EMPTY_PRODUCTS: Product[] = [];
const EMPTY_CATEGORIES: Category[] = [];

export function ProductsPage() {
  const [params] = useSearchParams();
  const legacyCategory = params.get("category");
  const legacyQuery = params.get("q");
  const [data, setData] = useState<CatalogueData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    api.get<CatalogueData>("/products/all")
      .then((next) => {
        if (!active) return;
        setData({ products: next.products ?? [], categories: next.categories ?? [] });
      })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);

  const products = data?.products ?? EMPTY_PRODUCTS;
  const categories = data?.categories ?? EMPTY_CATEGORIES;
  const categoryCards = useMemo(() => categoryCardsFromApi(categories), [categories]);
  const countByCategory = (slug: string) =>
    products.filter((product) => product.category?.slug === slug).length;

  if (legacyQuery) {
    return <Navigate to={`/products/all?q=${encodeURIComponent(legacyQuery)}`} replace />;
  }
  if (legacyCategory && categoryCards.some((category) => category.slug === legacyCategory)) {
    return <Navigate to={`/products/category/${legacyCategory}`} replace />;
  }

  return (
    <div className="pg-page">
      <SiteHero
        eyebrow="Products"
        title={<>Parts that keep <em>heavy equipment moving.</em></>}
        intro="A specialist catalogue of ground engaging tools, hydraulics, undercarriage, engine, drivetrain and service parts — each matched to your machine and confirmed before it ships."
        image="/images/hero-desktop.webp"
        imageAlt="Heavy equipment working on a large industrial site"
        badge={{
          kicker: `${categoryCards.length} core categories`,
          title: "Every system covered",
          text: "Fitment-checked parts ready to dispatch",
        }}
        crumbs={[{ label: "Products" }]}
      >
        <a href="#catalogue" className="ns-btn ns-btn--primary ns-btn--lg">
          Explore Parts Catalogue <ArrowRight />
        </a>
        <Link to="/quote" className="ns-btn ns-btn--ghost ns-btn--lg">
          Request a Quote
        </Link>
      </SiteHero>

      <section id="catalogue" className="pg-section pg-anchor">
        <div className="ns-container">
          <SectionHead
            eyebrow="Shop by category"
            title={<>Every system, <em>covered.</em></>}
            intro={`${categoryCards.length} core categories spanning hydraulics, undercarriage, ground engaging tools, engines, drivetrain and service parts.`}
          />

          {!data && !failed ? (
            <div className="pg-grid pg-grid--3" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="pg-catalog-skeleton" />
              ))}
            </div>
          ) : categoryCards.length ? (
            <div className="pg-grid pg-grid--3">
              {categoryCards.map((category) => (
                <Link
                  to={`/products/category/${category.slug}`}
                  className="pg-card pg-card--category"
                  key={category.slug}
                  aria-label={`Browse ${category.name}`}
                >
                  <div className="pg-card__media">
                    <img src={category.image} alt={category.name} loading="lazy" />
                    <span className="pg-card__count">{countByCategory(category.slug)} parts</span>
                  </div>
                  <div className="pg-card__body">
                    <span className="pg-card__icon"><category.icon /></span>
                    <h3 className="pg-card__title">{category.name}</h3>
                    <p className="pg-card__text">{category.description}</p>
                    <div className="pg-card__tags">
                      {category.tags.map((tag) => <span key={tag}>{tag}</span>)}
                    </div>
                    <span className="pg-card__link">
                      Browse {category.name} <ArrowUpRight />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="pg-empty">
              <h2>{failed ? "Categories could not be loaded." : "No categories have been published yet."}</h2>
              <p>Categories are added by our team. Search the full catalogue or send a part number to a specialist in the meantime.</p>
              <div className="pg-empty__actions">
                <Link to="/products/all" className="ns-btn ns-btn--ghost">Search all products</Link>
                <Link to="/quote" className="ns-btn ns-btn--primary">Request a quote <ArrowRight /></Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="pg-section pg-section--tint">
        <div className="ns-container">
          <div className="pg-split">
            <div>
              <p className="ns-eyebrow"><span />Can&apos;t find it?</p>
              <h2 className="ns-h2">Let a specialist <em>source it.</em></h2>
              <p className="pg-body-copy">
                Not every part is listed online. Send a part number, machine model or photo and our sourcing team will
                locate OEM, aftermarket or rebuilt options through a global supplier network.
              </p>
              <ul className="pg-check-list">
                <li><SearchIcon /> Part identification from photos, numbers and serial plates</li>
                <li><SearchIcon /> Fitment verification before dispatch</li>
                <li><SearchIcon /> Hard-to-find and legacy equipment sourcing</li>
              </ul>
            </div>
            <div className="pg-support-card">
              <p className="ns-eyebrow ns-eyebrow--light"><span />Start here</p>
              <h3>Three ways to order.</h3>
              <ul className="pg-support-card__links">
                <li>
                  <Link to="/products/all">
                    <span>Search the full catalogue</span>
                    <ArrowRight />
                  </Link>
                </li>
                <li>
                  <Link to="/quote">
                    <span>Request a quote</span>
                    <ArrowRight />
                  </Link>
                </li>
                <li>
                  <Link to="/contact">
                    <span>Talk to a specialist</span>
                    <ArrowRight />
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        title={<>Find the right part. <em>Keep moving.</em></>}
        intro="Search by part number, brand or machine model, or send your details to our team for a same-day quote."
        primary={{ to: "/products/all", label: "Search products" }}
        secondary={{ to: "/quote", label: "Request a quote" }}
      />
    </div>
  );
}
