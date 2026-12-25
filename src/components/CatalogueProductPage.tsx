import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Breadcrumbs } from "@/components/site/PageKit.js";
import { CatalogueSearch } from "@/components/CatalogueSearch.js";
import { CategoryPicture } from "@/components/CategoryPicture.js";
import { ArrowRight, CartIcon, CogIcon } from "@/components/Icons.js";
import { useCart } from "@/hooks/cart.js";
import { formatPrice } from "@/utils/utils.js";
import {
  catalogueCategoryBySlug,
  cataloguePartBySlug,
  partModelLabel,
  partTypeLabel,
  type CataloguePart,
} from "@/utils/catalogue.js";

export function CatalogueProductPage({ slug }: { slug: string }) {
  const navigate = useNavigate();
  const { add, has } = useCart();
  const [part, setPart] = useState<CataloguePart | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [failed, setFailed] = useState(false);
  const [catalogueSearchQuery, setCatalogueSearchQuery] = useState("");

  useEffect(() => {
    let active = true;
    setPart(null);
    setNotFound(false);
    setFailed(false);
    cataloguePartBySlug(slug)
      .then((item) => {
        if (!active) return;
        if (item) setPart(item);
        else setNotFound(true);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (active) setFailed(true);
      });
    return () => { active = false; };
  }, [slug]);

  if (failed || notFound) {
    return (
      <div className="ns-container pg-notfound">
        <span className="ns-eyebrow"><span />Catalogue</span>
        <h1>{failed ? "Catalogue unavailable." : "Part not found."}</h1>
        <p>{failed ? "The catalogue could not be loaded. Please try again shortly." : "This part is not in the published catalogue."}</p>
        <Link to="/products/all" className="ns-btn ns-btn--primary">Browse the catalogue <ArrowRight /></Link>
      </div>
    );
  }

  if (!part) {
    return <div className="route-loading"><div className="loading-bar-top" /></div>;
  }

  const category = catalogueCategoryBySlug(part.categorySlug);
  const quoteHref = `/quote?part=${encodeURIComponent(part.partNumber)}&product=${encodeURIComponent(part.productId ?? part.databaseId ?? part.id)}&machine=${encodeURIComponent(part.models.join(", "))}`;
  const partType = partTypeLabel(part.type);
  const inCart = has(part.id);
  const hasPrice = typeof part.price === "number" && part.price > 0;
  const priceLabel = hasPrice
    ? `${formatPrice(part.price as number, part.currency ?? "USD")}${part.moq ? ` (MOQ ${part.moq}${part.origin ? ` · ${part.origin}` : ""})` : ""}`
    : "Not provided — request a quote";

  return (
    <div className="pg-page catalogue-part-page">
      <div className="catalogue-sticky-search">
        <div className="ns-container">
          <CatalogueSearch
            value={catalogueSearchQuery}
            onChange={setCatalogueSearchQuery}
            onSubmit={(value) => navigate(`/products/all${value.trim() ? `?q=${encodeURIComponent(value.trim())}` : ""}`)}
            placeholder="Search part number, name, manufacturer or model"
            className="catalogue-sticky-search__box"
          />
        </div>
      </div>
      <div className="ns-container">
        <div className="pd-crumbs">
          <Breadcrumbs items={[
            { label: "Products", to: "/products" },
            { label: category?.name ?? "Parts", to: `/products/category/${part.categorySlug}` },
            { label: part.name },
          ]} />
        </div>
        <section className="catalogue-part-detail">
          <div className="catalogue-part-detail__image">
            {part.image ? (
              <img
                src={part.image}
                alt={part.name}
                loading="lazy"
                decoding="async"
                width="960"
                height="720"
              />
            ) : category ? (
              <CategoryPicture
                category={category}
                alt={`${category.name} category`}
                sizes="(max-width: 760px) 100vw, (max-width: 1100px) 45vw, 520px"
              />
            ) : <><CogIcon /><span>Product image not provided</span></>}
          </div>
          <div className="catalogue-part-detail__content">
            <p className="ns-eyebrow"><span />{category?.name ?? "Parts catalogue"}</p>
            <h1>{part.name}</h1>
            <p className="catalogue-part-detail__summary">{part.description}</p>
            <dl className="catalogue-part-detail__facts">
              <div><dt>Part number</dt><dd>{part.partNumber}</dd></div>
              <div><dt>Manufacturer</dt><dd>{part.manufacturer || "Not provided"}</dd></div>
              <div><dt>Equipment / compatible model</dt><dd>{partModelLabel(part.models)}</dd></div>
              {part.fitment && <div><dt>Fitment area</dt><dd>{part.fitment}</dd></div>}
              <div><dt>Type</dt><dd>{partType ?? "Not provided"}</dd></div>
              <div><dt>Subcategory</dt><dd>{part.subcategory ?? "Not provided"}</dd></div>
              {part.condition && <div><dt>Condition</dt><dd>{part.condition}</dd></div>}
              <div><dt>Availability</dt><dd>{part.availability ?? "Not provided"}</dd></div>
              {part.leadTime && <div><dt>Lead time</dt><dd>{part.leadTime}</dd></div>}
              {part.moq && <div><dt>Minimum order</dt><dd>{part.moq}</dd></div>}
              {part.origin && <div><dt>Origin</dt><dd>{part.origin}</dd></div>}
              <div><dt>Price</dt><dd>{priceLabel}</dd></div>
            </dl>
            {part.alternateDescriptions.length > 0 && (
              <div className="catalogue-part-detail__alternates">
                <h2>Other source descriptions</h2>
                <ul>{part.alternateDescriptions.map((description) => <li key={description}>{description}</li>)}</ul>
              </div>
            )}
            <div className="catalogue-part-detail__alternates">
              <h2>Technical specifications</h2>
              {part.specifications.length > 0 ? (
                <dl>{part.specifications.map((spec) => <div key={spec.label}><dt>{spec.label}</dt><dd>{spec.value}</dd></div>)}</dl>
              ) : <p>Not provided in the source catalogue.</p>}
            </div>
            {part.crossReferences && part.crossReferences.length > 0 && (
              <div className="catalogue-part-detail__alternates">
                <h2>Cross-references</h2>
                <ul>{part.crossReferences.map((reference) => <li key={reference}>{reference}</li>)}</ul>
              </div>
            )}
            {part.mechanicNotes && (
              <div className="catalogue-part-detail__alternates">
                <h2>Mechanic notes</h2>
                <p>{part.mechanicNotes}</p>
              </div>
            )}
            <div className="catalogue-part-detail__actions">
              <button type="button" className="ns-btn ns-btn--dark ns-btn--lg" onClick={() => add(part)} disabled={inCart}>
                <CartIcon /> {inCart ? "Added" : "Add to Cart"}
              </button>
              <Link to={quoteHref} className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
              <Link to={`/products/category/${part.categorySlug}`} className="ns-btn ns-btn--ghost ns-btn--lg">Browse {category?.name ?? "category"}</Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
