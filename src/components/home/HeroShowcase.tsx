import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useCatalogueCategories } from "../../hooks/catalogueCategories.js";
import { ArrowLeft, ArrowRight, PauseIcon, PlayIcon } from "../Icons.js";

type SlideLayout = "collage" | "feature" | "duo";

type Slide = {
  id: string;
  layout: SlideLayout;
  eyebrow: string;
  titleLead: string;
  titleAccent: string;
  titleTail?: string;
  desc: string;
  primaryLabel: string;
  primaryTo: string;
  secondaryLabel: string;
  secondaryTo: string;
  images: string[];
  alts: string[];
  tag: string;
};

const AUTOPLAY_MS = 5000;

const slides: Slide[] = [
  {
    id: "network",
    layout: "collage",
    eyebrow: "Hammer Industrial · Global parts network",
    titleLead: "The marketplace of ",
    titleAccent: "Parts.",
    desc: "Quality replacement parts for construction, mining, forestry and industrial equipment — sourced fast and fitment-checked before every dispatch.",
    primaryLabel: "Browse the catalogue",
    primaryTo: "/products",
    secondaryLabel: "Talk to a specialist",
    secondaryTo: "/contact",
    images: ["/images/hero-desktop.avif", "/images/hydraulics.webp", "/images/undercarriage.webp", "/images/engine.webp"],
    alts: [
      "Heavy equipment working on a large industrial site",
      "Hydraulic pump and valve components",
      "Undercarriage track chain and rollers",
      "Rebuilt diesel engine assembly",
    ],
    tag: "24–48h sourcing",
  },
  {
    id: "hydraulic-components",
    layout: "feature",
    eyebrow: "Category spotlight · Hydraulic components",
    titleLead: "Pressure where it ",
    titleAccent: "matters.",
    desc: "Browse hydraulic parts from the supplied industrial catalogue and request fitment and pricing confirmation.",
    primaryLabel: "Shop hydraulic components",
    primaryTo: "/products/category/hydraulic-components",
    secondaryLabel: "Request a quote",
    secondaryTo: "/quote",
    images: ["/images/hydraulics.webp"],
    alts: ["Hydraulic pump and control valve assembly"],
    tag: "Quote-ready parts",
  },
  {
    id: "undercarriage",
    layout: "feature",
    eyebrow: "Category spotlight · Undercarriage & track",
    titleLead: "Built to carry ",
    titleAccent: "the load.",
    desc: "Browse undercarriage and track parts listed in the catalogue, with fitment confirmed by our team.",
    primaryLabel: "Shop undercarriage parts",
    primaryTo: "/products/category/undercarriage-track-components",
    secondaryLabel: "Request a quote",
    secondaryTo: "/quote",
    images: ["/images/undercarriage.webp"],
    alts: ["Track chain, rollers and idlers on heavy equipment"],
    tag: "Parts catalogue",
  },
  {
    id: "engine-components",
    layout: "duo",
    eyebrow: "Category spotlight · Engine components",
    titleLead: "Power, ",
    titleAccent: "delivered.",
    desc: "Explore engine parts from the supplied catalogue and ask our specialists to confirm application and pricing.",
    primaryLabel: "Shop engine parts",
    primaryTo: "/products/category/engine-components",
    secondaryLabel: "Request a quote",
    secondaryTo: "/quote",
    images: ["/images/engine.webp", "/images/drivetrain.webp"],
    alts: ["Diesel engine components", "Industrial drivetrain assembly"],
    tag: "Source details preserved",
  },
  {
    id: "powertrain",
    layout: "duo",
    eyebrow: "Engine & drivetrain",
    titleLead: "Power, ",
    titleAccent: "delivered.",
    desc: "Overhaul kits, turbochargers, final drives and travel motors that keep heavy fleets productive shift after shift.",
    primaryLabel: "Shop engine parts",
    primaryTo: "/products/category/engine-components",
    secondaryLabel: "Explore drivetrain",
    secondaryTo: "/products/category/transmission-drivetrain",
    images: ["/images/drivetrain.webp", "/images/engine.webp"],
    alts: ["Final drive and drivetrain assembly", "Remanufactured diesel engine"],
    tag: "Powertrain",
  },
];

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(query.matches);
    query.addEventListener?.("change", onChange);
    return () => query.removeEventListener?.("change", onChange);
  }, []);

  return reduced;
}

