import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CatalogueProductCard } from "../../components/CatalogueProductCard.js";
import { CategoryPicture } from "../../components/CategoryPicture.js";
import { Reveal, StatCounter } from "../../components/Reveal.js";
import { HeroShowcase } from "../../components/home/HeroShowcase.js";
import { productCategories, companyStats } from "../../utils/siteData.js";
import { loadCatalogue, mergeDynamicCatalogueParts, type CataloguePart } from "../../utils/catalogue.js";
import { api } from "../../utils/api.js";
import type { Product } from "../../utils/types.js";
import {
  ArrowRight,
  ArrowUpRight,
  BoxesIcon,
  CheckIcon,
  CogIcon,
  CompassIcon,
  ExcavatorIcon,
  FactoryIcon,
  GlobeIcon,
  HelmetIcon,
  MountainIcon,
  PickaxeIcon,
  ShipIcon,
  TractorIcon,
  TruckIcon,
  WrenchIcon,
} from "../../components/Icons.js";

const localImages = ["/images/ground-engaging.webp", "/images/hydraulics.webp", "/images/undercarriage.webp", "/images/engine.webp", "/images/drivetrain.webp", "/images/service-tools.webp"];
const u = (id: number) => localImages[id % localImages.length];

const IMG = {
  pump: u(36237165),
  undercarriage: u(31543919),
  hydraulics: u(36532643),
  groundEngaging: u(29300854),
};
// Kept empty while the former editorial section is intentionally removed.
const reasons: { title: string; desc: string; Icon: typeof FactoryIcon }[] = [];

const industries = [
  { title: "Mining", desc: "Wear parts and components for high-tonnage mining fleets.", detail: "Undercarriage, GET and hydraulic components for continuous, high-abrasion operation.", Icon: PickaxeIcon },
  { title: "Construction", desc: "Dependable parts for excavators, loaders and site equipment.", detail: "Fast-moving replacement options for earthmoving fleets, attachments and job-site equipment.", Icon: HelmetIcon },
  { title: "Agriculture", desc: "Engine and drivetrain support for harvest and field machinery.", detail: "Engine, fuel and powertrain support to keep field schedules on track.", Icon: TractorIcon },
  { title: "Earthmoving", desc: "Undercarriage and GET solutions for abrasive ground conditions.", detail: "Fitment-focused track, roller, tooth and cutting-edge programs for demanding ground.", Icon: ExcavatorIcon },
  { title: "Quarrying", desc: "Aggregate handling parts built for continuous production.", detail: "Wear solutions and critical components for crushers, loaders, screens and conveyors.", Icon: MountainIcon },
  { title: "Heavy Equipment", desc: "Hydraulic and powertrain components for mixed fleets.", detail: "A practical supply partner for mixed fleets with varied machines and applications.", Icon: TruckIcon },
];

const partnerRows = [
  {
    direction: "left",
    brands: [
      { name: "Caterpillar" }, { name: "Komatsu" }, { name: "Volvo CE" }, { name: "Liebherr" },
      { name: "Hitachi" }, { name: "Doosan" }, { name: "John Deere" }, { name: "JCB" },
    ],
  },
  {
    direction: "right",
    brands: [
      { name: "Bosch Rexroth" }, { name: "Bosch" }, { name: "Cummins" }, { name: "Perkins" },
      { name: "Kawasaki" }, { name: "Isuzu" }, { name: "Caterpillar" }, { name: "Volvo CE" },
    ],
  },
  {
    direction: "left",
    brands: [
      { name: "Hitachi" }, { name: "Doosan" }, { name: "John Deere" }, { name: "JCB" },
      { name: "Bosch Rexroth" }, { name: "Bosch" }, { name: "Cummins" }, { name: "Isuzu" },
    ],
  },
];

const partnerBrandNames = [...new Set(partnerRows.flatMap((row) => row.brands.map((brand) => brand.name)))];

