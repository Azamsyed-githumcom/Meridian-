import { Link } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "./Icons.js";

export type HeroCarouselItem = {
  slug: string;
  name: string;
  supplier: string;
  category: string;
  image: string;
};

export function HeroCarousel({ items }: { items: HeroCarouselItem[] }) {
  const count = items.length;
  const [index, setIndex] = useState(0);
  const [outgoing, setOutgoing] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const indexRef = useRef(0);
  const busy = useRef(false);
  const reducedMotion = useRef(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = query.matches;
    const onChange = () => { reducedMotion.current = query.matches; };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const moveTo = useCallback(
    (target: number) => {
      if (count < 2 || busy.current) return;
      const next = ((target % count) + count) % count;
      if (next === indexRef.current) return;
      busy.current = true;
      setOutgoing(indexRef.current);
      indexRef.current = next;
      setIndex(next);
    },
    [count],
  );

  const advance = useCallback(() => moveTo(indexRef.current + 1), [moveTo]);
  const retreat = useCallback(() => moveTo(indexRef.current - 1), [moveTo]);

  useEffect(() => {
    if (outgoing === null) return;
    const timer = window.setTimeout(() => {
      setOutgoing(null);
      busy.current = false;
    }, 900);
    return () => window.clearTimeout(timer);
  }, [outgoing, index]);

  useEffect(() => {
    if (paused || count < 2) return;
    const timer = window.setInterval(() => {
      if (document.hidden || reducedMotion.current) return;
      advance();
    }, 5200);
    return () => window.clearInterval(timer);
  }, [advance, count, paused]);

  if (count === 0) return <div className="hero-carousel" aria-hidden="true" />;

  const preload = (index + 1) % count;
  const rendered = [index, preload, outgoing].filter(
    (v, pos, arr): v is number => v !== null && arr.indexOf(v) === pos,
  );
  const active = items[index];

  return (
    <div
      className="hero-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured products from the Hammer Industrial index"
      tabIndex={0}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); advance(); }
        if (e.key === "ArrowLeft") { e.preventDefault(); retreat(); }
      }}
    >
      <div className="hero-carousel-viewport">
        {rendered.map((slideIndex) => {
          const role =
            slideIndex === index ? "is-active" : slideIndex === outgoing ? "is-outgoing" : "is-preload";
          const item = items[slideIndex];
          return (
            <div
              className={`hero-carousel-layer ${role}`}
              key={`slide-${slideIndex}`}
              aria-hidden={slideIndex !== index}
            >
              <div className="hero-carousel-image">
                <img
                  src={item.image}
                  alt={slideIndex === index ? item.name : ""}
                  loading={slideIndex === index && slideIndex === 0 ? "eager" : "lazy"}
                  style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="hero-image-caption" key={`caption-${index}`}>
        <span>Field note / {String(index + 1).padStart(3, "0")}</span>
        <strong><Link to={`/products/${active.slug}`}>{active.name}</Link></strong>
        <span>{active.supplier}</span>
        <span className="hero-caption-category">{active.category}</span>
      </div>

      <div className="hero-image-number" aria-hidden="true" key={`number-${index}`}>
        {String(index + 1).padStart(2, "0")}
      </div>

      <div className="hero-carousel-controls">
        <div className="hero-carousel-pips" aria-label="Featured product indicators">
          {items.map((item, pipIndex) => (
            <button
              type="button"
              key={`pip-${item.slug}`}
              className={pipIndex === index ? "active" : ""}
              onClick={() => moveTo(pipIndex)}
              aria-label={`Show ${item.name}`}
              aria-current={pipIndex === index ? "true" : undefined}
            />
          ))}
        </div>
        <span className="hero-carousel-count" aria-live="polite">
          {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
        </span>
        <button type="button" className="hero-carousel-arrow" onClick={retreat} aria-label="Previous">
          <ArrowLeft className="icon-16" />
        </button>
        <button type="button" className="hero-carousel-arrow" onClick={advance} aria-label="Next">
          <ArrowRight className="icon-16" />
        </button>
      </div>
    </div>
  );
}
