import type { ReactNode } from "react";

export function BuyerPill({ status, label }: { status: string; label: string }) {
  return <span className={`bd-pill bd-pill--${status.toLowerCase()}`}>{label}</span>;
}

export function BuyerEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="bd-empty">
      <span className="bd-empty__icon">{icon}</span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="bd-empty__action">{action}</div>}
    </div>
  );
}

export function BuyerLoading({ rows = 3 }: { rows?: number }) {
  return (
    <div className="bd-loading" aria-label="Loading" role="status">
      <div className="bd-loading__hero" />
      <div className="bd-loading__kpis">
        {Array.from({ length: 4 }).map((_, index) => (
          <div className="bd-loading__kpi" key={index} />
        ))}
      </div>
      <div className="bd-loading__rows">
        {Array.from({ length: rows }).map((_, index) => (
          <div className="bd-loading__row" key={index} />
        ))}
      </div>
    </div>
  );
}

export function BuyerPageHeader({
  eyebrow,
  title,
  accent,
  intro,
  meta,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  intro?: string;
  meta?: ReactNode;
}) {
  return (
    <header className="bd-page-head">
      <div className="bd-page-head__copy">
        <span className="bd-eyebrow">{eyebrow}</span>
        <h1>
          {title}
          {accent && (
            <>
              {" "}
              <em>{accent}</em>
            </>
          )}
        </h1>
        {intro && <p>{intro}</p>}
      </div>
      {meta && <div className="bd-page-head__meta">{meta}</div>}
    </header>
  );
}
