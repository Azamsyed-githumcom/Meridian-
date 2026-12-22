import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { DonutChart } from "@/components/dashboard/Charts.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import {
  AlertTriangleIcon,
  ArrowRight,
  ArrowUpRight,
  CheckCircleIcon,
  FilePlusIcon,
  HeadsetIcon,
  HourglassIcon,
  MailIcon,
  OrdersIcon,
  PackageIcon,
  QuoteIcon,
  ShieldCheck,
  StarIcon,
  StoreIcon,
  UserIcon,
  WalletIcon,
} from "@/components/Icons.js";
import { formatDate, formatPrice, initials, parseJson, timeAgo } from "@/utils/utils.js";
import type { AdminOverview } from "@/utils/types.js";

const STATUS_COLORS = ["#1f7a5c", "#d59a1c", "#b3361f", "#2f5f9e"];
const AVAILABILITY_COLORS = ["#1f7a5c", "#e0a020", "#8a8174"];

const ACTIVITY_ICONS: Record<string, typeof PackageIcon> = {
  ORDER: OrdersIcon,
  QUOTATION: QuoteIcon,
  QUOTE: QuoteIcon,
  MESSAGE: MailIcon,
  INVENTORY: PackageIcon,
  PRODUCT: PackageIcon,
};

function compactMetric(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  return String(Math.round(value));
}

