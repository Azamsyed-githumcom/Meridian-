import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Reveal, StatCounter } from "../../components/Reveal.js";
import { products } from "../../utils/mockData.js";
import {
  ArrowRight,
  ArrowUpRight,
  BoxesIcon,
  CheckIcon,
  CogIcon,
  CompassIcon,
  DumpTruckIcon,
  EngineIcon,
  ExcavatorIcon,
  FactoryIcon,
  GroundEngagingIcon,
  HeadsetIcon,
  HelmetIcon,
  HydraulicIcon,
  MountainIcon,
  PickaxeIcon,
  PlayIcon,
  QuoteIcon,
  SearchIcon,
  ShipIcon,
  ShieldCheck,
  StarIcon,
  TagIcon,
  TractorIcon,
  TruckIcon,
  UndercarriageIcon,
  WrenchIcon,
} from "../../components/Icons.js";

const u = (id: string, w = 1400) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const IMG = {
  hydraulics: u("photo-1565008576549-57569a49371d"),
  undercarriage: u("photo-1504307651254-35680f356dfd"),
  groundEngaging: u("photo-1504917595217-d4dc5ebe6122"),
  engine: u("photo-1581092160607-ee22731b68b4"),
  drivetrain: u("photo-1519003722824-194d4455a60c"),
  service: u("photo-1586864387967-d02ef85d93e8"),
  pump: u("photo-1581092795360-fd1ca04f0952"),
  roller: u("photo-1575936123452-b67c3203c357"),
  cuttingEdge: u("photo-1531058020387-3be344556be6"),
  injector: u("photo-1496247749665-49cf5b1022e9"),
};

const heroCategories = [
  { label: "Ground Engaging Tools", href: "/products/category/ground-engaging", Icon: GroundEngagingIcon },
  { label: "Hydraulic Components", href: "/products/category/hydraulics", Icon: HydraulicIcon },
  { label: "Undercarriage Parts", href: "/products/category/undercarriage", Icon: UndercarriageIcon },
  { label: "Engine Parts", href: "/products/category/engine", Icon: EngineIcon },
  { label: "Dump Truck Parts", href: "/products/all?q=Dump%20Truck", Icon: DumpTruckIcon },
];

const productCategories = [
  {
    label: "Ground Engaging Tools",
    href: "/products/category/ground-engaging",
    desc: "Bucket teeth, adapters, cutting edges and wear parts that stay productive in the ground.",
    img: IMG.groundEngaging,
    tags: ["Bucket teeth", "Adapters", "Cutting edges"],
    Icon: GroundEngagingIcon,
  },
  {
    label: "Hydraulic Components",
    href: "/products/category/hydraulics",
    desc: "Pumps, motors, valves and cylinders built for demanding duty cycles.",
    img: IMG.hydraulics,
    tags: ["Pumps", "Motors", "Valves"],
    Icon: HydraulicIcon,
  },
  {
    label: "Undercarriage Parts",
    href: "/products/category/undercarriage",
    desc: "Track chains, rollers, idlers and sprockets engineered to carry the load.",
    img: IMG.undercarriage,
    tags: ["Track chains", "Rollers", "Idlers"],
    Icon: UndercarriageIcon,
  },
  {
    label: "Engine Parts",
    href: "/products/category/engine",
    desc: "Overhaul kits, fuel systems and turbochargers for off-highway fleets.",
    img: IMG.engine,
    tags: ["Overhaul kits", "Fuel systems", "Turbochargers"],
    Icon: EngineIcon,
  },
  {
    label: "Dump Truck Parts",
    href: "/products/all?q=Dump%20Truck",
    desc: "Drivetrain, final drive and suspension components for haul fleets.",
    img: IMG.drivetrain,
    tags: ["Final drives", "Drivetrain", "Suspension"],
    Icon: DumpTruckIcon,
  },
  {
    label: "Attachments & Wear Parts",
    href: "/products/category/ground-engaging",
    desc: "Buckets, rippers, couplers and consumables for every application.",
    img: IMG.cuttingEdge,
    tags: ["Buckets", "Rippers", "Couplers"],
    Icon: CogIcon,
  },
];

