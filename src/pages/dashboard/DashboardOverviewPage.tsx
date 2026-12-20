import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { DashboardSkeleton, ErrorBanner, EmptyState } from "@/components/dashboard/DashboardUI.js";
import { AreaChart, DonutChart } from "@/components/dashboard/Charts.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { formatDate, formatPrice, timeAgo } from "@/utils/utils.js";
import type { SupplierOverview } from "@/utils/types.js";
import {
  ArrowUpRight,
  BellIcon,
  CheckCircleIcon,
  ClockIcon,
  FilePlusIcon,
  HourglassIcon,
  MailIcon,
  OrdersIcon,
  PackageIcon,
  QuoteIcon,
  TrendingUpIcon,
  WalletIcon,
} from "@/components/Icons.js";

const ACTIVITY_ICON: Record<string, typeof OrdersIcon> = {
  ORDER: OrdersIcon,
  QUOTATION: QuoteIcon,
  MESSAGE: MailIcon,
  INVENTORY: PackageIcon,
  PRODUCT: PackageIcon,
};

export function DashboardOverviewPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<SupplierOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"activity" | "notifications">("activity");

  const load = useCallback(() => {
    setError(null);
    api
      .get<SupplierOverview>("/dashboard/overview")
      .then(setData)
      .catch(() => setError("We couldn't load your dashboard. Please try again."));
  }, []);

  useEffect(load, [load]);

  const unread = useMemo(
    () => (data ? data.notifications.filter((n) => !n.read).length : 0),
    [data],
  );

  const markRead = async (id: string, href?: string | null) => {
    try {
      await api.patch(`/dashboard/notifications/${id}/read`);
      setData((curr) =>
        curr ? { ...curr, notifications: curr.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) } : curr,
      );
      if (href) navigate(href);
    } catch {
      /* ignore */
    }
  };

  const markAllRead = async () => {
    try {
      await api.post("/dashboard/notifications/read-all");
      setData((curr) =>
        curr ? { ...curr, notifications: curr.notifications.map((n) => ({ ...n, read: true })) } : curr,
      );
    } catch {
      /* ignore */
    }
  };

  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return <DashboardSkeleton rows={3} />;

  const { metrics } = data;
  const firstName = (user?.name ?? "Supplier").split(" ")[0];
  const storeName = user?.company || user?.supplierProfile?.companyName || "your storefront";
  const today = new Date().toLocaleDateString("en-CA", { weekday: "long", month: "long", day: "numeric" });
  const latestRevenue = data.revenueSeries[data.revenueSeries.length - 1]?.revenue ?? 0;
  const previousRevenue = data.revenueSeries[data.revenueSeries.length - 2]?.revenue ?? 0;
  const revenueTrend = previousRevenue > 0
    ? Math.round(((latestRevenue - previousRevenue) / previousRevenue) * 100)
    : undefined;

  const metricsCards: {
    label: string;
    value: string;
    note: string;
    icon: typeof WalletIcon;
    tone: string;
    href: string;
    trend?: number;
  }[] = [
    {
      label: "Total revenue",
      value: formatPrice(metrics.totalRevenue),
      note: `${metrics.productsSold} units sold`,
      icon: WalletIcon,
      tone: "orange",
      href: "/dashboard/payments",
      trend: revenueTrend,
    },
    {
      label: "Total orders",
      value: metrics.totalOrders.toLocaleString(),
      note: `${data.recentOrders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status)).length} active`,
      icon: OrdersIcon,
      tone: "green",
      href: "/dashboard/orders",
    },
    {
      label: "Published products",
      value: metrics.published.toLocaleString(),
      note: `${metrics.totalProducts} total listings`,
      icon: PackageIcon,
      tone: "blue",
      href: "/dashboard/products",
    },
    {
      label: "Pending quotations",
      value: metrics.pendingQuotations.toLocaleString(),
      note: `${metrics.unreadMessages} unread messages`,
      icon: QuoteIcon,
      tone: "gold",
      href: "/dashboard/quotations",
    },
  ];

  type FocusItem = {
    label: string;
    meta: string;
    href: string;
    icon: typeof PackageIcon;
    tone: "danger" | "gold" | "orange" | "green";
  };

  const focusItems: FocusItem[] = [];
  if (metrics.rejected > 0) {
    focusItems.push({
      label: `${metrics.rejected} listing${metrics.rejected === 1 ? "" : "s"} need${metrics.rejected === 1 ? "s" : ""} changes`,
      meta: "Review admin feedback and resubmit",
      href: "/dashboard/products/rejected",
      icon: PackageIcon,
      tone: "danger",
    });
  }
  if (metrics.pending > 0) {
    focusItems.push({
      label: `${metrics.pending} product${metrics.pending === 1 ? "" : "s"} awaiting approval`,
      meta: "Track the admin review queue",
      href: "/dashboard/products/pending",
      icon: HourglassIcon,
      tone: "gold",
    });
  }
  if (metrics.pendingQuotations > 0) {
    focusItems.push({
      label: `${metrics.pendingQuotations} quotation${metrics.pendingQuotations === 1 ? "" : "s"} to answer`,
      meta: "Respond before buyer deadlines",
      href: "/dashboard/quotations",
      icon: QuoteIcon,
      tone: "orange",
    });
  }
  if (metrics.unreadMessages > 0) {
    focusItems.push({
      label: `${metrics.unreadMessages} unread message${metrics.unreadMessages === 1 ? "" : "s"}`,
      meta: "Continue buyer conversations",
      href: "/dashboard/messages",
      icon: MailIcon,
      tone: "green",
    });
  }
  if (metrics.drafts > 0) {
    focusItems.push({
      label: `${metrics.drafts} unfinished draft${metrics.drafts === 1 ? "" : "s"}`,
      meta: "Complete and submit listings",
      href: "/dashboard/products",
      icon: FilePlusIcon,
      tone: "orange",
    });
  }
  const visibleFocus = focusItems.slice(0, 3);

  return (
    <div className="sd-page">
      <section className="sd-hero">
        <div className="sd-hero-copy">
          <span className="sd-hero-kicker">
            <span className="sd-hero-pulse" /> Supplier workspace
            <span className="sd-hero-sep">/</span>
            {today}
          </span>
          <h1>Welcome back, <em>{firstName}.</em></h1>
          <p>
            Here is how <strong>{storeName}</strong> is performing right now. Your catalogue, orders,
            and buyer conversations are all in one place.
          </p>
          <div className="sd-hero-actions">
            <Link to="/dashboard/products/new" className="sd-btn sd-btn-primary">
              <FilePlusIcon className="sd-icon" /> Add new product
            </Link>
            <Link to="/dashboard/orders" className="sd-btn sd-btn-hero">
              View orders <ArrowUpRight className="sd-icon" />
            </Link>
          </div>
        </div>

        <aside className="sd-hero-focus" aria-label="Today's focus">
          <div className="sd-hero-focus-head">
            <span>Today's focus</span>
            <small>{visibleFocus.length ? `${visibleFocus.length} to review` : "All clear"}</small>
          </div>
          {visibleFocus.length ? (
            <div className="sd-hero-focus-list">
              {visibleFocus.map((item) => {
                const Icon = item.icon;
                return (
                  <Link to={item.href} key={item.label} className={`sd-hero-focus-item is-${item.tone}`}>
                    <span className="sd-hero-focus-icon"><Icon className="sd-icon" /></span>
                    <span className="sd-hero-focus-copy">
                      <strong>{item.label}</strong>
                      <small>{item.meta}</small>
                    </span>
                    <ArrowUpRight className="sd-icon sd-hero-focus-arrow" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="sd-hero-clear">
              <span className="sd-hero-clear-icon"><CheckCircleIcon className="sd-icon-lg" /></span>
              <div>
                <strong>Everything is in order</strong>
                <small>No products, quotes, or messages need your attention.</small>
              </div>
            </div>
          )}
        </aside>
      </section>

      <div className="sd-kpi-grid">
        {metricsCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link to={card.href} key={card.label} className={`sd-kpi sd-kpi-${card.tone}`}>
              <div className="sd-kpi-top">
                <span className="sd-kpi-icon"><Icon className="sd-icon-lg" /></span>
                <ArrowUpRight className="sd-kpi-arrow" />
              </div>
              <span className="sd-kpi-label">{card.label}</span>
              <strong className="sd-kpi-value">{card.value}</strong>
              <span className="sd-kpi-foot">
                <span className="sd-kpi-note">{card.note}</span>
                {card.trend !== undefined && (
                  <span
                    className={`sd-kpi-trend ${card.trend >= 0 ? "is-up" : "is-down"}`}
                    title="Compared with the previous month"
                  >
                    {card.trend >= 0 ? "↑" : "↓"} {Math.abs(card.trend)}%
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="sd-grid sd-grid-charts">
        <section className="sd-card">
          <div className="sd-card-head">
            <div>
              <h2>Revenue performance</h2>
              <p>Monthly order value over the last 12 months.</p>
            </div>
            <span className="sd-chip">
              <TrendingUpIcon className="sd-icon" /> Conversion {metrics.conversionRate}%
            </span>
          </div>
          <AreaChart data={data.revenueSeries.map((m) => ({ label: m.label, value: m.revenue }))} />
        </section>

        <section className="sd-card">
          <div className="sd-card-head">
            <div>
              <h2>Order status</h2>
              <p>Current fulfilment mix.</p>
            </div>
          </div>
          {data.orderStatus.length ? (
            <DonutChart
              data={data.orderStatus.map((s) => ({ label: s.status.charAt(0) + s.status.slice(1).toLowerCase(), value: s.count }))}
              centerValue={metrics.totalOrders}
              centerLabel="Orders"
            />
          ) : (
            <EmptyState icon={<OrdersIcon className="sd-icon-lg" />} title="No orders yet" description="New orders will appear here." />
          )}
        </section>
      </div>

      <div className="sd-grid sd-grid-main">
        <section className="sd-card">
          <div className="sd-card-head">
            <div>
              <h2>Recent orders</h2>
              <p>Latest purchase orders from buyers.</p>
            </div>
            <Link to="/dashboard/orders" className="sd-link">View all <ArrowUpRight className="sd-icon" /></Link>
          </div>
          {data.recentOrders.length ? (
            <div className="sd-table-wrap">
              <table className="sd-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Buyer</th>
                    <th>Product</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Placed</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.slice(0, 5).map((order) => (
                    <tr key={order.id}>
                      <td><strong>{order.orderNumber}</strong></td>
                      <td>
                        {order.buyerCompany}
                        <small>{order.buyerName}</small>
                      </td>
                      <td className="sd-cell-clip">{order.productName}</td>
                      <td><strong>{formatPrice(order.total)}</strong></td>
                      <td><StatusBadge status={order.status} /></td>
                      <td>{formatDate(order.placedAt)}</td>
                      <td>
                        <Link to={`/dashboard/orders/${order.id}`} className="sd-icon-btn" aria-label={`View order ${order.orderNumber}`}>
                          <ArrowUpRight className="sd-icon" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={<OrdersIcon className="sd-icon-lg" />}
              title="No orders yet"
              description="When buyers place orders, they'll show up here."
            />
          )}
        </section>

        <section className="sd-card sd-feed-card">
          <div className="sd-card-head">
            <div className="sd-tabs sd-tabs-sm">
              <button type="button" className={tab === "activity" ? "active" : ""} onClick={() => setTab("activity")}>
                Activity
              </button>
              <button type="button" className={tab === "notifications" ? "active" : ""} onClick={() => setTab("notifications")}>
                Notifications {unread > 0 && <span className="sd-tab-count">{unread}</span>}
              </button>
            </div>
            {tab === "notifications" && unread > 0 && (
              <button type="button" className="sd-link" onClick={markAllRead}>Mark all read</button>
            )}
          </div>

          {tab === "activity" ? (
            data.activities.length ? (
              <ul className="sd-feed">
                {data.activities.slice(0, 8).map((activity) => {
                  const Icon = ACTIVITY_ICON[activity.type] ?? BellIcon;
                  return (
                    <li key={activity.id}>
                      <span className="sd-feed-icon"><Icon className="sd-icon" /></span>
                      <div>
                        <p>{activity.message}</p>
                        <small>{timeAgo(activity.createdAt)}</small>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState icon={<ClockIcon className="sd-icon-lg" />} title="No recent activity" />
            )
          ) : data.notifications.length ? (
            <ul className="sd-feed sd-feed-notifications">
              {data.notifications.slice(0, 10).map((n) => (
                <li key={n.id} className={n.read ? "" : "is-unread"}>
                  <button type="button" onClick={() => markRead(n.id, n.href)}>
                    <span className="sd-feed-icon">
                      {n.read ? <CheckCircleIcon className="sd-icon" /> : <BellIcon className="sd-icon" />}
                    </span>
                    <div>
                      <p><strong>{n.title}</strong> — {n.body}</p>
                      <small>{timeAgo(n.createdAt)}</small>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={<BellIcon className="sd-icon-lg" />} title="You're all caught up" description="No notifications yet." />
          )}
        </section>
      </div>

      <section className="sd-card">
        <div className="sd-card-head">
          <div>
            <h2>Top performing products</h2>
            <p>Ranked by revenue across all orders.</p>
          </div>
          <Link to="/dashboard/products" className="sd-link">Manage products <ArrowUpRight className="sd-icon" /></Link>
        </div>
        {data.productPerformance.length ? (
          <div className="sd-table-wrap">
            <table className="sd-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Status</th>
                  <th>Views</th>
                  <th>Orders</th>
                  <th>Revenue</th>
                  <th>Performance</th>
                </tr>
              </thead>
              <tbody>
                {data.productPerformance.map((product, index) => {
                  const maxRev = Math.max(1, ...data.productPerformance.map((p) => p.revenue));
                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="sd-product-cell">
                          <span className="sd-product-rank">{index + 1}</span>
                          <span className="sd-thumb">
                            {product.image ? <img src={product.image} alt="" /> : <PackageIcon className="sd-icon" />}
                          </span>
                          <span className="sd-cell-clip">{product.name}</span>
                        </div>
                      </td>
                      <td><StatusBadge status={product.status} /></td>
                      <td>{product.views.toLocaleString()}</td>
                      <td>{product.orders}</td>
                      <td><strong>{formatPrice(product.revenue)}</strong></td>
                      <td>
                        <div className="sd-mini-bar" aria-hidden="true">
                          <span style={{ width: `${Math.max(4, (product.revenue / maxRev) * 100)}%` }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<PackageIcon className="sd-icon-lg" />}
            title="No products to analyze yet"
            description="Add your first product to start tracking performance."
            action={<Link to="/dashboard/products/new" className="sd-btn sd-btn-primary"><FilePlusIcon className="sd-icon" /> Add product</Link>}
          />
        )}
      </section>
    </div>
  );
}
