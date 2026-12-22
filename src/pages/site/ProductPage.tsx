import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { CategoryGallery, type GalleryEntry } from "@/components/CategoryGallery.js";
import { CatalogueSearch } from "@/components/CatalogueSearch.js";
import { QuantityStepper } from "@/components/QuantityStepper.js";
import { Breadcrumbs } from "@/components/site/PageKit.js";
import { CatalogueProductPage } from "@/components/CatalogueProductPage.js";
import { ArrowRight, CartIcon, CheckIcon } from "@/components/Icons.js";
import { formatPrice, parseJson, type SpecItem } from "@/utils/utils.js";
import type { Product } from "@/utils/types.js";
import { useCart } from "@/hooks/cart.js";

type ProductData = { product: Product; related: Product[] };

const availabilityLabel = (availability?: Product["availability"]) =>
  availability === "IN_STOCK" ? "In stock" : availability === "LIMITED" ? "Limited stock" : "On request";

const availabilityTone = (availability?: Product["availability"]) =>
  availability === "IN_STOCK" ? "stock" : availability === "LIMITED" ? "limited" : "request";

const productImages = (product: Product) => parseJson<string[]>(product.images, []);

/** Builds exactly four gallery entries drawn only from the selected product's category. */
function buildGalleryEntries(product: Product, related: Product[]): GalleryEntry[] {
  const pool: Product[] = [];
  const seen = new Set<string>();

  for (const item of [product, ...related]) {
    if (!item || item.category?.id !== product.category?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    pool.push(item);
  }

  const entries: GalleryEntry[] = [];
  const push = (item: Product, image: string, depth: number) => {
    if (entries.length >= 4) return;
    entries.push({ product: item, image, key: `${item.id}-${depth}` });
  };

  pool.forEach((item) => {
    const image = productImages(item)[0];
    if (image) push(item, image, 0);
  });

  for (let depth = 1; depth < 4 && entries.length < 4; depth += 1) {
    pool.forEach((item) => {
      const image = productImages(item)[depth];
      if (image) push(item, image, depth);
    });
  }

  return entries;
}

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { add } = useCart();
  const [data, setData] = useState<ProductData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [failed, setFailed] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [catalogueSearchQuery, setCatalogueSearchQuery] = useState("");
  const galleryEntries = useMemo(
    () => (data ? buildGalleryEntries(data.product, data.related) : []),
    [data],
  );

  useEffect(() => {
    if (!slug || slug.startsWith("part-")) return;
    setData(null);
    setNotFound(false);
    setFailed(false);
    api.get<ProductData>(`/products/${slug}`)
      .then((next) => {
        setActiveIndex(0);
        setAdded(false);
        setQuantity(1);
        setData(next);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setFailed(true);
      });
  }, [slug]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    setQuantity(1);
    setAdded(false);
    setActiveIndex(0);
  }, [slug]);

  if (slug?.startsWith("part-")) {
    return <CatalogueProductPage slug={slug} />;
  }

  if (notFound) {
    return (
      <div className="ns-container pg-notfound">
        <span className="ns-eyebrow"><span />404</span>
        <h1>Product not <em>found.</em></h1>
        <p>This product may have been removed or is pending review. Browse the catalogue to find an alternative.</p>
        <Link to="/products" className="ns-btn ns-btn--primary">Browse categories <ArrowRight /></Link>
      </div>
    );
  }

  if (failed) {
    return (
      <div className="ns-container pg-notfound">
        <span className="ns-eyebrow"><span />Products</span>
        <h1>Product unavailable.</h1>
        <p>This product could not be loaded right now. Browse the catalogue to find an alternative.</p>
        <Link to="/products/all" className="ns-btn ns-btn--primary">Browse all products <ArrowRight /></Link>
      </div>
    );
  }

  if (!data) {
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

  const { product: initialProduct } = data;
  const activeEntry = galleryEntries[activeIndex] ?? galleryEntries[0];
  const product = activeEntry?.product ?? initialProduct;
  const specs = parseJson<SpecItem[]>(product.specifications, []);
  const categoryHref = `/products/category/${product.category.slug}`;
  const quoteHref = `/quote?part=${encodeURIComponent(product.partNumber ?? "")}&product=${product.id}&machine=${encodeURIComponent(product.equipmentModel ?? "")}`;
  const hasPrice = product.price > 0;

  const selectProduct = (index: number) => {
    setActiveIndex(index);
    setAdded(false);
    setQuantity(1);
  };

  return (
    <div className="pg-page pd-page">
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
          <Breadcrumbs
            items={[
              { label: "Products", to: "/products" },
              { label: product.category.name, to: categoryHref },
              { label: product.name },
            ]}
          />
        </div>

        <section className="pd-main">
          <div className="pd-gallery">
            <CategoryGallery
              entries={galleryEntries}
              activeIndex={activeIndex}
              onSelect={selectProduct}
              categoryName={product.category.name}
            />
          </div>

          <div className="pd-info">
            <p className="ns-eyebrow"><span />{product.category.name}</p>
            <h1 className="pd-title">{product.name}</h1>
            <p className="pd-summary">{product.summary}</p>

            <div className="pd-badges">
              <span className={`pd-chip pd-chip--${availabilityTone(product.availability)}`}>
                {availabilityLabel(product.availability)}
              </span>
              {product.partNumber && <span className="pd-chip">Part no. {product.partNumber}</span>}
              {product.manufacturer && <span className="pd-chip">{product.manufacturer}</span>}
              {product.partType && <span className="pd-chip">{product.partType}</span>}
            </div>

            <div className="pd-price-row">
              <div>
                <span>Price</span>
                <strong>{hasPrice ? formatPrice(product.price, product.currency) : "Price on request"}</strong>
                <small>{hasPrice ? "Excludes freight" : "Confirmed by a specialist"}</small>
              </div>
              <div>
                <span>Availability</span>
                <strong>{availabilityLabel(product.availability)}</strong>
                <small>{product.leadTime}</small>
              </div>
              <div>
                <span>Min. order</span>
                <strong>{product.moq}</strong>
                <small>Units</small>
              </div>
            </div>

            <div className="pd-buy">
              <div className="pd-buy__qty">
                <span>Quantity</span>
                <QuantityStepper value={quantity} onChange={setQuantity} />
              </div>
              <button
                type="button"
                className="ns-btn ns-btn--primary ns-btn--lg"
                onClick={() => { add(product, quantity); setAdded(true); }}
              >
                <CartIcon /> Add to Cart
              </button>
              {added && (
                <Link to="/cart" className="pd-buy__added">
                  <CheckIcon /> Added — view cart
                </Link>
              )}
            </div>

            <div className="pd-secondary">
              <Link to={quoteHref} className="ns-btn ns-btn--ghost">Request a Quote <ArrowRight /></Link>
              <Link to={categoryHref} className="ns-btn ns-btn--ghost">Explore All Products</Link>
            </div>

            <div className="pd-description">
              <h2>Overview</h2>
              <p>{product.description}</p>
            </div>
          </div>
        </section>

        <section className="pd-details" id="specifications">
          <div className="pd-block">
            <h2>Technical specifications</h2>
            <dl className="pd-spec-list">
              {specs.map((spec, index) => (
                <div key={`${spec.label}-${index}`}>
                  <dt>{spec.label}</dt>
                  <dd>{spec.value}</dd>
                </div>
              ))}
              {product.origin && (
                <div>
                  <dt>Origin</dt>
                  <dd>{product.origin}</dd>
                </div>
              )}
            </dl>
          </div>

          <aside className="pd-block pd-fitment-card">
            <h2>Compatibility &amp; fitment</h2>
            <dl className="pd-fitment-list">
              <div><dt>Equipment brand</dt><dd>{product.equipmentBrand ?? "Various"}</dd></div>
              <div><dt>Model compatibility</dt><dd>{product.equipmentModel ?? "Confirm with a specialist"}</dd></div>
              <div><dt>Part type</dt><dd>{product.partType ?? "Replacement part"}</dd></div>
              <div><dt>Part number</dt><dd>{product.partNumber ?? "On request"}</dd></div>
            </dl>
            <p className="pd-fitment-note">
              Send your machine serial number and our parts specialists will confirm fitment before dispatch.
            </p>
            <Link to={quoteHref} className="ns-btn ns-btn--dark">Confirm fitment <ArrowRight /></Link>
          </aside>
        </section>

      </div>
    </div>
  );
}
