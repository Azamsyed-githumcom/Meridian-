type BrandLogoProps = {
  variant?: "dark" | "light";
  className?: string;
};

/**
 * Hammer Industrial identity mark — a minimal, custom "H" monogram set into a
 * soft-cornered plaque, paired with a tightly tracked industrial wordmark.
 * Rendered as inline SVG so it stays crisp at every size and adds no image
 * request. The plaque inherits `currentColor`, so the light variant reads
 * cleanly on dark surfaces.
 */
export function BrandLogo({ variant = "dark", className = "" }: BrandLogoProps) {
  return (
    <span className={`hi-logo hi-logo--${variant} ${className}`.trim()} aria-label="Hammer Industrial">
      <svg className="hi-logo__mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="38" height="38" rx="10.5" fill="currentColor" />
        <rect
          x="1.75"
          y="1.75"
          width="36.5"
          height="36.5"
          rx="9.75"
          stroke="var(--ns-orange, #f4740c)"
          strokeOpacity=".28"
          strokeWidth="1.5"
        />
        <path
          d="M13.4 11.5v17M26.6 11.5v17M13.4 20h13.2"
          stroke="var(--ns-orange, #f4740c)"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      </svg>
      <span className="hi-logo__type">
        <span className="hi-logo__name">HAMMER</span>
        <span className="hi-logo__sub">INDUSTRIAL</span>
      </span>
    </span>
  );
}
