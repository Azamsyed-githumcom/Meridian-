import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { CatalogueSearch } from "@/components/CatalogueSearch.js";
import { CategoryPicture } from "@/components/CategoryPicture.js";
import { CtaBand, SectionHead, SiteHero } from "@/components/site/PageKit.js";
import { ArrowRight, ArrowUpRight, SearchIcon } from "@/components/Icons.js";
import { loadCatalogue, type CataloguePart } from "@/utils/catalogue.js";
import { useCatalogueCategories } from "@/hooks/catalogueCategories.js";

export function ProductsPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const legacyCategory = params.get("category");
  const legacyQuery = params.get("q");
  const [products, setProducts] = useState<CataloguePart[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const productCategories = useCatalogueCategories();

  useEffect(() => {
    let active = true;
    loadCatalogue()
      .then((next) => {
        if (!active) return;
        setProducts(next);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (active) setFailed(true);
      });
    return () => { active = false; };
  }, []);

  const countsByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products ?? []) {
      counts.set(product.categorySlug, (counts.get(product.categorySlug) ?? 0) + 1);
    }
    return counts;
  }, [products]);
  const countByCategory = (slug: string) => countsByCategory.get(slug) ?? 0;

  if (legacyQuery) {
    return <Navigate to={`/products/all?q=${encodeURIComponent(legacyQuery)}`} replace />;
  }
  const legacyCategoryMap: Record<string, string> = {
    hydraulics: "hydraulic-components",
    engine: "engine-components",
    undercarriage: "undercarriage-track-components",
    drivetrain: "transmission-drivetrain",
  };
  const categoryRedirect = legacyCategoryMap[legacyCategory ?? ""];
  if (categoryRedirect) {
    return <Navigate to={`/products/category/${categoryRedirect}`} replace />;
  }

  return (
    <div className="pg-page">
      <SiteHero
        eyebrow="Products"
        title={<>Parts that keep <em>heavy equipment moving.</em></>}
        intro="Explore the parts catalogue across dedicated equipment and vehicle system categories. Send a part number and machine model to request confirmed fitment and pricing."
        image="/images/hero-desktop.webp"
        imageAlt="Heavy equipment working on a large industrial site"
        badge={{
          kicker: `${productCategories.length} categories`,
          title: "Catalogue parts",
          text: "Source details preserved and fitment confirmed on request",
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

      <div className="catalogue-sticky-search">
        <div className="ns-container">
          <CatalogueSearch
            value={searchQuery}
            onChange={setSearchQuery}
            onSubmit={(value) => navigate(`/products/all${value.trim() ? `?q=${encodeURIComponent(value.trim())}` : ""}`)}
            parts={products}
            placeholder="Search part number, name, manufacturer or model"
            className="catalogue-sticky-search__box"
          />
        </div>
      </div>

      <section id="catalogue" className="pg-section pg-anchor">
        <div className="ns-container">
          <SectionHead
            eyebrow="Shop by category"
            title={<>Every system, <em>covered.</em></>}
            intro="Browse the parts identified from the supplied industrial catalogue. Parts without a confident category are held for review."
          />

          {!products && !failed ? (
            <div className="pg-grid pg-grid--3" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="pg-catalog-skeleton" />
              ))}
            </div>
          ) : !failed ? (
            <div className="pg-grid pg-grid--3">
              {productCategories.map((category) => (
                <Link
                  to={`/products/category/${category.slug}`}
                  className="pg-card pg-card--category"
                  key={category.slug}
                  aria-label={`Browse ${category.name}`}
                >
                  <div className="pg-card__media">
                    <CategoryPicture
                      category={category}
                      sizes="(max-width: 720px) 100vw, (max-width: 1080px) 50vw, 380px"
                    />
                    <span className="pg-card__count">{products ? `${countByCategory(category.slug)} parts` : "Loading parts"}</span>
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
              <p>The category catalogue could not be loaded. Please try again or send a part number to a specialist.</p>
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