export function AdminOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<"value" | "volume">("value");

  const load = useCallback(() => {
    setError(null);
    api
      .get<AdminOverview>("/admin/overview")
      .then(setData)
      .catch(() => setError("We couldn't load the administration overview. Please try again."));
  }, []);

  useEffect(load, [load]);

  const monthly = data?.monthlyActivity ?? [];
  const series = useMemo(
    () =>
      monthly.map((month) => ({
        label: month.label,
        value: chartMode === "value" ? month.revenue : month.orders,
      })),
    [chartMode, monthly],
  );

  if (error) {
    return (
      <div className="ad-page">
        <div className="ad-error" role="alert">
          <AlertTriangleIcon className="ad-icon" />
          <span>{error}</span>
          <button type="button" className="ad-btn ad-btn-sm" onClick={load}>Try again</button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="ad-page ad-loading" aria-busy="true" aria-live="polite" aria-label="Loading administration overview">
        <div className="ad-skeleton ad-skeleton-hero" />
        <div className="ad-kpi-grid">
          {[0, 1, 2, 3].map((item) => <div key={item} className="ad-skeleton ad-skeleton-kpi" />)}
        </div>
        <div className="ad-grid ad-grid-charts">
          <div className="ad-skeleton ad-skeleton-chart" />
          <div className="ad-skeleton ad-skeleton-chart" />
        </div>
        <div className="ad-grid ad-grid-secondary">
          <div className="ad-skeleton ad-skeleton-chart" />
          <div className="ad-skeleton ad-skeleton-chart" />
        </div>
      </div>
    );
  }

  const { metrics } = data;
  const firstName = (user?.name ?? "Admin").split(" ")[0];
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  const thisMonth = monthly[monthly.length - 1];
  const lastMonth = monthly[monthly.length - 2];
  const valueTrend =
    lastMonth?.revenue > 0 ? Math.round(((thisMonth.revenue - lastMonth.revenue) / lastMonth.revenue) * 100) : undefined;
  const volumeTrend =
    lastMonth?.orders > 0 ? Math.round(((thisMonth.orders - lastMonth.orders) / lastMonth.orders) * 100) : undefined;
  const activeTrend = chartMode === "value" ? valueTrend : volumeTrend;

  const chartMax = Math.max(1, ...series.map((item) => item.value));
  const periodTotal = series.reduce((sum, item) => sum + item.value, 0);
  const tickValues = [1, 0.75, 0.5, 0.25, 0].map((fraction) => chartMax * fraction);
  const currentPeriodValue = chartMode === "value" ? thisMonth?.revenue ?? 0 : thisMonth?.orders ?? 0;
  const previousPeriodValue = chartMode === "value" ? lastMonth?.revenue ?? 0 : lastMonth?.orders ?? 0;

  const formatBarValue = (value: number) =>
    chartMode === "value" ? formatPrice(value) : `${value} order${value === 1 ? "" : "s"}`;

  const kpis: {
    label: string;
    value: string;
    note: string;
    icon: typeof PackageIcon;
    tone: "gold" | "green" | "blue" | "orange";
    href?: string;
    trend?: number;
  }[] = [
    { label: "Supplier submissions", value: String(metrics.pending).padStart(2, "0"), note: metrics.rejected > 0 ? `${metrics.rejected} need changes` : "Pending review queue", icon: HourglassIcon, tone: "gold", href: "/admin/supplier-quotations" },
    { label: "Lead Quotation", value: String(metrics.pendingGuestQuotes).padStart(2, "0"), note: `${metrics.totalGuestQuotes} lead quotations total`, icon: HeadsetIcon, tone: "orange", href: "/admin/lead-quotation" },
    { label: "Suppliers", value: metrics.suppliers.toLocaleString(), note: `${metrics.verifiedSuppliers} verified · ${metrics.activeSuppliers} active`, icon: StoreIcon, tone: "blue", href: "/admin/suppliers" },
    { label: "Buyers", value: metrics.buyers.toLocaleString(), note: `${metrics.activeBuyers} active accounts`, icon: UserIcon, tone: "blue", href: "/admin/buyers" },
    { label: "Products", value: metrics.totalProducts.toLocaleString(), note: `${metrics.approved} published · ${metrics.drafts} drafts`, icon: PackageIcon, tone: "green", href: "/admin/products" },
    { label: "Orders", value: metrics.totalOrders.toLocaleString(), note: `${metrics.activeOrders} active · ${formatPrice(metrics.orderValue)} value`, icon: OrdersIcon, tone: "green", href: "/admin/orders" },
    { label: "Registered Buyers Quotations", value: String(metrics.pendingRegisteredBuyerQuotes).padStart(2, "0"), note: `${metrics.totalRegisteredBuyerQuotes} buyer quotations total`, icon: ShieldCheck, tone: "gold", href: "/admin/registered-buyers-quotations" },
    { label: "Platform order value", value: formatPrice(metrics.orderValue), note: `${metrics.orderCount} active orders`, icon: WalletIcon, tone: "orange", trend: valueTrend, href: "/admin/orders" },
  ];

  const opsRows: {
    label: string;
    meta: string;
    value: number;
    icon: typeof PackageIcon;
    tone: "gold" | "orange" | "green" | "blue";
    href?: string;
  }[] = [
    {
      label: "Awaiting review",
      meta: "Supplier submissions in the queue",
      value: metrics.pending,
      icon: HourglassIcon,
      tone: "gold",
      href: "/admin/supplier-quotations",
    },
    {
      label: "Open inquiries",
      meta: "Buyer quote requests awaiting reply",
      value: metrics.openInquiries,
      icon: QuoteIcon,
      tone: "orange",
    },
    {
      label: "Featured parts",
      meta: "Curated on the public storefront",
      value: metrics.featured,
      icon: StarIcon,
      tone: "green",
      href: "/admin/products",
    },
    {
      label: "Draft listings",
      meta: "Unfinished supplier submissions",
      value: metrics.drafts,
      icon: FilePlusIcon,
      tone: "blue",
    },
  ];

  const maxCategoryViews = Math.max(1, ...data.categoryMix.map((category) => category.views));
  const liveAvailability = data.availabilityMix.filter((item) => item.value > 0);
  const liveShare = metrics.totalProducts ? Math.round((metrics.approved / metrics.totalProducts) * 100) : 0;

  return (
    <div className="ad-page">
      <section className="ad-hero">
        <div className="ad-hero-copy">
          <span className="ad-hero-kicker">
            <span className="ad-hero-pulse" /> Administration
            <span className="ad-hero-sep">/</span>
            {today}
          </span>
          <h1>Marketplace <em>command centre.</em></h1>
          <p>
            Welcome back, {firstName}. Track catalogue health, supplier submissions and buyer demand across the
            whole platform from one place.
          </p>
          <div className="ad-hero-actions">
            <Link to="/admin/supplier-quotations" className="ad-btn ad-btn-primary">
              Open review queue <ArrowRight className="icon-16" />
            </Link>
            <Link to="/admin/products" className="ad-btn ad-btn-ghost">Manage catalogue</Link>
          </div>
        </div>

        <aside className="ad-hero-panel" aria-label="Live operations">
          <div className="ad-hero-panel-head">
            <span>Live operations</span>
            <small>{metrics.pending > 0 ? `${metrics.pending} pending` : "Queue clear"}</small>
          </div>
          <div className="ad-op-list">
            {opsRows.map((row) => {
              const Icon = row.icon;
              const body = (
                <>
                  <span className={`ad-op-icon is-${row.tone}`}>
                    <Icon className="ad-icon" />
                  </span>
                  <span className="ad-op-copy">
                    <strong>{row.label}</strong>
                    <small>{row.meta}</small>
                  </span>
                  <span className="ad-op-value">{row.value.toLocaleString()}</span>
                </>
              );
              return row.href ? (
                <Link key={row.label} to={row.href} className="ad-op">
                  {body}
                </Link>
              ) : (
                <div key={row.label} className="ad-op">
                  {body}
                </div>
              );
            })}
          </div>
        </aside>
      </section>

      <section className="ad-kpi-grid" aria-label="Key platform metrics">
        {kpis.map((card) => {
          const Icon = card.icon;
          const inner = (
            <>
              <div className="ad-kpi-top">
                <span className={`ad-kpi-icon is-${card.tone}`}>
                  <Icon className="ad-icon-lg" />
                </span>
                {card.href && <ArrowUpRight className="ad-kpi-arrow" />}
              </div>
              <span className="ad-kpi-label">{card.label}</span>
              <strong className="ad-kpi-value">{card.value}</strong>
              <span className="ad-kpi-foot">
                <span className="ad-kpi-note">{card.note}</span>
                {card.trend !== undefined && (
                  <span
                    className={`ad-trend ${card.trend >= 0 ? "is-up" : "is-down"}`}
                    title="Compared with the previous month"
                  >
                    {card.trend >= 0 ? "↑" : "↓"} {Math.abs(card.trend)}%
                  </span>
                )}
              </span>
            </>
          );
          return card.href ? (
            <Link key={card.label} to={card.href} className={`ad-kpi is-${card.tone}`}>
              {inner}
            </Link>
          ) : (
            <div key={card.label} className={`ad-kpi is-${card.tone}`}>
              {inner}
            </div>
          );
        })}
      </section>

      <div className="ad-grid ad-grid-charts">
        <section className="ad-card">
          <div className="ad-card-head">
            <div>
              <h2>Order performance</h2>
              <p>Platform order value and volume across the last six months.</p>
            </div>
            <div className="ad-seg" role="group" aria-label="Chart metric">
              <button
                type="button"
                className={chartMode === "value" ? "active" : ""}
                aria-pressed={chartMode === "value"}
                onClick={() => setChartMode("value")}
              >
                Value
              </button>
              <button
                type="button"
                className={chartMode === "volume" ? "active" : ""}
                aria-pressed={chartMode === "volume"}
                onClick={() => setChartMode("volume")}
              >
                Orders
              </button>
            </div>
          </div>

          <div className="ad-chart">
            <div className="ad-chart-y" aria-hidden="true">
              {tickValues.map((tick, index) => (
                <span key={index}>
                  {chartMode === "value" ? `$${compactMetric(tick)}` : compactMetric(tick)}
                </span>
              ))}
            </div>
            <div className="ad-chart-plot">
              <div className="ad-chart-grid" aria-hidden="true">
                {tickValues.map((_, index) => <span key={index} />)}
              </div>
              <div className="ad-bars" role="img" aria-label={`Monthly ${chartMode === "value" ? "order value" : "order volume"} bar chart`}>
                {series.map((item, index) => {
                  const height = item.value > 0 ? Math.max(4, Math.round((item.value / chartMax) * 100)) : 2;
                  const isCurrent = index === series.length - 1;
                  return (
                    <div
                      key={`${item.label}-${index}`}
                      className={`ad-bar-col ${isCurrent ? "is-current" : ""}`}
                      tabIndex={0}
                      aria-label={`${item.label}: ${formatBarValue(item.value)}`}
                    >
                      <div className="ad-bar-track">
                        <div
                          className="ad-bar-fill"
                          style={{ height: `${height}%`, animationDelay: `${index * 70}ms` }}
                        >
                          <span className="ad-bar-val">{formatBarValue(item.value)}</span>
                        </div>
                      </div>
                      <span className="ad-bar-label">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="ad-chart-foot">
            <div>
              <span>This month</span>
              <strong>{formatBarValue(currentPeriodValue)}</strong>
              {activeTrend !== undefined && (
                <span className={`ad-trend ${activeTrend >= 0 ? "is-up" : "is-down"}`}>
                  {activeTrend >= 0 ? "↑" : "↓"} {Math.abs(activeTrend)}%
                </span>
              )}
            </div>
            <div>
              <span>Last month</span>
              <strong>{formatBarValue(previousPeriodValue)}</strong>
            </div>
            <div>
              <span>6-month total</span>
              <strong>{formatBarValue(periodTotal)}</strong>
            </div>
          </div>
        </section>

        <section className="ad-card ad-card-donut">
          <div className="ad-card-head">
            <div>
              <h2>Catalogue composition</h2>
              <p>Availability across all {metrics.totalProducts.toLocaleString()} listings.</p>
            </div>
            <span className="ad-chip">
              <CheckCircleIcon className="ad-chip-icon" /> {liveShare}% live
            </span>
          </div>
          {liveAvailability.length ? (
            <DonutChart
              data={liveAvailability}
              centerValue={metrics.totalProducts.toLocaleString()}
              centerLabel="Listings"
              size={188}
              colors={AVAILABILITY_COLORS}
            />
          ) : (
            <div className="ad-empty">
              <span className="ad-empty-icon"><PackageIcon className="ad-icon-lg" /></span>
              <strong>No listings yet</strong>
              <p>Supplier submissions will populate this chart.</p>
            </div>
          )}
          <ul className="ad-status-list" aria-label="Catalogue review status">
            {data.statusMix.map((item, index) => (
              <li key={item.label}>
                <span className="ad-dot" style={{ background: STATUS_COLORS[index % STATUS_COLORS.length] }} />
                <span className="ad-status-label">{item.label}</span>
                <strong>{item.value}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="ad-grid ad-grid-main">
        <section className="ad-card">
          <div className="ad-card-head">
            <div>
              <h2>Submission review queue</h2>
              <p>Supplier listings waiting for an approval decision.</p>
            </div>
            <Link to="/admin/supplier-quotations" className="ad-link">
              All submissions <ArrowUpRight className="icon-14" />
            </Link>
          </div>

          {data.pending.length ? (
            <div className="ad-table-wrap">
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>Submission</th>
                    <th>Supplier</th>
                    <th>Category</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th aria-label="Open" />
                  </tr>
                </thead>
                <tbody>
                  {data.pending.map((product) => {
                    const images = parseJson<string[]>(product.images, []);
                    return (
                      <tr key={product.id}>
                        <td>
                          <div className="ad-product">
                            <span className="ad-thumb">
                              {images[0] ? <img src={images[0]} alt="" /> : <PackageIcon className="ad-icon" />}
                            </span>
                            <span className="ad-product-copy">
                              <Link to={`/admin/supplier-quotations/${product.id}`} className="ad-product-name">
                                {product.name}
                              </Link>
                              <small>{product.partNumber ?? "No part number"}</small>
                            </span>
                          </div>
                        </td>
                        <td>{product.supplier.supplierProfile?.companyName ?? product.supplier.company ?? product.supplier.name}</td>
                        <td>{product.category?.name ?? "—"}</td>
                        <td>{product.submittedAt ? formatDate(product.submittedAt) : "—"}</td>
                        <td><StatusBadge status={product.status} /></td>
                        <td>
                          <Link
                            to={`/admin/supplier-quotations/${product.id}`}
                            className="ad-row-link"
                            aria-label={`Review ${product.name}`}
                          >
                            <ArrowUpRight className="icon-14" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="ad-empty">
              <span className="ad-empty-icon"><CheckCircleIcon className="ad-icon-lg" /></span>
              <strong>Review queue is clear</strong>
              <p>New supplier submissions will appear here the moment they arrive.</p>
              <Link to="/admin/products" className="ad-btn ad-btn-sm ad-btn-outline">Browse live catalogue</Link>
            </div>
          )}
        </section>

        <section className="ad-card ad-card-activity">
          <div className="ad-card-head">
            <div>
              <h2>Platform activity</h2>
              <p>The latest movements across orders, quotes and messages.</p>
            </div>
          </div>
          {data.activity.length ? (
            <ul className="ad-feed">
              {data.activity.map((item) => {
                const Icon = ACTIVITY_ICONS[item.type] ?? PackageIcon;
                const tone = item.type.toLowerCase();
                return (
                  <li key={item.id}>
                    <span className={`ad-feed-icon is-${tone}`}>
                      <Icon className="ad-icon" />
                    </span>
                    <div className="ad-feed-copy">
                      <p>{item.message}</p>
                      <small>{timeAgo(item.createdAt)}</small>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="ad-empty">
              <span className="ad-empty-icon"><MailIcon className="ad-icon-lg" /></span>
              <strong>No activity yet</strong>
              <p>Orders and quote requests will show up here.</p>
            </div>
          )}
        </section>
      </div>

      <div className="ad-grid ad-grid-secondary">
        <section className="ad-card">
          <div className="ad-card-head">
            <div>
              <h2>Catalogue by category</h2>
              <p>Inventory spread and buyer interest across the taxonomy.</p>
            </div>
            <Link to="/admin/categories" className="ad-link">
              Manage <ArrowUpRight className="icon-14" />
            </Link>
          </div>
          <ul className="ad-cat-list">
            {data.categoryMix.map((category) => (
              <li key={category.id}>
                <div className="ad-cat-head">
                  <span className="ad-cat-name">{category.name}</span>
                  <span className="ad-cat-count">
                    {category.total} parts <small>· {category.share}%</small>
                  </span>
                </div>
                <div className="ad-cat-bar" aria-hidden="true">
                  <span style={{ width: `${Math.max(6, Math.round((category.views / maxCategoryViews) * 100))}%` }} />
                </div>
                <div className="ad-cat-meta">
                  <span>{category.approved} published</span>
                  {category.pending > 0 && <span>{category.pending} in review</span>}
                  <span>{compactMetric(category.views)} views</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="ad-card">
          <div className="ad-card-head">
            <div>
              <h2>Top suppliers</h2>
              <p>Ranked by order value across the platform.</p>
            </div>
            <Link to="/admin/suppliers" className="ad-link">
              All partners <ArrowUpRight className="icon-14" />
            </Link>
          </div>
          <ul className="ad-supplier-list">
            {data.topSuppliers.map((supplier) => (
              <li key={supplier.id} className="ad-supplier-row">
                <span className="ad-supplier-avatar">{initials(supplier.name)}</span>
                <span className="ad-supplier-copy">
                  <strong>
                    {supplier.name}
                    {supplier.verified && <ShieldCheck className="ad-verified" />}
                  </strong>
                  <small>
                    {supplier.location} · {supplier.products} parts · {supplier.orders} orders
                  </small>
                </span>
                <span className="ad-supplier-value">
                  <strong>{formatPrice(supplier.orderValue)}</strong>
                  <small>{supplier.openQuotes} open RFQ{supplier.openQuotes === 1 ? "" : "s"}</small>
                </span>
                <Link
                  to={`/suppliers/${supplier.slug}`}
                  target="_blank"
                  className="ad-supplier-link"
                  aria-label={`View ${supplier.name} public profile`}
                >
                  <ArrowUpRight className="icon-14" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