const services = [
  { title: "Custom manufacturing", desc: "Made-to-spec components and assemblies for unique applications and legacy machines.", Icon: FactoryIcon },
  { title: "Replacement parts", desc: "Aftermarket and OEM-equivalent parts with fitment confirmed before dispatch.", Icon: CogIcon },
  { title: "Product sourcing", desc: "We locate hard-to-find parts through a global network of manufacturers and rebuilders.", Icon: CompassIcon },
  { title: "Bulk supply", desc: "Volume programs, kits and planned replenishment for fleets and maintenance teams.", Icon: BoxesIcon },
  { title: "International distribution", desc: "Export-ready logistics and documentation to keep projects moving across borders.", Icon: ShipIcon },
];

const expertisePoints = [
  "Parts identification from photos, part numbers and serial plates",
  "Application and fitment verification before every dispatch",
  "Specialized sourcing for legacy and hard-to-find equipment",
  "Dedicated account support for fleets and distributors",
];

const globalRegions = ["North America", "South America", "Europe", "Middle East", "Asia-Pacific", "Africa"];

const news = [
  {
    tag: "Maintenance",
    title: "Extending undercarriage life in abrasive ground",
    excerpt: "Track tension, roller wear and operating habits all shape how long your undercarriage lasts. Here is where to focus first.",
    img: IMG.undercarriage,
    read: "5 min read",
  },
  {
    tag: "Sourcing",
    title: "How to identify a hydraulic pump from a serial plate",
    excerpt: "A quick, practical guide to reading the numbers that confirm the right replacement.",
    img: IMG.hydraulics,
    read: "4 min read",
  },
  {
    tag: "Guide",
    title: "Choosing the right tooth for the job",
    excerpt: "Penetration, abrasion and impact resistance — matching the tooth to the ground.",
    img: IMG.groundEngaging,
    read: "6 min read",
  },
];

const statIcons = [FactoryIcon, BoxesIcon, CogIcon, GlobeIcon] as const;
const HOME_FEATURED_PRODUCTS_LIMIT = 8;

