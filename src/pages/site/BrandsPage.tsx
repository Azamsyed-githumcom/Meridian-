import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, SearchIcon } from "@/components/Icons.js";
import { Breadcrumbs, CtaBand, SectionHead } from "@/components/site/PageKit.js";
import { brands } from "@/utils/siteData.js";

type BrandFilter = "All" | "Equipment" | "Component";

const equipmentBrands = brands.filter((brand) => brand.kind === "Equipment");
const componentBrands = brands.filter((brand) => brand.kind === "Component");
const featuredBrands = [
  ...equipmentBrands.slice(0, 2),
  ...componentBrands.slice(0, 2),
];

export function BrandsPage() {
  const [activeFilter, setActiveFilter] = useState<BrandFilter>("All");
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLowerCase();
  const visibleBrands = brands.filter((brand) => {
    const matchesKind = activeFilter === "All" || brand.kind === activeFilter;
    return matchesKind && brand.name.toLowerCase().includes(normalizedSearch);
  });

  const filters: { label: string; value: BrandFilter; count: number }[] = [
    { label: "All brands", value: "All", count: brands.length },
    { label: "Equipment", value: "Equipment", count: equipmentBrands.length },
    { label: "Components", value: "Component", count: componentBrands.length },
  ];

  return (
    <div className="pg-page pg-page--brands">
      <section className="pg-brand-hero">
        <div className="ns-container pg-brand-hero__inner">
          <div className="pg-brand-hero__copy">
            <Breadcrumbs items={[{ label: "Brands" }]} />
            <p className="ns-eyebrow ns-eyebrow--light"><span />Brand directory</p>
            <h1 className="pg-brand-hero__title">
              The right parts for <em>the names you run.</em>
            </h1>
            <p className="pg-brand-hero__intro">
              Browse equipment and component brands we source for heavy-duty applications.
              Ask our team to confirm fitment before you order.
            </p>
            <div className="pg-brand-hero__actions">
              <a href="#brand-directory" className="ns-btn ns-btn--primary ns-btn--lg">
                Explore brands <ArrowRight />
              </a>
              <Link to="/quote" className="ns-btn ns-btn--outline-light ns-btn--lg">
                Request a quote
              </Link>
            </div>
          </div>

          <div className="pg-brand-hero__panel" aria-hidden="true">
            <div className="pg-brand-hero__panel-head">
              <span>Brand coverage</span>
              <span>{brands.length} names</span>
            </div>
            <p className="pg-brand-hero__panel-title">Built around your equipment.</p>
            <div className="pg-brand-hero__featured">
              {featuredBrands.map((brand) => (
                <div className="pg-brand-hero__featured-item" key={brand.name}>
                  <span>{brand.kind === "Equipment" ? "Equipment" : "Component"}</span>
                  <strong>{brand.name}</strong>
                </div>
              ))}
            </div>
            <div className="pg-brand-hero__panel-foot">
              <span>{equipmentBrands.length} equipment brands</span>
              <span>{componentBrands.length} component brands</span>
            </div>
          </div>
        </div>
      </section>

      <section className="pg-section pg-brand-directory" id="brand-directory">
        <div className="ns-container">
          <SectionHead
            eyebrow="Find your brand"
            title={<>A clear path to <em>compatible parts.</em></>}
            intro="Search the directory, then open the catalogue to explore available parts."
          />

          <div className="pg-brand-tools">
            <label className="pg-brand-search">
              <SearchIcon />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search equipment or component brands"
                aria-label="Search brands"
              />
            </label>
            <div className="pg-brand-filters" role="group" aria-label="Filter brands by type">
              {filters.map((filter) => (
                <button
                  type="button"
                  className={activeFilter === filter.value ? "pg-brand-filter is-active" : "pg-brand-filter"}
                  key={filter.value}
                  onClick={() => setActiveFilter(filter.value)}
                  aria-pressed={activeFilter === filter.value}
                >
                  {filter.label} <span>{filter.count}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="pg-brand-count" aria-live="polite">
            Showing {visibleBrands.length} of {brands.length} brands
          </p>

          {visibleBrands.length > 0 ? (
            <div className="pg-brand-directory__grid">
              {visibleBrands.map((brand) => {
                const filterKey = brand.kind === "Equipment" ? "brand" : "manufacturer";
                const brandType = brand.kind === "Equipment" ? "equipment" : "component";
                return (
                  <Link
                    className="pg-brand-card"
                    key={brand.name}
                    to={`/products/all?${filterKey}=${encodeURIComponent(brand.name)}`}
                    aria-label={`Browse ${brand.name} ${brandType} parts`}
                  >
                    <span className="pg-brand-card__type">{brand.kind} brand</span>
                    <strong className="pg-brand-card__name">{brand.name}</strong>
                    <span className="pg-brand-card__action">
                      Explore parts <ArrowUpRight />
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="pg-brand-empty">
              <p>No brands match “{search}”.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setActiveFilter("All");
                }}
              >
                Clear search and filters
              </button>
            </div>
          )}

          <p className="pg-brand-legal">
            Brand names are shown for identification only. Their use does not imply affiliation,
            partnership, or endorsement.
          </p>
        </div>
      </section>

      <CtaBand
        eyebrow="Need help identifying a part?"
        title={<>Let’s confirm the <em>right fit.</em></>}
        intro="Send your part number, machine model, or a photo. Our team will help verify the right replacement."
        primary={{ to: "/quote", label: "Request a quote" }}
        secondary={{ to: "/contact", label: "Talk to our team" }}
      />
    </div>
  );
}
