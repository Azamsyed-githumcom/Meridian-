import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "../Icons.js";

type Crumb = { label: string; to?: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav className="pg-crumbs" aria-label="Breadcrumb">
      <Link to="/">Home</Link>
      {items.map((item) => (
        <span key={item.label}>
          <span aria-hidden="true">/</span>
          {item.to ? <Link to={item.to}>{item.label}</Link> : <em aria-current="page">{item.label}</em>}
        </span>
      ))}
    </nav>
  );
}

type HeroBadge = { kicker?: string; title: string; text?: string };
type HeroStat = { value: string; label: string };

export function SiteHero({
  eyebrow,
  title,
  intro,
  crumbs,
  image,
  imageAlt,
  imageWidth = 1200,
  imageHeight = 900,
  imageSrcSet,
  imageAvifSrcSet,
  imageSizes,
  badge,
  aside,
  asideLabel,
  stats,
  className = "",
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  intro: string;
  crumbs?: Crumb[];
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageSrcSet?: string;
  imageAvifSrcSet?: string;
  imageSizes?: string;
  badge?: HeroBadge;
  aside?: ReactNode;
  asideLabel?: string;
  stats?: HeroStat[];
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section
      className={[
        "pg-shero",
        aside ? "pg-shero--aside" : "",
        stats?.length ? "pg-shero--has-footer" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="ns-container">
        <div className="pg-shero__inner">
          <div className="pg-shero__copy">
            {crumbs && <Breadcrumbs items={crumbs} />}
            <p className="ns-eyebrow"><span />{eyebrow}</p>
            <h1 className="pg-shero__title">{title}</h1>
            <p className="pg-shero__intro">{intro}</p>
            {children && <div className="pg-shero__actions">{children}</div>}
          </div>

          {aside ? (
            <aside className="pg-shero__aside" aria-label={asideLabel}>
              {aside}
            </aside>
          ) : image ? (
            <div className="pg-shero__media">
              <div className="pg-shero__frame">
                <picture style={{ display: "contents" }}>
                  {imageAvifSrcSet && (
                    <source type="image/avif" srcSet={imageAvifSrcSet} sizes={imageSizes} />
                  )}
                  {imageSrcSet && (
                    <source type="image/webp" srcSet={imageSrcSet} sizes={imageSizes} />
                  )}
                  <img
                    src={image}
                    alt={imageAlt ?? ""}
                    width={imageWidth}
                    height={imageHeight}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                  />
                </picture>
              </div>
              {badge && (
                <div className="pg-shero__badge">
                  {badge.kicker && (
                    <span className="pg-shero__badge-kicker">{badge.kicker}</span>
                  )}
                  <strong>{badge.title}</strong>
                  {badge.text && (
                    <span className="pg-shero__badge-text">{badge.text}</span>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {stats && stats.length > 0 && (
          <div className="pg-shero__stats">
            {stats.map((stat) => (
              <div className="pg-shero__stat" key={stat.label}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function PageHero({
  eyebrow,
  title,
  intro,
  image,
  imageAlt,
  crumbs,
  banner = false,
  centered = false,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  intro: string;
  image?: string;
  imageAlt?: string;
  crumbs?: Crumb[];
  banner?: boolean;
  centered?: boolean;
  children?: ReactNode;
}) {
  if (banner && image) {
    return (
      <section className="pg-banner">
        <img className="pg-banner__bg" src={image} alt={imageAlt ?? ""} loading="eager" />
        <span className="pg-banner__scrim" aria-hidden="true" />
        <div className="ns-container pg-banner__inner">
          {crumbs && <Breadcrumbs items={crumbs} />}
          <p className="ns-eyebrow ns-eyebrow--light"><span />{eyebrow}</p>
          <h1 className="pg-banner__title">{title}</h1>
          <p className="pg-banner__intro">{intro}</p>
          {children && <div className="pg-hero__actions">{children}</div>}
        </div>
      </section>
    );
  }

  return (
    <section className={["pg-hero", image ? "" : "pg-hero--plain", centered ? "pg-hero--center" : ""].filter(Boolean).join(" ")}>
      <div className="ns-container pg-hero__inner">
        <div className="pg-hero__copy">
          {crumbs && <Breadcrumbs items={crumbs} />}
          <p className="ns-eyebrow"><span />{eyebrow}</p>
          <h1 className="pg-hero__title">{title}</h1>
          <p className="pg-hero__intro">{intro}</p>
          {children && <div className="pg-hero__actions">{children}</div>}
        </div>
        {image && (
          <div className="pg-hero__media">
            <img src={image} alt={imageAlt ?? ""} loading="eager" />
          </div>
        )}
      </div>
    </section>
  );
}

export function SectionHead({
  eyebrow,
  title,
  intro,
  link,
}: {
  eyebrow: string;
  title: ReactNode;
  intro?: string;
  link?: { to: string; label: string };
}) {
  return (
    <div className="pg-sec-head">
      <div>
        <p className="ns-eyebrow"><span />{eyebrow}</p>
        <h2 className="ns-h2">{title}</h2>
      </div>
      {(intro || link) && (
        <div className="pg-sec-head__aside">
          {intro && <p className="ns-lead">{intro}</p>}
          {link && (
            <Link to={link.to} className="ns-link">
              {link.label} <ArrowRight />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

export function CtaBand({
  eyebrow = "Ready when you are",
  title,
  intro,
  primary,
  secondary,
}: {
  eyebrow?: string;
  title: ReactNode;
  intro: string;
  primary?: { to: string; label: string };
  secondary?: { to: string; label: string };
}) {
  return (
    <section className="pg-cta">
      <div className="ns-container pg-cta__inner">
        <div>
          <p className="ns-eyebrow ns-eyebrow--light"><span />{eyebrow}</p>
          <h2 className="ns-h2 pg-cta__title">{title}</h2>
          <p className="ns-lead pg-cta__intro">{intro}</p>
        </div>
        <div className="pg-cta__actions">
          {primary && (
            <Link to={primary.to} className="ns-btn ns-btn--primary ns-btn--lg">
              {primary.label} <ArrowRight />
            </Link>
          )}
          {secondary && (
            <Link to={secondary.to} className="ns-btn ns-btn--outline-light ns-btn--lg">
              {secondary.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
