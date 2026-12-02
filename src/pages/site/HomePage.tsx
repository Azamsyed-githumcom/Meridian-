import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ProductCard } from "../../components/ProductCard.js";
import { HeroCarousel, type HeroCarouselItem } from "../../components/HeroCarousel.js";
import { ArrowRight, ArrowUpRight } from "../../components/Icons.js";
import { parseJson } from "@/utils/utils.js";
import type { Product, Category } from "@/utils/types.js";

type HomeData = {
  products: Product[];
  categories: (Category & { products: { id: string }[] })[];
  approvedCount: number;
  supplierCount: number;
  pendingCount: number;
};

const heroPhoto = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&crop=entropy&w=2400&q=88`;

const heroSlugs = [
  "s-ren-lounge-chair", "arc-floor-lamp", "rill-service-set", "rill-carafe",
  "vela-monitor-sm-2", "arched-oak-sideboard", "aluminium-envelope-14", "recycled-kraft-mailer",
];
const heroImages: Record<string, string> = {
  "s-ren-lounge-chair": heroPhoto("photo-1503602642458-232111445657"),
  "arc-floor-lamp": heroPhoto("photo-1507473885765-e6ed057f782c"),
  "rill-service-set": heroPhoto("photo-1519947486511-46149fa0a254"),
  "rill-carafe": heroPhoto("photo-1544816155-12df9643f363"),
  "vela-monitor-sm-2": heroPhoto("photo-1583394838336-acd977736f90"),
  "arched-oak-sideboard": heroPhoto("photo-1598300056393-4aac492f4344"),
  "aluminium-envelope-14": heroPhoto("photo-1560343090-f0409e92791a"),
  "recycled-kraft-mailer": heroPhoto("photo-1594633312681-425c7b97ccd1"),
};

export function HomePage() {
  const [data, setData] = useState<HomeData | null>(null);

  useEffect(() => {
    api.get<HomeData>("/products/home").then(setData).catch(console.error);
  }, []);

  if (!data) {
    return (
      <div className="route-loading">
        <div className="loading-bar-top" />
        <div className="loading-hero">
          <div className="loading-lines">
            <div className="loading-line short" />
            <div className="loading-line title" />
            <div className="loading-line medium" />
            <div className="loading-line short" />
          </div>
          <div className="loading-block" style={{ flex: 1 }} />
        </div>
        <div className="loading-grid">
          {[0, 1, 2, 3].map((i) => <div key={i} className="loading-card" />)}
        </div>
      </div>
    );
  }

  const { products, categories, approvedCount, supplierCount, pendingCount } = data;
  const productBySlug = new Map(products.map((p) => [p.slug, p]));
  const featured = products.filter((p) => p.featured);
  const heroItems: HeroCarouselItem[] = heroSlugs.flatMap((slug) => {
    const p = productBySlug.get(slug);
    if (!p) return [];
    const images = parseJson<string[]>(p.images, []);
    return [{
      slug: p.slug,
      name: p.name,
      supplier: p.supplier.supplierProfile?.companyName ?? p.supplier.company ?? "Independent supplier",
      category: p.category.name,
      image: heroImages[slug] ?? images[0] ?? p.category.imageUrl,
    }];
  });

  return (
    <>
      <section className="home-hero">
        <div className="hero-ghost" aria-hidden="true">MERIDIAN</div>
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> The Meridian Index / Vol. 01</div>
          <h1>A sharper way<br />to <em>source</em><br />the world.</h1>
          <p className="hero-intro">
            A B2B product marketplace for goods that earn their place. Every listing is reviewed for clear
            specifications, order terms and supplier readiness before buyers see it.
          </p>
          <div className="hero-actions">
            <Link to="/marketplace" className="button-dark">Enter the catalogue <ArrowRight className="icon-16" /></Link>
            <Link to="#the-standard" className="text-link">Our review standard <ArrowUpRight className="icon-14" /></Link>
          </div>
          <dl className="hero-stats">
            <div><dt>Published lines</dt><dd>{String(approvedCount).padStart(2, "0")}</dd></div>
            <div><dt>Approved sources</dt><dd>{String(supplierCount).padStart(2, "0")}</dd></div>
            <div><dt>In review</dt><dd>{String(pendingCount).padStart(2, "0")}</dd></div>
          </dl>
        </div>
        <div className="hero-visual">
          <HeroCarousel items={heroItems} />
        </div>
        <div className="hero-rail" aria-hidden="true">
          <span>Curated for the trade</span>
          <span>Est. 2026</span>
        </div>
      </section>

      <div className="ticker" aria-label="Marketplace categories">
        <div className="ticker-track">
          {[...categories, ...categories].map((cat, i) => (
            <Link to={`/marketplace?category=${cat.slug}`} key={`${cat.slug}-${i}`}>
              {cat.name} <span>↗</span>
            </Link>
          ))}
        </div>
      </div>

      <section className="standard-section" id="the-standard">
        <div className="section-side">
          <span className="section-number">02 / The standard</span>
          <span className="section-side-note">A marketplace is only as good as what it lets through.</span>
        </div>
        <div className="standard-main">
          <h2>Nothing reaches the floor until it has passed <em>the desk.</em></h2>
          <div className="standard-grid">
          <p>Meridian is not an open upload box. Suppliers submit goods with imagery, specifications, pricing and production detail. Our reviewers inspect every submission before it becomes visible to buyers.</p>
            <ol className="process-list">
              <li><span>01</span><div><strong>Submit</strong><small>Complete product dossier with imagery and specifications.</small></div></li>
              <li><span>02</span><div><strong>Inspect</strong><small>Admin review checks detail, clarity and supplier information.</small></div></li>
              <li><span>03</span><div><strong>Publish</strong><small>Approved lines enter the public catalogue. Others receive notes.</small></div></li>
            </ol>
          </div>
        </div>
      </section>

      <section className="index-section" id="categories">
        <div className="index-heading">
          <div>
            <span className="section-number">03 / Category index</span>
            <h2>Start with a discipline.</h2>
          </div>
          <Link to="/marketplace" className="text-link">View all lines <ArrowUpRight className="icon-14" /></Link>
        </div>
        <div className="category-index">
          {categories.map((cat, i) => (
            <Link to={`/marketplace?category=${cat.slug}`} className="category-row" key={cat.id}>
              <span className="category-row-num">{String(i + 1).padStart(2, "0")}</span>
              <span className="category-row-name">{cat.name}</span>
              <span className="category-row-desc">{cat.description}</span>
              <span className="category-row-count">{String(cat.products.length).padStart(2, "0")} lines</span>
              <span className="category-row-thumb">
                <img src={cat.imageUrl} alt="" loading="lazy" style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }} />
              </span>
              <ArrowUpRight className="icon-18 category-row-arrow" />
            </Link>
          ))}
        </div>
      </section>

      <section className="fieldnotes-section" id="journal">
        <div className="fieldnotes-heading">
          <div>
            <span className="section-number">04 / Approved goods</span>
            <h2>Objects worth<br /><em>a closer look.</em></h2>
          </div>
          <p>Useful products from vetted businesses across categories, built for real procurement.</p>
        </div>
        <div className="fieldnotes-grid">
          {featured.slice(0, 4).map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} variant={i === 0 ? "feature" : "standard"} />
          ))}
        </div>
        <Link to="/marketplace" className="catalogue-link">
          <span>Open the complete catalogue</span>
          <ArrowRight className="icon-20" />
        </Link>
      </section>

      <section className="buyer-benefits" aria-labelledby="buyer-benefits-title">
        <div className="buyer-benefits-intro">
          <span className="section-number">05 / Built for buying teams</span>
          <h2 id="buyer-benefits-title">Less chasing.<br /><em>Better decisions.</em></h2>
          <p>Every product page gives your team the information needed to begin a serious sourcing conversation.</p>
        </div>
        <div className="buyer-benefits-grid">
          <article><span>01</span><h3>Comparable details</h3><p>See pricing, minimum order quantity, lead time, origin and specifications in one consistent format.</p></article>
          <article><span>02</span><h3>Reviewed before listing</h3><p>Only approved submissions reach the public catalogue, keeping the search focused and useful.</p></article>
          <article><span>03</span><h3>Direct inquiry</h3><p>Ask for samples, custom terms or production timing from the product page when you are ready.</p></article>
        </div>
      </section>

      <section className="paths-section" id="how-it-works">
        <div className="path-card path-buyer">
          <span className="section-number">06 / For buyers</span>
          <h2>Source with<br /><em>the full picture.</em></h2>
          <p>Search the approved catalogue, compare specifications, inspect supplier dossiers and send a direct inquiry.</p>
          <Link to="/register?role=BUYER" className="path-link">Open a buyer account <ArrowRight className="icon-18" /></Link>
          <div className="path-index" aria-hidden="true">B</div>
        </div>
        <div className="path-card path-supplier">
          <span className="section-number">07 / For suppliers</span>
          <h2>Present your work<br /><em>with authority.</em></h2>
          <p>Build a professional profile, submit product dossiers, track review status and respond to buyer inquiries.</p>
          <Link to="/register?role=SUPPLIER" className="path-link">Join as a supplier <ArrowRight className="icon-18" /></Link>
          <div className="path-index" aria-hidden="true">S</div>
        </div>
      </section>
    </>
  );
}
