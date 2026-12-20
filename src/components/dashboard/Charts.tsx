import { useMemo, useState } from "react";

export type ChartDatum = { label: string; value: number };

const PALETTE = ["#f4740c", "#1f6f5c", "#3b6ea5", "#c9a227", "#8b5cf6", "#d9534f", "#6b7280"];

function money(n: number) {
  return `$${Math.round(n).toLocaleString()}`;
}

function compact(n: number) {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return String(n);
}

export function AreaChart({
  data,
  formatValue = money,
  height = 260,
}: {
  data: ChartDatum[];
  formatValue?: (n: number) => string;
  height?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const width = 720;
  const pad = { top: 20, right: 18, bottom: 34, left: 46 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const niceMax = Math.ceil(max / 100) * 100 || max;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const points = useMemo(
    () =>
      data.map((d, i) => ({
        x: pad.left + (data.length === 1 ? innerW / 2 : (i * innerW) / (data.length - 1)),
        y: pad.top + innerH - (d.value / niceMax) * innerH,
        ...d,
      })),
    [data, innerW, innerH, niceMax, pad.left, pad.top],
  );

  const linePath = useMemo(() => {
    if (!points.length) return "";
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const cur = points[i];
      const cx = (prev.x + cur.x) / 2;
      d += ` C ${cx} ${prev.y}, ${cx} ${cur.y}, ${cur.x} ${cur.y}`;
    }
    return d;
  }, [points]);

  const areaPath = `${linePath} L ${points[points.length - 1]?.x ?? pad.left} ${pad.top + innerH} L ${points[0]?.x ?? pad.left} ${pad.top + innerH} Z`;

  const ticks = 4;
  const activePoint = active !== null ? points[active] : null;

  return (
    <div className="chart-wrap" style={{ height }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label="Revenue trend chart"
        onMouseLeave={() => setActive(null)}
      >
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f4740c" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#f4740c" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {Array.from({ length: ticks + 1 }).map((_, i) => {
          const y = pad.top + (i * innerH) / ticks;
          const val = niceMax - (i * niceMax) / ticks;
          return (
            <g key={i}>
              <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="var(--sd-border, #e9e1d6)" strokeDasharray={i === ticks ? "0" : "4 5"} />
              <text x={pad.left - 10} y={y + 4} textAnchor="end" className="chart-axis-text">
                {formatValue === money ? `$${compact(val)}` : compact(val)}
              </text>
            </g>
          );
        })}
        <path d={areaPath} fill="url(#areaFill)" />
        <path d={linePath} fill="none" stroke="#f4740c" strokeWidth="2.5" strokeLinecap="round" />
        {points.map((p, i) => (
          <g key={`${p.label}-${i}`}>
            <text x={p.x} y={height - 10} textAnchor="middle" className="chart-axis-text">
              {p.label}
            </text>
            <rect
              x={p.x - innerW / Math.max(1, data.length) / 2}
              y={pad.top}
              width={innerW / Math.max(1, data.length)}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setActive(i)}
              onTouchStart={() => setActive(i)}
            />
            {active === i && (
              <>
                <line x1={p.x} x2={p.x} y1={pad.top} y2={pad.top + innerH} stroke="#f4740c" strokeDasharray="3 4" />
                <circle cx={p.x} cy={p.y} r="5" fill="#fff" stroke="#f4740c" strokeWidth="3" />
              </>
            )}
          </g>
        ))}
        {activePoint && (
          <g transform={`translate(${Math.min(Math.max(activePoint.x - 52, 4), width - 108)}, ${Math.max(activePoint.y - 48, 4)})`}>
            <rect width="104" height="38" rx="8" fill="#1c1b19" opacity="0.94" />
            <text x="52" y="16" textAnchor="middle" fill="#cfc7bb" fontSize="10">
              {activePoint.label}
            </text>
            <text x="52" y="30" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">
              {formatValue(activePoint.value)}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

export function BarChart({
  data,
  formatValue = (n: number) => n.toLocaleString(),
  height = 240,
}: {
  data: ChartDatum[];
  formatValue?: (n: number) => string;
  height?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="chart-wrap bar-chart-wrap" style={{ minHeight: height }}>
      <div className="bar-chart-grid" role="img" aria-label="Bar chart">
        {data.map((d, i) => (
          <div
            key={`${d.label}-${i}`}
            className={`bar-col ${active === i ? "is-active" : ""}`}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            tabIndex={0}
          >
            <span className="bar-tooltip">{formatValue(d.value)}</span>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{ height: `${Math.max(4, (d.value / max) * 100)}%`, background: PALETTE[i % PALETTE.length] }}
              />
            </div>
            <span className="bar-label">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DonutChart({
  data,
  centerLabel,
  centerValue,
  size = 200,
  colors = PALETTE,
}: {
  data: ChartDatum[];
  centerLabel?: string;
  centerValue?: string | number;
  size?: number;
  colors?: string[];
}) {
  const [active, setActive] = useState<number | null>(null);
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const segments = data.map((d, i) => {
    const frac = total ? d.value / total : 0;
    const seg = {
      ...d,
      color: colors[i % colors.length],
      dash: frac * circumference,
      offset,
      percent: Math.round(frac * 100),
    };
    offset += frac * circumference;
    return seg;
  });
  const current = active !== null ? segments[active] : null;

  return (
    <div className="donut-layout">
      <div className="donut-chart" style={{ width: size, height: size }}>
        <svg viewBox="0 0 200 200" role="img" aria-label="Donut chart">
          <circle cx="100" cy="100" r={radius} fill="none" stroke="var(--sd-border, #e9e1d6)" strokeWidth="22" />
          {total > 0 &&
            segments.map((s, i) => (
              <circle
                key={`${s.label}-${i}`}
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={s.color}
                strokeWidth={active === i ? 26 : 22}
                strokeDasharray={`${s.dash} ${circumference - s.dash}`}
                strokeDashoffset={-s.offset}
                transform="rotate(-90 100 100)"
                strokeLinecap="butt"
                style={{ transition: "stroke-width .18s ease", cursor: "pointer" }}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onTouchStart={() => setActive(i)}
              />
            ))}
          <text x="100" y="94" textAnchor="middle" className="donut-center-value">
            {current ? `${current.percent}%` : centerValue ?? total}
          </text>
          <text x="100" y="116" textAnchor="middle" className="donut-center-label">
            {current ? current.label : centerLabel ?? "Total"}
          </text>
        </svg>
      </div>
      <ul className="donut-legend">
        {segments.map((s, i) => (
          <li
            key={`${s.label}-${i}`}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            className={active === i ? "is-active" : ""}
          >
            <span className="donut-dot" style={{ background: s.color }} />
            <span className="donut-legend-label">{s.label}</span>
            <span className="donut-legend-value">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