// Editable: replace these with verified company figures before publishing.
const companyStats = [
  { value: 23, suffix: "+", label: "Years of experience" },
  { value: 100, suffix: "+", label: "Product categories" },
  { value: 1000, suffix: "+", label: "Parts available" },
  { value: 50, suffix: "+", label: "Global markets" },
];

const reasons = [
  { title: "Quality assurance", desc: "Every part is checked against OEM fitment and durability standards before it ships.", Icon: ShieldCheck },
  { title: "Competitive pricing", desc: "Direct sourcing and volume relationships keep pricing sharp without cutting corners.", Icon: TagIcon },
  { title: "Reliable sourcing", desc: "A vetted supplier network helps us track down hard-to-find components fast.", Icon: CompassIcon },
  { title: "Global supply", desc: "Warehouses and partners keep inventory moving across markets and time zones.", Icon: BoxesIcon },
  { title: "Technical expertise", desc: "Specialists who understand machines, part numbers and real-world applications.", Icon: WrenchIcon },
  { title: "Customer support", desc: "Real people, fast answers and follow-through on every quote and order.", Icon: HeadsetIcon },
];

const industries = [
  { title: "Mining", desc: "Wear parts and components for high-tonnage mining fleets.", img: IMG.undercarriage, Icon: PickaxeIcon },
  { title: "Construction", desc: "Dependable parts for excavators, loaders and site equipment.", img: IMG.groundEngaging, Icon: HelmetIcon },
  { title: "Agriculture", desc: "Engine and drivetrain support for harvest and field machinery.", img: IMG.engine, Icon: TractorIcon },
  { title: "Earthmoving", desc: "Undercarriage and GET solutions for abrasive ground conditions.", img: IMG.roller, Icon: ExcavatorIcon },
  { title: "Quarrying", desc: "Aggregate handling parts built for continuous production.", img: IMG.cuttingEdge, Icon: MountainIcon },
  { title: "Heavy Equipment", desc: "Hydraulic and powertrain components for mixed fleets.", img: IMG.hydraulics, Icon: TruckIcon },
];

const brands = ["CAT", "Komatsu", "Volvo CE", "Liebherr", "Hitachi", "Doosan", "Epiroc", "Kawasaki", "Rexroth", "Cummins", "Perkins", "Isuzu"];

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

const gallery = [
  { img: IMG.undercarriage, caption: "Crawler excavator undercarriage", span: "tall" },
  { img: IMG.hydraulics, caption: "Hydraulic main pump assembly", span: "" },
  { img: IMG.groundEngaging, caption: "Bucket teeth & adapters", span: "" },
  { img: IMG.engine, caption: "Engine overhaul components", span: "wide" },
  { img: IMG.service, caption: "Field service tooling", span: "" },
  { img: IMG.pump, caption: "Variable piston pump", span: "" },
  { img: IMG.cuttingEdge, caption: "Bolt-on cutting edges", span: "wide" },
];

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

const productImage = (images: string) => {
  try {
    const arr = JSON.parse(images) as string[];
    return arr[0] ?? "";
  } catch {
    return "";
  }
};

const availabilityLabel: Record<string, string> = {
  IN_STOCK: "In stock",
  LIMITED: "Limited",
  ON_REQUEST: "On request",
};