export function HomePage() {
  const [activeProductCategory, setActiveProductCategory] = useState("all");
  const [activeIndustry, setActiveIndustry] = useState(0);
  const [typedWord, setTypedWord] = useState("");
  const [wordIndex, setWordIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [catalogueParts, setCatalogueParts] = useState<CataloguePart[] | null>(null);
  const [homeFailed, setHomeFailed] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadCatalogue(),
      api.get<{ products: Product[] }>("/marketplace").catch(() => ({ products: [] })),
    ])
      .then(([catalogue, dynamic]) => {
        if (active) setCatalogueParts(mergeDynamicCatalogueParts(catalogue, dynamic.products));
      })
      .catch((error: unknown) => {
        console.error(error);
        if (active) setHomeFailed(true);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const words = ["part.", "price.", "now."];
    const word = words[wordIndex];
    const complete = typedWord === word;
    const empty = typedWord === "";
    const timer = window.setTimeout(() => {
      if (complete && !deleting) setDeleting(true);
      else if (empty && deleting) { setDeleting(false); setWordIndex((current) => (current + 1) % words.length); }
      else setTypedWord(word.slice(0, typedWord.length + (deleting ? -1 : 1)));
    }, complete && !deleting ? 1300 : deleting ? 55 : 95);
    return () => window.clearTimeout(timer);
  }, [deleting, typedWord, wordIndex]);
  const products = catalogueParts ?? [];
  const categoryCards = productCategories;
  const filteredProducts = useMemo(() => {
    if (activeProductCategory !== "all") {
      return products.filter((product) => product.categorySlug === activeProductCategory);
    }
    const groups = categoryCards.map((card) =>
      products.filter((product) => product.categorySlug === card.slug),
    );
    const rounds = Math.max(0, ...groups.map((group) => group.length));
    const ordered: CataloguePart[] = [];
    const seen = new Set<string>();
    for (let index = 0; index < rounds; index += 1) {
      for (const group of groups) {
        const product = group[index];
        if (product && !seen.has(product.id)) {
          seen.add(product.id);
          ordered.push(product);
        }
      }
    }
    for (const product of products) {
      if (!seen.has(product.id)) ordered.push(product);
    }
    return ordered;
  }, [activeProductCategory, categoryCards, products]);
  const visibleProducts = filteredProducts.slice(0, HOME_FEATURED_PRODUCTS_LIMIT);
  const selectedCategory = categoryCards.find((category) => category.slug === activeProductCategory);
  const stats = companyStats.map((stat, index) => {
    if (index === 1) return { ...stat, value: categoryCards.length, suffix: "" };
    if (index === 2) return { ...stat, value: catalogueParts?.length ?? 0, suffix: "" };
    return stat;
  });
  const selectedIndustry = industries[activeIndustry];
  const SelectedIndustryIcon = selectedIndustry.Icon;

  return <div className="ns-home">
    <HeroShowcase />

    {/* 01 — COMPANY STATISTICS */}
    <section className="ns-stats" aria-label="Company statistics">
      <div className="ns-container ns-stats__inner">
        {stats.map((stat, index) => {
          const Icon = statIcons[index];
          return (
            <Reveal key={stat.label} variant="up" delay={index * 120} className="ns-stat">
              <span className="ns-stat__icon"><Icon /></span>
              <StatCounter value={stat.value} suffix={stat.suffix} />
              <span className="ns-stat__label">{stat.label}</span>
            </Reveal>
          );
        })}
      </div>
    </section>

    {/* 02 — PRODUCT CATEGORIES */}
    <section className="ns-section ns-cat-sec" id="categories">
      <div className="ns-container">
        <div className="ns-sec-head ns-sec-head--split">
          <Reveal variant="up">
            <p className="ns-eyebrow"><span />Parts by category</p>
            <h2 className="ns-h2">Built for the<br /><em>whole machine.</em></h2>
          </Reveal>
          <Reveal variant="up" delay={140} className="ns-sec-head__aside">
            <p className="ns-lead">Browse the supplied industrial parts catalogue across its 14 product categories.</p>
            <Link to="/products" className="ns-link">Browse all categories <ArrowRight /></Link>
          </Reveal>
        </div>

        <div className="ns-cat-grid">
          {categoryCards.map((category, index) => (
            <Reveal
              key={category.slug}
              variant="up"
              delay={index * 80}
              className={`ns-cat-card ${index === 0 ? "ns-cat-card--feature" : ""}`}
            >
              <Link to={`/products/category/${category.slug}`} className="ns-cat-card__link">
                <CategoryPicture
                  category={category}
                  sizes={
                    index === 0
                      ? "(max-width: 680px) 100vw, (max-width: 1080px) 100vw, 820px"
                      : "(max-width: 680px) 100vw, (max-width: 1080px) 50vw, 410px"
                  }
                />
                <span className="ns-cat-card__shade" />
                <span className="ns-cat-card__index">0{index + 1}</span>
                <span className="ns-cat-card__body">
                  <span className="ns-cat-card__icon"><category.icon /></span>
                  <span className="ns-cat-card__title">{category.name}</span>
                  <span className="ns-cat-card__desc">{category.description}</span>
                  <span className="ns-cat-card__tags">
                    {category.tags.map((tag) => <span key={tag}>{tag}</span>)}
                  </span>
                  <span className="ns-cat-card__cta">Explore <ArrowUpRight /></span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>

    {/* 03 — FEATURED PRODUCTS */}
    <section className="ns-section ns-featured" id="featured">
      <div className="ns-container">
        <div className="ns-sec-head ns-sec-head--split">
          <Reveal variant="up">
            <p className="ns-eyebrow"><span />Featured products</p>
            <h2 className="ns-h2">Parts for every<br /><em>machine system.</em></h2>
          </Reveal>
          <Reveal variant="up" delay={140} className="ns-sec-head__aside">
            <p className="ns-lead">Search the source-listed parts and request a quote when you need pricing or fitment confirmation.</p>
          </Reveal>
        </div>

        <div className="ns-featured__filters" role="group" aria-label="Filter products by category">
          <button
            type="button"
            className={`ns-featured__filter${activeProductCategory === "all" ? " is-active" : ""}`}
            aria-pressed={activeProductCategory === "all"}
            aria-controls="home-featured-products"
            onClick={() => setActiveProductCategory("all")}
          >
            <BoxesIcon /> All products
          </button>
          {categoryCards.map((category) => (
            <button
              key={category.slug}
              type="button"
              className={`ns-featured__filter${activeProductCategory === category.slug ? " is-active" : ""}`}
              aria-pressed={activeProductCategory === category.slug}
              aria-controls="home-featured-products"
              onClick={() => setActiveProductCategory(category.slug)}
            >
              <category.icon /> {category.name}
            </button>
          ))}
        </div>

        <p className="ns-featured__results" aria-live="polite">
          Showing {visibleProducts.length} of {filteredProducts.length} products
        </p>

        <div id="home-featured-products" className="catalogue-part-list ns-featured__grid">
          {visibleProducts.map((part, index) => (
            <Reveal key={part.id} variant="up" delay={Math.min(index * 45, 225)} className="ns-featured__item">
              <CatalogueProductCard part={part} />
            </Reveal>
          ))}
          {!visibleProducts.length && (
            <p className="ns-lead">
              {homeFailed ? "The catalogue is unavailable right now." : catalogueParts ? "No categorized catalogue parts are available." : "Loading catalogue parts…"}
            </p>
          )}
        </div>

        {filteredProducts.length > visibleProducts.length && (
          <div className="ns-featured__more">
            <Link
              to={selectedCategory ? `/products/category/${selectedCategory.slug}` : "/products/all"}
              className="ns-btn ns-btn--ghost ns-btn--lg"
            >
              {selectedCategory ? "View All in Category" : "Explore All Products"} <ArrowRight />
            </Link>
          </div>
        )}
      </div>
    </section>

    {/* 04 — ABOUT */}
    {/* 05 — WHY CHOOSE US */}
    {false && <><section className="ns-why" id="why">
      <div className="ns-container">
        <div className="ns-sec-head ns-sec-head--split ns-sec-head--light">
          <Reveal variant="up">
            <p className="ns-eyebrow ns-eyebrow--light"><span />Why choose us</p>
            <h2 className="ns-h2">The difference is<br /><em>in the details.</em></h2>
          </Reveal>
          <Reveal variant="up" delay={140} className="ns-sec-head__aside">
            <p className="ns-lead">More than a parts catalogue — a team built around uptime, fitment and long-term fleet support.</p>
          </Reveal>
        </div>

        <div className="ns-why__grid">
          {reasons.map((reason, index) => (
            <Reveal key={reason.title} variant="up" delay={index * 110} className="ns-why__card">
              <span className="ns-why__icon"><reason.Icon /></span>
              <h3>{reason.title}</h3>
              <p>{reason.desc}</p>
              <span className="ns-why__num">0{index + 1}</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>

    {/* 06 — INDUSTRIES */}
    </>}<section className="ns-section ns-industries" id="industries">
      <div className="ns-container">
        <div className="ns-sec-head ns-sec-head--split">
          <Reveal variant="up">
            <p className="ns-eyebrow"><span />Industries we serve</p>
            <h2 className="ns-h2">Proven where<br /><em>the work is hardest.</em></h2>
          </Reveal>
          <Reveal variant="up" delay={140} className="ns-sec-head__aside">
            <p className="ns-lead">From pit floor to field, our parts support the machines that keep critical industries moving.</p>
          </Reveal>
        </div>

        <div className="ns-industry-explorer">
          <div className="ns-industry-list" role="tablist" aria-label="Industries served">
          {industries.map((industry, index) => (
            <button key={industry.title} type="button" role="tab" aria-selected={index === activeIndustry} className={`ns-industry-tab${index === activeIndustry ? " is-active" : ""}`} onClick={() => setActiveIndustry(index)}>
              <industry.Icon /><span>{industry.title}</span><ArrowRight />
            </button>
          ))}
          </div>
          <Reveal variant="up" className="ns-industry-detail" key={selectedIndustry.title}>
            <span className="ns-industry-detail__icon"><SelectedIndustryIcon /></span>
            <p className="ns-eyebrow"><span />Industry focus</p>
            <h3>{selectedIndustry.title}</h3>
            <p>{selectedIndustry.detail}</p>
            <Link to="/industries" className="ns-link">Explore industry support <ArrowRight /></Link>
          </Reveal>
        </div>
      </div>
    </section>

    {/* 07 — GLOBAL BRANDS */}
    <section className="ns-brands" id="brands" aria-label="Equipment and component brands">
      <div className="ns-brands__marquees" aria-hidden="true">
        <div className="ns-brand-marquee">
          <div className="ns-brand-marquee__track">
            {[0, 1].map((groupIndex) => (
              <div className="ns-brand-marquee__group" key={groupIndex}>
                {partnerBrandNames.map((brand, brandIndex) => (
                  <div className="ns-brand-marquee__item" key={`${brand}-${brandIndex}`}>
                    <span className="ns-brand-marquee__name">{brand}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <ul className="ns-brands__sr-only" aria-label="Equipment and component brands shown">
        {partnerBrandNames.map((brand) => <li key={brand}>{brand}</li>)}
      </ul>
    </section>

    {/* 08 — SERVICES */}
    <section className="ns-section ns-services" id="services">
      <div className="ns-container ns-services__grid">
        <div className="ns-services__aside">
          <Reveal variant="left">
            <p className="ns-eyebrow"><span />Our services</p>
            <h2 className="ns-h2">From one part<br />to <em>full programs.</em></h2>
            <p className="ns-lead">Whether you need a single replacement or a managed supply program, we build the solution around your equipment and schedule.</p>
            <Link to="/services" className="ns-btn ns-btn--dark">Explore services <ArrowRight /></Link>
          </Reveal>
        </div>

        <div className="ns-services__list">
          {services.map((service, index) => (
            <Reveal
              key={service.title}
              variant={index % 2 === 0 ? "right" : "left"}
              delay={index * 100}
              className="ns-service"
            >
              <span className="ns-service__num">0{index + 1}</span>
              <span className="ns-service__icon"><service.Icon /></span>
              <div className="ns-service__body">
                <h3>{service.title}</h3>
                <p>{service.desc}</p>
              </div>
              <ArrowUpRight className="ns-service__arrow" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>

    {/* 09 — EXPERTISE */}
    <section className="ns-expertise" id="expertise">
      <div className="ns-container ns-expertise__grid">
        <Reveal variant="left" className="ns-expertise__media">
          <img src={IMG.pump} alt="Hydraulic pump component" loading="lazy" />
          <span className="ns-expertise__scan" />
          <span className="ns-expertise__tag"><WrenchIcon /> Fitment verified</span>
          <span className="ns-expertise__corner">Technical support</span>
        </Reveal>

        <div className="ns-expertise__copy">
          <Reveal variant="up">
            <p className="ns-eyebrow ns-eyebrow--light"><span />Our expertise</p>
            <h2 className="ns-h2">Knowledge that<br /><em>saves downtime.</em></h2>
            <p className="ns-lead">Part numbers only tell part of the story. Our specialists understand applications, compatibility and the realities of the field.</p>
          </Reveal>
          <ul className="ns-expertise__list">
            {expertisePoints.map((point, index) => (
              <Reveal key={point} variant="right" delay={index * 90} className="ns-expertise__item">
                <CheckIcon />
                <span>{point}</span>
              </Reveal>
            ))}
          </ul>
          <Reveal variant="up" delay={420}>
            <Link to="/contact" className="ns-btn ns-btn--primary">Talk to a specialist <ArrowRight /></Link>
          </Reveal>
        </div>
      </div>
    </section>

    {/* 10 — GLOBAL SUPPLY NETWORK */}
      <section className="ns-world" id="global">
      <div className="ns-container ns-world__grid">
        <div className="ns-world__copy">
          <Reveal variant="up">
            <p className="ns-eyebrow ns-eyebrow--light"><span />Global supply network</p>
            <h2 className="ns-h2">Local support.<br /><em>Worldwide reach.</em></h2>
            <p className="ns-lead">Warehouses, manufacturers and logistics partners across key markets keep parts moving — wherever your equipment runs.</p>
          </Reveal>
          <div className="ns-world__regions">
            {globalRegions.map((region, index) => (
              <Reveal key={region} variant="up" delay={index * 80} className="ns-region">
                <span className="ns-region__dot" />
                <span>{region}</span>
              </Reveal>
            ))}
          </div>
          <Reveal variant="up" delay={480}>
            <Link to="/contact" className="ns-btn ns-btn--primary">Discuss your market <ArrowRight /></Link>
          </Reveal>
        </div>

        <div className="ns-world__statement" aria-label="Supply network capabilities">
          <div className="ns-world__capability">
            <span>01</span>
            <div>
              <strong>Fitment support</strong>
              <small>Application guidance before parts are dispatched.</small>
            </div>
          </div>
          <div className="ns-world__capability">
            <span>02</span>
            <div>
              <strong>Export-ready logistics</strong>
              <small>Clear documentation and coordinated shipping.</small>
            </div>
          </div>
          <div className="ns-world__capability">
            <span>03</span>
            <div>
              <strong>Responsive sourcing</strong>
              <small>Practical alternatives for urgent requirements.</small>
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* 12 — NEWS & INSIGHTS */}
    {false && <><section className="ns-section ns-news" id="news">
      <div className="ns-container">
        <div className="ns-sec-head ns-sec-head--split">
          <Reveal variant="up">
            <p className="ns-eyebrow"><span />Latest news &amp; insights</p>
            <h2 className="ns-h2">Field notes and<br /><em>practical guides.</em></h2>
          </Reveal>
          <Reveal variant="up" delay={140} className="ns-sec-head__aside">
            <Link to="/industries" className="ns-link">All insights <ArrowRight /></Link>
          </Reveal>
        </div>

        <div className="ns-news__grid">
          <Reveal variant="up" className="ns-news__feature">
            <Link to="/industries" className="ns-news__feature-link">
              <img src={news[0].img} alt={news[0].title} loading="lazy" />
              <span className="ns-news__feature-body">
                <span className="ns-news__tag">{news[0].tag}</span>
                <h3>{news[0].title}</h3>
                <p>{news[0].excerpt}</p>
                <span className="ns-news__meta">{news[0].read} <ArrowRight /></span>
              </span>
            </Link>
          </Reveal>

          <div className="ns-news__list">
            {news.slice(1).map((article, index) => (
              <Reveal key={article.title} variant="right" delay={index * 140} className="ns-news__item">
                <Link to="/industries" className="ns-news__item-link">
                  <img src={article.img} alt={article.title} loading="lazy" />
                  <span className="ns-news__item-body">
                    <span className="ns-news__tag">{article.tag}</span>
                    <h3>{article.title}</h3>
                    <span className="ns-news__meta">{article.read} <ArrowRight /></span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>

    {/* 13 — STRONG CTA */}
    </>}<section className="ns-cta">
      <div className="ns-container ns-cta__inner">
        <Reveal variant="up">
          <p className="ns-eyebrow ns-eyebrow--light"><span />Right part. Right price. Now.</p>
          <h2 className="ns-cta__title">Find the right<br /><em className="ns-cta__typed">{typedWord}<span aria-hidden="true">|</span></em></h2>
        </Reveal>
        <Reveal variant="up" delay={160} className="ns-cta__actions">
          <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
          <Link to="/products/all" className="ns-btn ns-btn--outline-light ns-btn--lg">Search parts</Link>
          <a href="tel:18005550148" className="ns-cta__phone">
            <span>Or call a specialist</span>
            <strong>1 800 555 0148</strong>
          </a>
        </Reveal>
      </div>
    </section>
  </div>;
}
