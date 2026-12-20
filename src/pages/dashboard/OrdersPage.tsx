import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { DashboardSkeleton, EmptyState, ErrorBanner, PageHeader } from "@/components/dashboard/DashboardUI.js";
import { ArrowUpRight, OrdersIcon, SearchIcon, WalletIcon } from "@/components/Icons.js";
import { formatDate, formatPrice } from "@/utils/utils.js";
import type { SupplierOrder } from "@/utils/types.js";

type OrdersResponse = {
  orders: SupplierOrder[];
  counts: Record<string, number>;
  summary: { total: number; revenue: number; open: number };
};

const TABS = [
  { value: "ALL", label: "All orders" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PROCESSING", label: "Processing" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") ?? "ALL";
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [debounced, setDebounced] = useState(query);
  const [data, setData] = useState<OrdersResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const load = useCallback(() => {
    setError(null);
    const current = ++reqId.current;
    const params = new URLSearchParams();
    params.set("status", status);
    if (debounced) params.set("q", debounced);
    api
      .get<OrdersResponse>(`/dashboard/orders?${params.toString()}`)
      .then((res) => {
        if (current === reqId.current) setData(res);
      })
      .catch(() => {
        if (current === reqId.current) setError("Couldn't load orders. Please try again.");
      });
  }, [status, debounced]);

  useEffect(load, [load]);

  const setTab = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === "ALL") next.delete("status");
    else next.set("status", value);
    setSearchParams(next);
  };

  return (
    <div className="sd-page">
      <PageHeader
        title="Orders"
        subtitle="Track, fulfil, and update every purchase order from your buyers."
      />

      {data && (
        <div className="sd-stat-strip">
          <div className="sd-stat">
            <span className="sd-stat-icon"><OrdersIcon className="sd-icon" /></span>
            <div><small>Total orders</small><strong>{data.summary.total}</strong></div>
          </div>
          <div className="sd-stat">
            <span className="sd-stat-icon sd-stat-green"><WalletIcon className="sd-icon" /></span>
            <div><small>Order value</small><strong>{formatPrice(data.summary.revenue)}</strong></div>
          </div>
          <div className="sd-stat">
            <span className="sd-stat-icon sd-stat-gold"><OrdersIcon className="sd-icon" /></span>
            <div><small>Open orders</small><strong>{data.summary.open}</strong></div>
          </div>
        </div>
      )}

      <div className="sd-card sd-toolbar-card">
        <div className="sd-tabs sd-tabs-wrap">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              className={status === tab.value ? "active" : ""}
              onClick={() => setTab(tab.value)}
            >
              {tab.label}
              {data && <span className="sd-tab-count">{data.counts[tab.value] ?? 0}</span>}
            </button>
          ))}
        </div>
        <div className="sd-search-box">
          <SearchIcon className="sd-icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order number, buyer or product…"
            aria-label="Search orders"
          />
        </div>
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : !data ? (
        <DashboardSkeleton rows={3} />
      ) : data.orders.length ? (
        <div className="sd-card sd-table-card">
          <div className="sd-table-wrap">
            <table className="sd-table sd-table-orders">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Buyer</th>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Placed</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link to={`/dashboard/orders/${order.id}`} className="sd-order-link">{order.orderNumber}</Link>
                    </td>
                    <td>
                      <strong>{order.buyerCompany}</strong>
                      <small>{order.buyerName}</small>
                    </td>
                    <td>
                      <div className="sd-product-cell">
                        <span className="sd-thumb">
                          {order.productImage ? <img src={order.productImage} alt="" /> : <OrdersIcon className="sd-icon" />}
                        </span>
                        <span className="sd-cell-clip">{order.productName}</span>
                      </div>
                    </td>
                    <td>{order.quantity}</td>
                    <td><strong>{formatPrice(order.total)}</strong></td>
                    <td><StatusBadge status={order.paymentStatus} /></td>
                    <td><StatusBadge status={order.status} /></td>
                    <td>{formatDate(order.placedAt)}</td>
                    <td>
                      <Link to={`/dashboard/orders/${order.id}`} className="sd-icon-btn" aria-label={`Open order ${order.orderNumber}`}>
                        <ArrowUpRight className="sd-icon" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="sd-card">
          <EmptyState
            icon={<OrdersIcon className="sd-icon-xl" />}
            title={debounced ? "No orders match your search." : "No orders in this view."}
            description={debounced ? "Try another order number, buyer, or product name." : "New purchase orders will appear here as buyers check out."}
            action={debounced ? <button type="button" className="sd-btn sd-btn-ghost" onClick={() => setQuery("")}>Clear search</button> : undefined}
          />
        </div>
      )}
    </div>
  );
}
