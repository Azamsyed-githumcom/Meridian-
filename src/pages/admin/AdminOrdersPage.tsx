import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiError } from "@/utils/api.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { Modal, Toast } from "@/components/dashboard/DashboardUI.js";
import { OrdersIcon, PackageIcon, SearchIcon } from "@/components/Icons.js";
import { formatDate, formatPrice } from "@/utils/utils.js";
import type { AdminOrder, OrderStatus, PaymentStatus } from "@/utils/types.js";

type Response = { orders: AdminOrder[]; counts: Record<string, number>; summary?: { totalValue: number; totalOrders: number } };
const ORDER_STATUSES: Array<OrderStatus | "ALL"> = ["ALL", "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
const PAYMENT_STATUSES: Array<PaymentStatus | "ALL"> = ["ALL", "UNPAID", "PAID", "REFUNDED"];

export function AdminOrdersPage() {
  const [data, setData] = useState<Response | null>(null);
  const [status, setStatus] = useState<OrderStatus | "ALL">("ALL");
  const [payment, setPayment] = useState<PaymentStatus | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<AdminOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    const qs = new URLSearchParams();
    if (status !== "ALL") qs.set("status", status);
    if (payment !== "ALL") qs.set("paymentStatus", payment);
    api.get<Response>(`/admin/orders${qs.toString() ? `?${qs}` : ""}`).then(setData).catch((err) => setError(err instanceof ApiError ? err.message : "Could not load orders."));
  }, [status, payment]);
  useEffect(load, [load]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 3000); return () => window.clearTimeout(t); }, [toast]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data?.orders ?? [];
    if (!q) return list;
    return list.filter((o) => [o.orderNumber, o.productName, o.buyerName, o.buyerCompany, o.supplier?.companyName, o.supplierName].some((v) => (v ?? "").toLowerCase().includes(q)));
  }, [data, query]);

  const save = async (patch: { status?: OrderStatus; paymentStatus?: PaymentStatus }) => {
    if (!active) return;
    setBusy(true);
    try {
      const res = patch.status
        ? await api.patch<{ order: AdminOrder; message?: string }>(`/admin/orders/${active.id}/status`, { status: patch.status })
        : await api.patch<{ order: AdminOrder; message?: string }>(`/admin/orders/${active.id}/payment`, { paymentStatus: patch.paymentStatus });
      setActive(res.order);
      setData((curr) => curr ? { ...curr, orders: curr.orders.map((o) => o.id === res.order.id ? res.order : o) } : curr);
      setToast({ message: res.message ?? "Order updated.", tone: "success" });
      load();
    } catch (err) { setToast({ message: err instanceof ApiError ? err.message : "Could not update order.", tone: "error" }); }
    finally { setBusy(false); }
  };

  return (
    <div className="ad-page">
      <section className="ad-hero">
        <div className="ad-hero-copy">
          <span className="ad-hero-kicker"><span className="ad-hero-pulse" />Commerce<span className="ad-hero-sep">/</span>Orders</span>
          <h1>Orders <em>command view.</em></h1>
          <p>Monitor orders across buyers and suppliers, track payment and fulfillment progress, and intervene when needed.</p>
        </div>
        <div className="ad-hero-panel">
          <div className="ad-hero-panel-head"><span>Order summary</span><small>{data?.summary?.totalOrders ?? data?.orders?.length ?? 0} orders</small></div>
          <div className="ad-op-list">
            {[["Total value", formatPrice(data?.summary?.totalValue ?? data?.orders?.reduce((s, o) => s + o.total, 0) ?? 0)], ["Pending", String(data?.counts?.PENDING ?? 0)], ["Delivered", String(data?.counts?.DELIVERED ?? 0)]].map(([label, value]) => (
              <div className="ad-op" key={String(label)}><span className="ad-op-icon is-green"><OrdersIcon className="ad-icon" /></span><span className="ad-op-copy"><strong>{label}</strong><small>Platform orders</small></span><span className="ad-op-value" style={{ fontSize: String(value).length > 8 ? 16 : undefined }}>{value}</span></div>
            ))}
          </div>
        </div>
      </section>

      <section className="ad-card">
        <div className="ad-card-head ad-card-head-center">
          <div><h2>All orders</h2><p>Search and filter by fulfillment and payment state.</p></div>
          <label className="sd-search"><SearchIcon className="sd-icon" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search order, buyer, supplier..." /></label>
        </div>
        <div className="ad-order-filters">
          <div className="ad-filter-row">
            <span className="ad-filter-label" id="admin-order-status-label">Order status</span>
            <div className="ad-filter-options" role="group" aria-labelledby="admin-order-status-label">
              {ORDER_STATUSES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`ad-filter-chip${status === item ? " is-active" : ""}`}
                  aria-pressed={status === item}
                  onClick={() => setStatus(item)}
                >
                  {item === "ALL" ? "All" : item.charAt(0) + item.slice(1).toLowerCase()}
                  {data && <span>{data.counts[item] ?? 0}</span>}
                </button>
              ))}
            </div>
          </div>
          <div className="ad-filter-row">
            <span className="ad-filter-label" id="admin-payment-status-label">Payment</span>
            <div className="ad-filter-options" role="group" aria-labelledby="admin-payment-status-label">
              {PAYMENT_STATUSES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`ad-filter-chip${payment === item ? " is-active" : ""}`}
                  aria-pressed={payment === item}
                  onClick={() => setPayment(item)}
                >
                  {item === "ALL" ? "All payments" : item.charAt(0) + item.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
        {error && <div className="ad-error" role="alert"><span>{error}</span><button type="button" className="ad-btn ad-btn-sm" onClick={load}>Retry</button></div>}
        {!data ? <div className="sd-skeleton-list" aria-busy="true"><div className="sd-skeleton sd-skeleton-line" /><div className="sd-skeleton sd-skeleton-line" /></div>
          : rows.length ? <div className="ad-table-wrap"><table className="ad-table"><thead><tr><th>Order</th><th>Product</th><th>Buyer</th><th>Supplier</th><th>Total</th><th>Payment</th><th>Status</th><th /></tr></thead><tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td><strong className="ad-mono">{o.orderNumber}</strong><div className="ad-cell-sub">{formatDate(o.placedAt)}</div></td>
                <td>
                  <div className="ad-product">
                    <span className="ad-thumb">{o.productImage ? <img src={o.productImage} alt="" loading="lazy" /> : <PackageIcon className="ad-icon" />}</span>
                    <span className="ad-product-copy">
                      <strong>{o.productName}</strong>
                      <small>{o.partNumber ? `Part ${o.partNumber} \u00b7 ` : ""}{o.quantity} unit{o.quantity === 1 ? "" : "s"}</small>
                    </span>
                  </div>
                </td>
                <td><strong>{o.buyerCompany || o.buyerName}</strong><div className="ad-cell-sub">{o.buyerEmail}</div></td>
                <td>{o.supplier?.companyName ?? o.supplierCompany ?? o.supplierName ?? "\u2014"}</td>
                <td><strong>{formatPrice(o.total)}</strong></td>
                <td><StatusBadge status={o.paymentStatus} /></td>
                <td><StatusBadge status={o.status} /></td>
                <td><button type="button" className="ad-btn ad-btn-sm" onClick={() => setActive(o)}>Manage</button></td>
              </tr>
            ))}
          </tbody></table></div>
          : <div className="ad-empty"><span className="ad-empty-icon"><OrdersIcon className="ad-icon-lg" /></span><strong>No orders found</strong><p>Orders will appear here as buyers place them.</p></div>}
      </section>

      <Modal open={!!active} title={active ? `Order ${active.orderNumber}` : "Order"} onClose={() => busy ? undefined : setActive(null)} size="lg" footer={<button type="button" className="sd-btn sd-btn-ghost" onClick={() => setActive(null)}>Close</button>}>
        {active && (
          <div className="ad-detail-stack">
            <div className="ad-detail-product">
              <span className="ad-detail-product-media">
                {active.productImage ? <img src={active.productImage} alt="" /> : <PackageIcon className="ad-icon-lg" />}
              </span>
              <div className="ad-detail-product-copy">
                <span className="ad-detail-label">Order item</span>
                <strong>{active.productName}</strong>
                <span>
                  {active.partNumber ? `Part ${active.partNumber} \u00b7 ` : ""}
                  {active.quantity} unit{active.quantity === 1 ? "" : "s"} \u00b7 {formatPrice(active.unitPrice)} each
                </span>
              </div>
              <div className="ad-detail-product-total">
                <span>Order total</span>
                <strong>{formatPrice(active.total)}</strong>
              </div>
            </div>
            <div className="ad-detail-grid">
              {[
                ["Buyer", active.buyerCompany || active.buyerName],
                ["Email", active.buyerEmail],
                ["Supplier", active.supplier?.companyName ?? active.supplierCompany ?? "\u2014"],
                ["Quantity", String(active.quantity)],
                ["Payment", active.paymentStatus],
                ["Placed", formatDate(active.placedAt)],
                ["Expected delivery", active.expectedDelivery ? formatDate(active.expectedDelivery) : "\u2014"],
                ["Order status", active.status],
              ].map(([l, v]) => (
                <div className="ad-detail-item" key={l}>
                  <span>{l}</span>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            <div className="ad-detail-grid ad-detail-grid-tight">
              <label className="sd-field"><span>Order status</span><select className="sd-select" value={active.status} disabled={busy} onChange={(e) => save({ status: e.target.value as OrderStatus })}>{ORDER_STATUSES.filter((s) => s !== "ALL").map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
              <label className="sd-field"><span>Payment status</span><select className="sd-select" value={active.paymentStatus} disabled={busy} onChange={(e) => save({ paymentStatus: e.target.value as PaymentStatus })}>{PAYMENT_STATUSES.filter((s) => s !== "ALL").map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
            </div>
            <div className="ad-detail-block">
              <span className="ad-detail-label">Shipping</span>
              <p>{active.shippingAddress || "No shipping address."}</p>
              {active.trackingNumber && <div className="ad-detail-meta">Tracking: {active.carrier ? `${active.carrier} - ` : ""}{active.trackingNumber}</div>}
              {active.notes && <div className="ad-detail-meta">Notes: {active.notes}</div>}
            </div>
            {active.events?.length ? (
              <div>
                <h3 className="ad-detail-heading">Timeline <small>{active.events.length} events</small></h3>
                <div className="ad-detail-block">
                  {active.events.map((ev) => (
                    <div className="ad-order-event" key={ev.id}>
                      <span>
                        <strong>{ev.label}</strong>
                        {ev.note ? <small>{ev.note}</small> : null}
                      </span>
                      <time>{formatDate(ev.at)}</time>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </Modal>
      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />}
    </div>
  );
}
