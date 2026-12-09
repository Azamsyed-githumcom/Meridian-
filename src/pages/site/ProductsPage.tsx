import { Link, Navigate, useSearchParams } from "react-router-dom";
import { ProductCard } from "@/components/ProductCard.js";
import { CtaBand, PageHero, SectionHead } from "@/components/site/PageKit.js";
import { ArrowRight, ArrowUpRight, SearchIcon } from "@/components/Icons.js";
import { products } from "@/utils/mockData.js";
import { categoryBySlug, productCategories } from "@/utils/siteData.js";

export function ProductsPage() {
  const [params] = useSearchParams();
  const legacyCategory = params.get("category");
  const legacyQuery = params.get("q");

  if (legacyCategory && categoryBySlug(legacyCategory)) {
    return <Navigate to={`/products/category/${legacyCategory}`} replace />;
  }
  if (legacyQuery) {
    return <Navigate to={`/products/all?q=${encodeURIComponent(legacyQuery)}`} replace />;
  }

  const featured = products.filter((product) => product.featured).slice(0, 3);

  return (
    <div className="pg-page">
      <PageHero
        eyebrow="Products"
        title={<>Parts for the <em>whole machine.</em></>}
        intro="From the cutting edge to the final drive, browse replacement parts by category. Every part is supplied with fitment support and a specialist available to confirm compatibility."
        crumbs={[{ label: "Products" }]}
      >
        <Link to="/products/all" className="ns-btn ns-btn--primary ns-btn--lg">
          Search all products <ArrowRight />
        </Link>
        <Link to="/quote" className="ns-btn ns-btn--ghost ns-btn--lg">
          Request a quote
        </Link>
      </PageHero>

      <section className="pg-section">
        <div className="ns-container">
          <SectionHead
            eyebrow="Shop by category"
            title={<>Every system, <em>covered.</em></>}
            intro="Six core categories covering hydraulics, undercarriage, ground engaging tools, engines, drivetrain and service parts."
            link={{ to: "/products/all", label: "Browse the full catalogue" }}
          />

          <div className="pg-grid pg-grid--3">
            {productCategories.map((category) => (
              <article className="pg-card" key={category.slug}>
                <Link to={`/products/category/${category.slug}`} className="pg-card__media" aria-label={category.name}>
                  <img src={category.image} alt={category.name} loading="lazy" />
                </Link>
                <div className="pg-card__body">
                  <span className="pg-card__icon"><category.icon /></span>
                  <h3 className="pg-card__title">
                    <Link to={`/products/category/${category.slug}`}>{category.name}</Link>
                  </h3>
                  <p className="pg-card__text">{category.description}</p>
                  <div className="pg-card__tags">
                    {category.tags.map((tag) => <span key={tag}>{tag}</span>)}
                  </div>
                  <Link to={`/products/category/${category.slug}`} className="pg-card__link">
                    Explore category <ArrowUpRight />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pg-section pg-section--tint">
        <div className="ns-container">
          <SectionHead
            eyebrow="Featured parts"
            title={<>In stock and <em>ready to ship.</em></>}
            intro="A snapshot of popular replacement parts. Send a part number and a specialist will confirm fitment and availability."
            link={{ to: "/products/all", label: "View all parts" }}
          />
          <div className="pg-product-grid">
            {featured.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        </div>
      </section>

      <section className="pg-section">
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
              <div className="pg-hero__actions">
                <Link to="/quote" className="ns-btn ns-btn--dark">Request a quote <ArrowRight /></Link>
                <Link to="/contact" className="ns-btn ns-btn--ghost">Talk to a specialist</Link>
              </div>
            </div>
            <div className="pg-split__media">
              <img
                src="https://images.unsplash.com/photo-1581092795360-fd1ca04f0952?auto=format&fit=crop&w=1200&q=80"
                alt="Hydraulic component detail"
                loading="lazy"
              />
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
