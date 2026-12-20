import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { BuyerEmptyState, BuyerLoading, BuyerPageHeader, BuyerPill } from "@/components/buyer/BuyerUI.js";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarIcon,
  MapPinIcon,
  OrdersIcon,
  SearchIcon,
  TruckIcon,
} from "@/components/Icons.js";
import { formatDate, formatDateTime, formatPrice, orderStatusLabel } from "@/utils/utils.js";
import type { BuyerOrder } from "@/utils/types.js";

const tabs = ["ALL", "ACTIVE", "DELIVERED", "CANCELLED"] as const;
type Tab = (typeof tabs)[number];

const tabLabels: Record<Tab, string> = {
  ALL: "All orders",
  ACTIVE: "In progress",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const isActive = (order: BuyerOrder) => order.status !== "DELIVERED" && order.status !== "CANCELLED";

export function BuyerOrdersPage() {
  const [orders, setOrders] = useState<BuyerOrder[] | null>(null);
  const [tab, setTab] = useState<Tab>("ALL");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .get<{ orders: BuyerOrder[] }>("/buyer/orders")
      .then((data) => {
        if (alive) setOrders(data.orders);
      })
      .catch(() => {
        if (alive) {
          setOrders([]);
          setError("We could not load your orders. Please refresh and try again.");
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  const counts = useMemo(() => {
    const source = orders ?? [];
    return {
      ALL: source.length,
      ACTIVE: source.filter(isActive).length,
      DELIVERED: source.filter((order) => order.status === "DELIVERED").length,
      CANCELLED: source.filter((order) => order.status === "CANCELLED").length,
    } as Record<Tab, number>;
  }, [orders]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (orders ?? []).filter((order) => {
      if (tab === "ACTIVE" && !isActive(order)) return false;
      if ((tab === "DELIVERED" || tab === "CANCELLED") && order.status !== tab) return false;
      if (!term) return true;
      return [order.orderNumber, order.productName, order.partNumber, order.supplier.companyName]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [orders, tab, query]);

  const toggle = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const totalValue = useMemo(
    () =>
      (orders ?? [])
        .filter((order) => order.status !== "CANCELLED")
        .reduce((total, order) => total + order.total, 0),
    [orders],
  );

  return (
    <div className="bd-page">
      <BuyerPageHeader
        eyebrow="Buyer workspace / Orders"
        title="Track every"
        accent="shipment."
        intro="See what is confirmed, what is moving and what has arrived — with supplier details and tracking in one timeline."
        meta={
          <div className="bd-head-stat">
            <span>{counts.ACTIVE} in progress</span>
            <strong>{formatPrice(totalValue, "CAD")} order value</strong>
          </div>
        }
      />

      <div className="bd-toolbar">
        <div className="bd-tabs" role="tablist" aria-label="Filter orders">
          {tabs.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              className={tab === item ? "is-active" : ""}
              onClick={() => setTab(item)}
            >
              {tabLabels[item]}
              <span>{counts[item]}</span>
            </button>
          ))}
        </div>
        <label className="bd-search">
          <SearchIcon />
          <span className="sr-only">Search orders</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search order, part or supplier"
          />
        </label>
      </div>

      {error && (
        <div className="bd-alert" role="status">
          {error}
        </div>
      )}

      {orders === null ? (
        <BuyerLoading rows={4} />
      ) : visible.length ? (
        <div className="bd-order-cards">
          {visible.map((order) => {
            const open = expanded.has(order.id);
            const events = [...order.events].sort(
              (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
            );
            return (
              <article className={`bd-order-card${open ? " is-open" : ""}`} key={order.id}>
                <div className="bd-order-card__summary">
                  <Link to={`/products/all?q=${encodeURIComponent(order.partNumber || order.productName)}`} className="bd-order-card__media">
                    {order.productImage ? (
                      <img src={order.productImage} alt="" loading="lazy" />
                    ) : (
                      <OrdersIcon />
                    )}
                  </Link>
                  <div className="bd-order-card__main">
                    <span className="bd-order-card__ref">
                      {order.orderNumber} · {formatDate(order.placedAt)}
                    </span>
                    <h2>{order.productName}</h2>
                    <p>
                      {order.supplier.companyName}
                      {order.partNumber ? ` · ${order.partNumber}` : ""} · {order.quantity} unit
                      {order.quantity === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="bd-order-card__amount">
                    <strong>{formatPrice(order.total, order.currency)}</strong>
                    <small>{formatPrice(order.unitPrice, order.currency)} each</small>
                  </div>
                  <div className="bd-order-card__status">
                    <BuyerPill
                      status={order.status}
                      label={orderStatusLabel[order.status] ?? order.status}
                    />
                    <button
                      type="button"
                      className="bd-btn bd-btn--outline bd-btn--sm"
                      onClick={() => toggle(order.id)}
                      aria-expanded={open}
                      aria-controls={`order-detail-${order.id}`}
                    >
                      {open ? "Hide details" : "Track order"}
                    </button>
                  </div>
                </div>

                {open && (
                  <div className="bd-order-card__detail" id={`order-detail-${order.id}`}>
                    <div className="bd-order-card__info">
                      <div>
                        <span className="bd-order-card__label"><TruckIcon /> Fulfilment</span>
                        {order.trackingNumber ? (
                          <p>
                            <strong>{order.carrier || "Carrier"}</strong> · {order.trackingNumber}
                          </p>
                        ) : (
                          <p>Tracking will appear once the order ships.</p>
                        )}
                        {order.expectedDelivery && (
                          <p className="bd-order-card__muted">
                            Expected delivery {formatDate(order.expectedDelivery)}
                          </p>
                        )}
                      </div>
                      <div>
                        <span className="bd-order-card__label"><MapPinIcon /> Ship to</span>
                        <p>{order.shippingAddress}</p>
                        <p className="bd-order-card__muted">
                          {order.buyerName}
                          {order.buyerPhone ? ` · ${order.buyerPhone}` : ""}
                        </p>
                      </div>
                      {order.notes && (
                        <div>
                          <span className="bd-order-card__label"><CalendarIcon /> Order note</span>
                          <p>{order.notes}</p>
                        </div>
                      )}
                    </div>

                    <div className="bd-timeline">
                      <span className="bd-order-card__label">Order timeline</span>
                      <ol>
                        {events.map((event) => (
                          <li key={event.id}>
                            <span className="bd-timeline__dot" aria-hidden="true" />
                            <div>
                              <strong>{event.label}</strong>
                              <small>{formatDateTime(event.at)}</small>
                              {event.note && <p>{event.note}</p>}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="bd-order-card__links">
                      <Link to={`/suppliers/${order.supplier.slug}`} className="bd-link">
                        Supplier profile <ArrowUpRight className="icon-14" />
                      </Link>
                      <Link
                        to={`/products/all?q=${encodeURIComponent(order.partNumber || order.productName)}`}
                        className="bd-link"
                      >
                        Find part again <ArrowUpRight className="icon-14" />
                      </Link>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <BuyerEmptyState
          icon={<OrdersIcon />}
          title={orders.length ? "No orders match that view" : "No orders yet"}
          description={
            orders.length
              ? "Try another tab or clear the search to see all orders."
              : "Orders placed from accepted quotes will appear here with full tracking."
          }
          action={
            orders.length ? (
              <button
                type="button"
                className="bd-btn bd-btn--primary bd-btn--sm"
                onClick={() => {
                  setTab("ALL");
                  setQuery("");
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link to="/account/quotations" className="bd-btn bd-btn--primary bd-btn--sm">
                Review accepted quotes <ArrowRight className="icon-14" />
              </Link>
            )
          }
        />
      )}
    </div>
  );
}