function SlideArt({ slide, eager }: { slide: Slide; eager: boolean }) {
  const img = (index: number, className: string, priority = false) => (
    <img
      src={slide.images[index]}
      alt={slide.alts[index] ?? ""}
      className={className}
      loading={eager || priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
    />
  );

  if (slide.layout === "collage") {
    return (
      <div className="ns-hs__collage">
        <figure className="ns-hs__collage-main">{img(0, "", true)}</figure>
        <figure className="ns-hs__collage-tile ns-hs__collage-tile--a">{img(1, "")}</figure>
        <figure className="ns-hs__collage-tile ns-hs__collage-tile--b">{img(2, "")}</figure>
        <figure className="ns-hs__collage-tile ns-hs__collage-tile--c">{img(3, "")}</figure>
        <span className="ns-hs__tag">{slide.tag}</span>
      </div>
    );
  }

  if (slide.layout === "duo") {
    return (
      <div className="ns-hs__duo">
        <figure className="ns-hs__duo-main">{img(0, "")}</figure>
        <figure className="ns-hs__duo-inset">{img(1, "")}</figure>
        <span className="ns-hs__tag">{slide.tag}</span>
      </div>
    );
  }

  return (
    <figure className="ns-hs__feature">
      {img(0, "")}
      <figcaption className="ns-hs__tag">{slide.tag}</figcaption>
    </figure>
  );
}

function CategoryStrip() {
  const stripCategories = useCatalogueCategories().slice(0, 5);
  return (
    <nav className="ns-catbar" aria-label="Parts categories">
      <div className="ns-catbar__viewport">
        <div className="ns-catbar__track">
          {[0, 1].map((copy) => (
            <div className="ns-catbar__group" key={copy} aria-hidden={copy === 1 ? true : undefined}>
              {stripCategories.map((category) => (
                <Link
                  key={category.slug}
                  to={`/products/category/${category.slug}`}
                  className="ns-catbar__item"
                  tabIndex={copy === 1 ? -1 : undefined}
                >
                  <span className="ns-catbar__icon"><category.icon /></span>
                  <span className="ns-catbar__label">{category.name}</span>
                </Link>
              ))}
              <Link
                to="/products"
                className="ns-catbar__item ns-catbar__item--browse"
                tabIndex={copy === 1 ? -1 : undefined}
              >
                <span className="ns-catbar__label">Browse All Categories</span>
                <ArrowRight />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}

export function HeroShowcase() {
  const [active, setActive] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [playing, setPlaying] = useState(true);
  const [hidden, setHidden] = useState(false);
  const reduced = useReducedMotion();
  const lastActive = useRef(0);

  useEffect(() => {
    if (lastActive.current !== active) {
      setPrevious(lastActive.current);
      lastActive.current = active;
    }
  }, [active]);

  const go = useCallback((next: number) => {
    setActive((current) => (next === current ? current : next));
  }, []);

  const step = useCallback(
    (direction: number) => go((active + direction + slides.length) % slides.length),
    [active, go],
  );

  useEffect(() => {
    if (!playing || hidden || reduced) return;
    const id = window.setTimeout(() => go((active + 1) % slides.length), AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [active, playing, hidden, reduced, go]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Warm only the next slide, after the initial render. This keeps LCP focused
  // on the first slide instead of competing with the rest of the carousel.
  useEffect(() => {
    const next = slides[(active + 1) % slides.length];
    const warm = () => next.images.forEach((src) => { const image = new Image(); image.src = src; });
    const requestIdle = (window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number }).requestIdleCallback;
    const cancelIdle = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
    const idle = requestIdle?.(warm, { timeout: 2500 });
    if (idle === undefined) {
      const timeout = window.setTimeout(warm, 1200);
      return () => window.clearTimeout(timeout);
    }
    return () => cancelIdle?.(idle);
  }, [active]);

  const slide = slides[active];
  const pad = (value: number) => String(value).padStart(2, "0");
  const running = playing && !hidden && !reduced;

  return (
    <>
      <section
        className="ns-hs"
        aria-roledescription="carousel"
        aria-label="Hammer Industrial highlights"
      >
        <div className="ns-container">
          <div className="ns-hs__grid">
            <div className="ns-hs__copy">
              <div className="ns-hs__copy-in" key={slide.id}>
                <p className="ns-hs__eyebrow"><span aria-hidden="true" />{slide.eyebrow}</p>
                <h1 className="ns-hs__title">
                  {slide.titleLead}
                  <em className="ns-accent">{slide.titleAccent}</em>
                  {slide.titleTail}
                </h1>
                <p className="ns-hs__desc">{slide.desc}</p>
                <div className="ns-hs__actions">
                  <Link className="ns-btn ns-btn--primary ns-btn--lg" to={slide.primaryTo}>
                    {slide.primaryLabel} <ArrowRight />
                  </Link>
                  <Link className="ns-btn ns-btn--ghost ns-btn--lg" to={slide.secondaryTo}>
                    {slide.secondaryLabel}
                  </Link>
                </div>
              </div>

              <div className="ns-hs__proof">
                <span><ShieldGlyph /> Fitment-checked</span>
                <span><GlobeGlyph /> Global sourcing</span>
                <span><BoltGlyph /> Fast dispatch</span>
              </div>
            </div>

            <div className="ns-hs__stage">
              {slides.map((item, index) => (
                <div
                  key={item.id}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${index + 1} of ${slides.length}`}
                  className={`ns-hs__slide${index === active ? " is-active" : ""}${
                    index === previous ? " is-outgoing" : ""
                  }`}
                  aria-hidden={index !== active}
                >
                  {(index === active || index === previous) && <SlideArt slide={item} eager={index === active} />}
                </div>
              ))}

              <div className="ns-hs__arrows">
                <button type="button" aria-label="Previous slide" onClick={() => step(-1)}>
                  <ArrowLeft />
                </button>
                <button type="button" aria-label="Next slide" onClick={() => step(1)}>
                  <ArrowRight />
                </button>
              </div>
            </div>
          </div>

          <div className="ns-hs__scale">
            <div className="ns-hs__dots">
              {slides.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={index === active ? "true" : undefined}
                  aria-label={`Slide ${index + 1}: ${item.eyebrow}`}
                  className={`ns-hs__dot${index === active ? " is-active" : ""}`}
                  onClick={() => go(index)}
                />
              ))}
            </div>
            <div className="ns-hs__scale-end">
              <button
                type="button"
                className={`ns-hs__toggle${playing ? "" : " is-paused"}`}
                aria-label={playing ? "Pause slideshow" : "Play slideshow"}
                aria-pressed={!playing}
                onClick={() => setPlaying((value) => !value)}
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
                <span>{playing ? "Pause" : "Play"}</span>
              </button>
              <p className="ns-hs__count">
                <b>{pad(active + 1)}</b>
                <span>/ {pad(slides.length)}</span>
              </p>
            </div>
          </div>

          <div className="ns-hs__progress" aria-hidden="true">
            <span
              key={slide.id}
              className="ns-hs__progress-fill"
              style={{ animationPlayState: running ? "running" : "paused" }}
            />
          </div>
        </div>
      </section>

      <CategoryStrip />
    </>
  );
}

function ShieldGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 3 20 6v5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="m8.6 12 2.3 2.3 4.5-4.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GlobeGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.6 12h16.8M12 3.6c2.4 2.3 3.7 5.2 3.7 8.4S14.4 18.1 12 20.4C9.6 18.1 8.3 15.2 8.3 12S9.6 5.9 12 3.6Z" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function BoltGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M13.2 3 5.5 13.2h5.1L9.9 21l7.8-10.4h-5.2L13.2 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
