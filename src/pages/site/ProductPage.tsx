import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { api } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { ProductGallery } from "../../components/ProductGallery.js";
import { InquiryForm } from "../../components/InquiryForm.js";
import { ProductCard } from "../../components/ProductCard.js";
import { ArrowRight, ArrowUpRight } from "../../components/Icons.js";
import { parseJson, type SpecItem } from "@/utils/utils.js";
import type { Product } from "@/utils/types.js";

type ProductData = { product: Product; related: Product[] };

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState<ProductData | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setData(null);
    setNotFound(false);
    api.get<ProductData>(`/products/${slug}`)
      .then(setData)
      .catch((err) => {
        if (err?.status === 404) setNotFound(true);
      });
  }, [slug]);

  if (notFound) {
    return (
      <div className="state-page">
        <span className="section-number">404 / Not found</span>
        <h1>Listing not found.</h1>
        <p>This product may have been removed or is pending review.</p>
        <div className="state-actions">
        <Link to="/products/all" className="button-industrial">Back to products</Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="route-loading">
        <div className="loading-bar-top" />
        <div className="loading-hero">
          <div className="loading-block" style={{ flex: 1, margin: "40px 4vw 40px 4vw" }} />
          <div className="loading-lines" style={{ padding: "40px 4vw 40px 0" }}>
            <div className="loading-line title" />
            <div className="loading-line medium" />
            <div className="loading-line short" />
          </div>
        </div>
      </div>
    );
  }

  const { product, related } = data;
  const images = parseJson<string[]>(product.images, []);
  const specs = parseJson<SpecItem[]>(product.specifications, []);

  return (
    <div className="product-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/products/all">Products</Link>
        <span>/</span>
        <Link to={`/products/category/${product.category.slug}`}>{product.category.name}</Link>
        <span>/</span>
        <span aria-current="page">{product.name}</span>
      </nav>

      <section className="product-hero">
        <ProductGallery images={images} name={product.name} />

        <div className="product-info">
          <div className="product-info-head">
            <span className="section-number">{product.partNumber ?? "Replacement part"} / {product.category.name}</span>
            <h1>{product.name}</h1>
            <p className="product-summary">{product.summary}</p>
          </div>
          <div className="product-price-strip product-fitment-strip">
            <div><span>Availability</span><strong>{product.availability?.replace("_", " ") ?? "On request"}</strong></div>
            <div><span>Equipment</span><strong>{product.equipmentBrand ?? "Various"}</strong></div>
            <div><span>Models</span><strong>{product.equipmentModel ?? "Confirm fitment"}</strong></div>
          </div>
          <div className="product-description">
            <h2>The detail</h2>
            <p>{product.description}</p>
          </div>
          {specs.length > 0 && (
            <div className="product-specs">
              <h2>Specifications</h2>
              <dl>
                {specs.map((spec, i) => (
                  <div key={`${spec.label}-${i}`}>
                    <dt>{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          <div className="product-origin">
            <span>Origin</span>
            <strong>{product.origin ?? "Not specified"}</strong>
          </div>
        </div>

        <aside className="inquiry-panel">
          <div className="inquiry-panel-head">
            <span className="section-number">Get a quote</span>
            <h2>Confirm fitment, pricing and availability.</h2>
          </div>
          {user?.role === "BUYER" ? (
            <InquiryForm productId={product.id} productSlug={product.slug} productName={product.name} partNumber={product.partNumber} viewer={user} />
          ) : user ? (
            <div className="inquiry-gate">
              <p>Inquiries are available to registered buyers. You are signed in as a {user.role.toLowerCase()}.</p>
              <Link to={`/quote?part=${encodeURIComponent(product.partNumber ?? "")}&product=${product.id}`} className="button-industrial wide">Request a quote</Link>
              <Link to="/products/all" className="text-link">Back to products <ArrowRight className="icon-16" /></Link>
            </div>
          ) : (
            <div className="inquiry-gate">
              <p>Request a quote and a parts specialist will confirm fitment, pricing and availability for you.</p>
              <Link to={`/quote?part=${encodeURIComponent(product.partNumber ?? "")}&product=${product.id}`} className="button-industrial wide">Request a quote <ArrowRight className="icon-16" /></Link>
              <Link to={`/login?next=/products/${product.slug}`} className="text-link">Sign in to manage quotes</Link>
            </div>
          )}

          <div className="inquiry-supplier product-assurance">
            <span className="assurance-dot" aria-hidden="true" />
            <span><strong>Fitment support</strong><small>Send your serial number and our team will confirm the right part before you order.</small></span>
          </div>
        </aside>
      </section>

      {related.length > 0 && (
        <section className="related-section">
          <div className="related-heading">
            <div>
              <span className="section-number">Continue the search</span>
              <h2>Also in <em>{product.category.name}.</em></h2>
            </div>
            <Link to={`/products/category/${product.category.slug}`} className="text-link">See all <ArrowUpRight className="icon-16" /></Link>
          </div>
          <div className="related-grid">
            {related.map((item, i) => <ProductCard key={item.id} product={item} index={i} />)}
          </div>
        </section>
      )}
    </div>
  );
}
