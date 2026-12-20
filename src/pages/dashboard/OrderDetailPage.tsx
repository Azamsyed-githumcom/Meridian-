import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { ErrorBanner, PageHeader, Toast } from "@/components/dashboard/DashboardUI.js";
import { ArrowLeft, OrdersIcon, PackageIcon, TruckIcon } from "@/components/Icons.js";
import { formatDateTime, formatPrice } from "@/utils/utils.js";
import type { OrderStatus, SupplierOrder } from "@/utils/types.js";

const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: ["PENDING"],
};

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<SupplierOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [nextStatus, setNextStatus] = useState<OrderStatus | "">("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [carrier, setCarrier] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    setError(null);
    api
      .get<{ order: SupplierOrder }>(`/dashboard/orders/${id}`)
      .then((res) => {
        setOrder(res.order);
        setTrackingNumber(res.order.trackingNumber ?? "");
        setCarrier(res.order.carrier ?? "");
        const options = NEXT_STATUS[res.order.status];
        setNextStatus(options[0] ?? "");
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setError("Couldn't load this order. Please try again.");
      });
  }, [id]);

  useEffect(load, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !nextStatus) return;
    setSaving(true);
    try {
      const res = await api.patch<{ order: SupplierOrder; message: string }>(`/dashboard/orders/${order.id}/status`, {
        status: nextStatus,
        note: note.trim() || undefined,
        trackingNumber: trackingNumber.trim() || undefined,
        carrier: carrier.trim() || undefined,
      });
      setOrder(res.order);
      setNote("");
      setTrackingNumber(res.order.trackingNumber ?? "");
      setCarrier(res.order.carrier ?? "");
      setNextStatus(NEXT_STATUS[res.order.status][0] ?? "");
      setToast({ message: res.message || "Order status updated.", tone: "success" });
      window.dispatchEvent(new Event("sd:nav-refresh"));
    } catch (err) {
      setToast({ message: err instanceof ApiError ? err.message : "Could not update order status.", tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  if (notFound) {
    return (
      <div className="sd-page">
        <div className="sd-card">
          <div className="sd-empty">
            <div className="sd-empty-icon"><OrdersIcon className="sd-icon-xl" /></div>
            <h3>Order not found.</h3>
            <p>This order may belong to another supplier or has been removed.</p>
            <div className="sd-empty-action">
              <Link to="/dashboard/orders" className="sd-btn sd-btn-primary">Back to orders</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!order) {
    return (
      <div className="sd-page">
        <div className="sd-skeleton-list"><div className="sd-skeleton sd-skeleton-hero" /><div className="sd-skeleton sd-skeleton-line" /></div>
      </div>
    );
  }

  const options = NEXT_STATUS[order.status];
  const showTracking = nextStatus === "SHIPPED" || nextStatus === "DELIVERED" || order.status === "SHIPPED";

  return (
    <div className="sd-page">
      <Link to="/dashboard/orders" className="sd-back-link"><ArrowLeft className="sd-icon" /> Back to orders</Link>
      <PageHeader
        title={`Order ${order.orderNumber}`}
        subtitle={`Placed ${formatDateTime(order.placedAt)} · ${order.buyerCompany}`}
        actions={
          <>
            <StatusBadge status={order.status} />
            <StatusBadge status={order.paymentStatus} />
          </>
        }
      />

      <div className="sd-grid sd-grid-order">
        <div className="sd-stack">
          <section className="sd-card">
            <div className="sd-card-head">
              <div><h2>Order items</h2><p>Parts included in this purchase order.</p></div>
            </div>
            <div className="sd-order-item">
              <span className="sd-order-item-thumb">
                {order.productImage ? <img src={order.productImage} alt="" /> : <PackageIcon className="sd-icon-xl" />}
              </span>
              <div className="sd-order-item-main">
                <h3>{order.productName}</h3>
                {order.partNumber && <small>Part no. {order.partNumber}</small>}
                <span>Qty {order.quantity} × {formatPrice(order.unitPrice)}</span>
              </div>
              <strong>{formatPrice(order.total)}</strong>
            </div>
            <dl className="sd-summary-list">
              <div><dt>Subtotal</dt><dd>{formatPrice(order.total)}</dd></div>
              <div><dt>Shipping</dt><dd>Included</dd></div>
              <div className="sd-summary-total"><dt>Order total</dt><dd>{formatPrice(order.total)}</dd></div>
            </dl>
          </section>

          <section className="sd-card">
            <div className="sd-card-head">
              <div><h2>Order timeline</h2><p>Every status change and fulfilment update.</p></div>
            </div>
            <ol className="sd-timeline">
              {[...order.events].reverse().map((event) => (
                <li key={event.id}>
                  <span className="sd-timeline-dot" />
                  <div>
                    <strong>{event.label}</strong>
                    {event.note && <p>{event.note}</p>}
                    <small>{formatDateTime(event.at)}</small>
                  </div>
                </li>
              ))}
            </ol>
            {order.trackingNumber && (
              <div className="sd-tracking-box">
                <TruckIcon className="sd-icon" />
                <div>
                  <small>Tracking</small>
                  <strong>{order.carrier ? `${order.carrier} · ` : ""}{order.trackingNumber}</strong>
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="sd-stack">
          {options.length > 0 ? (
            <section className="sd-card">
              <div className="sd-card-head">
                <div><h2>Update status</h2><p>Move this order to its next stage.</p></div>
              </div>
              <form className="sd-form" onSubmit={handleUpdate}>
                <label className="sd-field">
                  <span>New status</span>
                  <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value as OrderStatus)}>
                    {options.map((option) => (
                      <option key={option} value={option}>
                        {option.charAt(0) + option.slice(1).toLowerCase()}
                      </option>
                    ))}
                  </select>
                </label>
                {showTracking && (
                  <>
                    <label className="sd-field">
                      <span>Carrier</span>
                      <input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="e.g. DHL Freight" />
                    </label>
                    <label className="sd-field">
                      <span>Tracking number</span>
                      <input value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="e.g. 1Z999AA10123456784" />
                    </label>
                  </>
                )}
                <label className="sd-field">
                  <span>Internal / buyer note</span>
                  <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note added to the timeline." />
                </label>
                <button type="submit" className="sd-btn sd-btn-primary wide" disabled={saving || !nextStatus}>
                  {saving ? "Updating…" : "Update order status"}
                </button>
              </form>
            </section>
          ) : (
            <section className="sd-card">
              <div className="sd-card-head"><div><h2>Fulfilment complete</h2></div></div>
              <p className="sd-muted">This order has reached its final status. No further action is required.</p>
            </section>
          )}

          <section className="sd-card">
            <div className="sd-card-head"><div><h2>Buyer</h2></div></div>
            <dl className="sd-detail-list">
              <div><dt>Contact</dt><dd>{order.buyerName}</dd></div>
              <div><dt>Company</dt><dd>{order.buyerCompany}</dd></div>
              <div><dt>Email</dt><dd><a href={`mailto:${order.buyerEmail}`}>{order.buyerEmail}</a></dd></div>
              {order.buyerPhone && <div><dt>Phone</dt><dd><a href={`tel:${order.buyerPhone}`}>{order.buyerPhone}</a></dd></div>}
            </dl>
          </section>

          <section className="sd-card">
            <div className="sd-card-head"><div><h2>Delivery details</h2></div></div>
            <dl className="sd-detail-list">
              <div><dt>Shipping address</dt><dd>{order.shippingAddress}</dd></div>
              <div><dt>Expected delivery</dt><dd>{order.expectedDelivery ? formatDateTime(order.expectedDelivery) : "Not set"}</dd></div>
              {order.deliveredAt && <div><dt>Delivered</dt><dd>{formatDateTime(order.deliveredAt)}</dd></div>}
              {order.notes && <div><dt>Buyer notes</dt><dd>{order.notes}</dd></div>}
            </dl>
          </section>
        </aside>
      </div>

      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />}
    </div>
  );
}