export function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const featured = products.filter((product) => product.featured).slice(0, 4);

  const search = (event: FormEvent) => {
    event.preventDefault();
    navigate(`/products/all${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`);
  };

  return <div className="ns-home">
    {/* HERO — do not modify */}
    <section className="ns-hero">
      <div className="ns-hero__media" aria-hidden="true">
        <picture>
          <source media="(max-width: 640px)" srcSet="/images/bg%20for%20mobile%20view.png" />
          <img src="/images/northstar-hero-bg.png" alt="" />
        </picture>
      </div>

      <div className="ns-hero__inner">
        <div className="ns-hero__content">
          <p className="ns-hero__eyebrow">Global Industrial Parts Marketplace</p>
          <h1 className="ns-hero__title">The Marketplace of <span className="ns-accent">Parts.</span></h1>
          <p className="ns-hero__subtitle">Find. Source. Keep Moving.</p>
          <p className="ns-hero__desc">Quality replacement parts for construction, mining, forestry and industrial equipment — sourced fast and fitment-checked.</p>
          <form onSubmit={search} className="ns-searchbar">
            <SearchIcon className="ns-searchbar__icon" />
            <label htmlFor="ns-hero-search" className="sr-only">Search by part number, brand or machine model</label>
            <input
              id="ns-hero-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by part number, brand or machine model..."
            />
            <button type="submit">Search <ArrowRight className="ns-searchbar__arrow" /></button>
          </form>
        </div>

        <div className="ns-hero__aside">
          <p>Built for<br />Heavy Industry</p>
        </div>
      </div>

      <nav className="ns-cats" aria-label="Parts categories">
        <div className="ns-cats__inner">
          {heroCategories.map(({ label, href, Icon }) => (
            <Link key={label} to={href} className="ns-cat">
              <span className="ns-cat__icon"><Icon /></span>
              <span className="ns-cat__label">{label}</span>
            </Link>
          ))}
          <Link to="/products" className="ns-cat ns-cat--browse">
            <span className="ns-cat__label">Browse All Categories</span>
            <ArrowRight />
          </Link>
        </div>
      </nav>
    </section>

    {/* 01 — PRODUCT CATEGORIES */}
    <section className="ns-section ns-cat-sec" id="categories">
      <div className="ns-container">
        <div className="ns-sec-head ns-sec-head--split">
          <Reveal variant="up">
            <p className="ns-eyebrow"><span />Parts by category</p>
            <h2 className="ns-h2">Built for the<br /><em>whole machine.</em></h2>
          </Reveal>
          <Reveal variant="up" delay={140} className="ns-sec-head__aside">
            <p className="ns-lead">From the cutting edge to the final drive, we supply the replacement parts that keep heavy equipment working.</p>
            <Link to="/products" className="ns-link">Browse all categories <ArrowRight /></Link>
          </Reveal>
        </div>

        <div className="ns-cat-grid">
          {productCategories.map((category, index) => (
            <Reveal
              key={category.label}
              variant="clip"
              delay={index * 90}
              className={`ns-cat-card ${index === 0 ? "ns-cat-card--feature" : ""}`}
            >
              <Link to={category.href} className="ns-cat-card__link">
                <img src={category.img} alt={category.label} loading="lazy" />
                <span className="ns-cat-card__shade" />
                <span className="ns-cat-card__index">0{index + 1}</span>
                <span className="ns-cat-card__body">
                  <span className="ns-cat-card__icon"><category.Icon /></span>
                  <span className="ns-cat-card__title">{category.label}</span>
                  <span className="ns-cat-card__desc">{category.desc}</span>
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

    {/* 02 — COMPANY STATISTICS */}
    <section className="ns-stats" aria-label="Company statistics">
      <div className="ns-container ns-stats__inner">
        {companyStats.map((stat, index) => (
          <Reveal key={stat.label} variant="up" delay={index * 120} className="ns-stat">
            <StatCounter value={stat.value} suffix={stat.suffix} />
            <span className="ns-stat__label">{stat.label}</span>
          </Reveal>
        ))}
      </div>
    </section>

    {/* 03 — FEATURED PRODUCTS */}
    <section className="ns-section ns-featured" id="featured">
      <div className="ns-container">
        <div className="ns-sec-head ns-sec-head--split">
          <Reveal variant="up">
            <p className="ns-eyebrow"><span />Featured parts</p>
            <h2 className="ns-h2">In stock and<br /><em>ready to ship.</em></h2>
          </Reveal>
          <Reveal variant="up" delay={140} className="ns-sec-head__aside">
            <p className="ns-lead">A snapshot of popular replacement parts. Send a part number and our specialists will confirm fitment and availability.</p>
            <Link to="/products" className="ns-link">View all parts <ArrowRight /></Link>
          </Reveal>
        </div>

        <div className="ns-prod-grid">
          {featured.map((product, index) => (
            <Reveal key={product.id} variant="up" delay={index * 90} className="ns-prod">
              <Link to={`/products/${product.slug}`} className="ns-prod__media">
                <img src={productImage(product.images)} alt={product.name} loading="lazy" />
                <span className="ns-prod__badge">{availabilityLabel[product.availability ?? "ON_REQUEST"]}</span>
              </Link>
              <div className="ns-prod__body">
                <p className="ns-prod__cat">{product.category.name}</p>
                <h3 className="ns-prod__name"><Link to={`/products/${product.slug}`}>{product.name}</Link></h3>
                <dl className="ns-prod__specs">
                  <div><dt>Part no.</dt><dd>{product.partNumber}</dd></div>
                  <div><dt>Equipment</dt><dd>{product.equipmentBrand} {product.equipmentModel}</dd></div>
                </dl>
                <div className="ns-prod__actions">
                  <Link to={`/products/${product.slug}`} className="ns-btn ns-btn--ghost">View part</Link>
                  <Link to={`/quote?part=${encodeURIComponent(product.partNumber ?? "")}`} className="ns-btn ns-btn--primary">Inquire <ArrowRight /></Link>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>

    {/* 04 — ABOUT */}
    <section className="ns-section ns-about" id="about">
      <div className="ns-container ns-about__grid">
        <div className="ns-about__media">
          <Reveal variant="left" className="ns-about__img ns-about__img--main">
            <img src={IMG.undercarriage} alt="Heavy equipment on site" loading="lazy" />
          </Reveal>
          <Reveal variant="zoom" delay={220} className="ns-about__img ns-about__img--sub">
            <img src={IMG.hydraulics} alt="Hydraulic component detail" loading="lazy" />
          </Reveal>
          <Reveal variant="up" delay={360} className="ns-about__badge">
            <QuoteIcon />
            <span>Fitment checked.<br />Field proven.</span>
          </Reveal>
        </div>

        <div className="ns-about__copy">
          <Reveal variant="right">
            <p className="ns-eyebrow"><span />About Northstar</p>
            <h2 className="ns-h2">A parts partner,<br /><em>not just a supplier.</em></h2>
            <p className="ns-lead">Northstar Industrial Parts &amp; Supply helps construction, mining, forestry and industrial crews reduce downtime with dependable replacement parts and practical technical support.</p>
            <p className="ns-body-copy">We combine a deep catalogue with real-world application knowledge. Whether it is a single wear part or a planned overhaul, our team helps you specify the right component, confirm fitment and get it moving.</p>
            <ul className="ns-about__list">
              <li><CheckIcon /> OEM and aftermarket options</li>
              <li><CheckIcon /> Canada-wide shipping and export support</li>
              <li><CheckIcon /> Application guidance from specialists</li>
            </ul>
            <div className="ns-about__rating">
              <span className="ns-about__stars">{[0, 1, 2, 3, 4].map((star) => <StarIcon key={star} />)}</span>
              <span>Trusted by fleets and contractors</span>
            </div>
            <Link to="/about" className="ns-btn ns-btn--dark">More about us <ArrowRight /></Link>
          </Reveal>
        </div>
      </div>
    </section>

    {/* 05 — WHY CHOOSE US */}
    <section className="ns-why" id="why">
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
    <section className="ns-section ns-industries" id="industries">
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

        <div className="ns-ind-grid">
          {industries.map((industry, index) => (
            <Reveal
              key={industry.title}
              variant={index % 2 === 0 ? "left" : "right"}
              delay={index * 80}
              className="ns-ind"
            >
              <img src={industry.img} alt={industry.title} loading="lazy" />
              <span className="ns-ind__shade" />
              <span className="ns-ind__body">
                <span className="ns-ind__icon"><industry.Icon /></span>
                <h3>{industry.title}</h3>
                <p>{industry.desc}</p>
              </span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>

    {/* 07 — BRANDS */}
    <section className="ns-brands" id="brands">
      <div className="ns-container">
        <Reveal variant="up" className="ns-brands__head">
          <p className="ns-eyebrow ns-eyebrow--center"><span />Brands we supply</p>
          <h2 className="ns-h2">Parts for the names<br /><em>you rely on.</em></h2>
        </Reveal>
      </div>
      <div className="ns-marquee" aria-hidden="true">
        <div className="ns-marquee__track">
          {[...brands, ...brands].map((brand, index) => (
            <span key={`${brand}-${index}`} className="ns-marquee__item">{brand}</span>
          ))}
        </div>
      </div>
      <div className="ns-container">
        <p className="ns-brands__note">Brand names are shown for identification only. Their use does not imply affiliation, partnership or endorsement.</p>
      </div>
    </section>

    {/* 08 — SERVICES */}
    <section className="ns-section ns-services" id="services">
      <div className="ns-container ns-services__grid">
        <div className="ns-services__aside">
          <Reveal variant="left">
            <p className="ns-eyebrow"><span />Our services</p>
            <h2 className="ns-h2">From one part<br />to <em>full programs.</em></h2>
            <p className="ns-lead">Whether you need a single replacement or a managed supply program, we build the solution around your equipment and schedule.</p>
            <div className="ns-services__media">
              <img src={IMG.service} alt="Field service and maintenance" loading="lazy" />
            </div>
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
        <Reveal variant="mask" className="ns-expertise__media">
          <img src={IMG.pump} alt="Hydraulic pump component" loading="lazy" />
          <span className="ns-expertise__scan" />
          <span className="ns-expertise__tag"><WrenchIcon /> Fitment verified</span>
          <span className="ns-expertise__corner">Technical support</span>
        </Reveal>

        <div className="ns-expertise__copy">
          <Reveal variant="blur">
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

        <Reveal variant="zoom" className="ns-globe">
          <svg viewBox="0 0 420 420" fill="none" aria-hidden="true">
            <circle cx="210" cy="210" r="168" className="ns-globe__ring" />
            <ellipse cx="210" cy="210" rx="168" ry="66" className="ns-globe__line" />
            <ellipse cx="210" cy="210" rx="168" ry="120" className="ns-globe__line" />
            <ellipse cx="210" cy="210" rx="66" ry="168" className="ns-globe__line" />
            <ellipse cx="210" cy="210" rx="120" ry="168" className="ns-globe__line" />
            <path d="M60 160c60 40 120 40 300-10M60 260c90-30 180-30 300 20" className="ns-globe__route" />
            <g className="ns-globe__orbit">
              <circle cx="210" cy="210" r="150" className="ns-globe__dash" />
              <circle cx="360" cy="210" r="5" className="ns-globe__sat" />
            </g>
            <g className="ns-globe__nodes">
              <circle cx="140" cy="170" r="5" className="ns-globe__node" />
              <circle cx="250" cy="130" r="4" className="ns-globe__node" />
              <circle cx="300" cy="220" r="6" className="ns-globe__node" />
              <circle cx="180" cy="280" r="4" className="ns-globe__node" />
              <circle cx="120" cy="250" r="5" className="ns-globe__node" />
              <circle cx="270" cy="300" r="4" className="ns-globe__node" />
            </g>
          </svg>
        </Reveal>
      </div>
    </section>

    {/* 11 — PRODUCT GALLERY */}
    <section className="ns-section ns-gallery" id="gallery">
      <div className="ns-container">
        <div className="ns-sec-head ns-sec-head--split">
          <Reveal variant="up">
            <p className="ns-eyebrow"><span />Product gallery</p>
            <h2 className="ns-h2">Up close to<br /><em>the hardware.</em></h2>
          </Reveal>
          <Reveal variant="up" delay={140} className="ns-sec-head__aside">
            <p className="ns-lead">Machinery, components and replacement parts from the field and the floor.</p>
            <Link to="/products" className="ns-link">Visit the gallery <ArrowRight /></Link>
          </Reveal>
        </div>

        <div className="ns-gallery__grid">
          {gallery.map((item, index) => (
            <Reveal
              key={item.caption}
              variant={index % 3 === 0 ? "clip" : "zoom"}
              delay={index * 70}
              className={`ns-gallery__item ${item.span ? `ns-gallery__item--${item.span}` : ""}`}
            >
              <img src={item.img} alt={item.caption} loading="lazy" />
              <span className="ns-gallery__cap">{item.caption}</span>
              {index === 0 && <span className="ns-gallery__play"><PlayIcon /></span>}
            </Reveal>
          ))}
        </div>
      </div>
    </section>

    {/* 12 — NEWS & INSIGHTS */}
    <section className="ns-section ns-news" id="news">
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
          <Reveal variant="clip" className="ns-news__feature">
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
    <section className="ns-cta">
      <div className="ns-cta__bg" aria-hidden="true">
        <img src="/images/northstar-hero-bg.png" alt="" />
      </div>
      <div className="ns-container ns-cta__inner">
        <Reveal variant="up">
          <p className="ns-eyebrow ns-eyebrow--light"><span />Right part. Right price. Now.</p>
          <h2 className="ns-cta__title">Find the right part.<br /><em>Keep the fleet moving.</em></h2>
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
