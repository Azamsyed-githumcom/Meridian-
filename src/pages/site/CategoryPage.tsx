import { Link, useParams } from "react-router-dom";
import { ProductCard } from "@/components/ProductCard.js";
import { CtaBand, PageHero, SectionHead } from "@/components/site/PageKit.js";
import { ArrowRight } from "@/components/Icons.js";
import { products } from "@/utils/mockData.js";
import { categoryBySlug, productCategories } from "@/utils/siteData.js";

export function CategoryPage() {
  const { categorySlug } = useParams<{ categorySlug: string }>();
  const category = categoryBySlug(categorySlug);
  const matches = category ? products.filter((product) => product.category.slug === category.slug) : [];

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

  return (
    <div className="pg-page">
      <PageHero
        eyebrow={category.short}
        title={category.name}
        intro={category.description}
        image={category.image}
        imageAlt={category.name}
        crumbs={[{ label: "Products", to: "/products" }, { label: category.name }]}
      >
        <Link to={`/quote`} className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
        <Link to="/products/all" className="ns-btn ns-btn--ghost ns-btn--lg">Search all products</Link>
      </PageHero>

      <section className="pg-section">
        <div className="ns-container">
          <div className="pg-cat-strip" aria-label="Product categories">
            <Link to="/products" className="is-active">
              All categories
            </Link>
            {productCategories.map((item) => (
              <Link
                key={item.slug}
                to={`/products/category/${item.slug}`}
                className={item.slug === category.slug ? "is-active" : ""}
              >
                <item.icon /> {item.short}
              </Link>
            ))}
          </div>

          <div style={{ marginTop: 44 }}>
            <SectionHead
              eyebrow={`${matches.length} part${matches.length === 1 ? "" : "s"}`}
              title={<>Available in <em>{category.name}.</em></>}
              intro={`Sub-categories include ${category.subcategories.join(", ")}. Send a part number for confirmed fitment and pricing.`}
              link={{ to: "/products/all", label: "Search full catalogue" }}
            />
          </div>

          {matches.length ? (
            <div className="pg-product-grid">
              {matches.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          ) : (
            <div className="pg-empty">
              <h2>No listed parts in this category yet.</h2>
              <p>Our sourcing team can still locate the right component for your machine. Send us the part number to get started.</p>
              <Link to="/quote" className="ns-btn ns-btn--primary">Request a quote <ArrowRight /></Link>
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
