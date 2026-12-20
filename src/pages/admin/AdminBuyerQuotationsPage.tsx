import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiError } from "@/utils/api.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { Modal, Toast } from "@/components/dashboard/DashboardUI.js";
import {
  CheckCircleIcon,
  ClockIcon,
  EyeIcon,
  MailIcon,
  PackageIcon,
  QuoteIcon,
  SearchIcon,
  XCircleIcon,
} from "@/components/Icons.js";
import { formatDate, formatDateTime, formatPrice } from "@/utils/utils.js";
import type { AdminQuotation, AdminSupplierRecord } from "@/utils/types.js";

type Response = { quotations: AdminQuotation[]; counts: Record<string, number> };
type Tab = "ALL" | "NEW" | "RESPONDED" | "ACCEPTED" | "DECLINED";
type Form = {
  quotedPrice: string;
  quotedLeadTime: string;
  quotedAvailability: string;
  quotedDelivery: string;
  validUntil: string;
  responseMessage: string;
  supplierId: string;
};
type Mode = "view" | "approve" | "reject";

const TABS: Tab[] = ["ALL", "NEW", "RESPONDED", "ACCEPTED", "DECLINED"];
const TAB_LABELS: Record<Tab, string> = {
  ALL: "All",
  NEW: "New",
  RESPONDED: "Responded",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
};
const EMPTY: Form = {
  quotedPrice: "",
  quotedLeadTime: "",
  quotedAvailability: "In stock",
  quotedDelivery: "",
  validUntil: "",
  responseMessage: "",
  supplierId: "",
};

function isAdminApproved(q: AdminQuotation) {
  return q.status === "RESPONDED" && (q.adminDecision === "APPROVED" || q.quotedBy === "ADMIN");
}
function isAdminRejected(q: AdminQuotation) {
  return q.status === "DECLINED" && q.adminDecision === "REJECTED";
}
function isActionable(q: AdminQuotation) {
  return q.status === "NEW" || q.status === "RESPONDED";
}

export function AdminBuyerQuotationsPage() {
  const [status, setStatus] = useState<Tab>("ALL");
  const [data, setData] = useState<Response | null>(null);
  const [suppliers, setSuppliers] = useState<AdminSupplierRecord[]>([]);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<AdminQuotation | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const load = useCallback(() => {
    setError(null);
    api
      .get<Response>(`/admin/buyer-quotations${status !== "ALL" ? `?status=${status}` : ""}`)
      .then(setData)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load buyer quotations."),
      );
  }, [status]);
  useEffect(load, [load]);
  useEffect(() => {
    api
      .get<{ suppliers: AdminSupplierRecord[] }>("/admin/suppliers")
      .then((d) => setSuppliers(d.suppliers))
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data?.quotations ?? [];
    if (!q) return list;
    return list.filter((r) =>
      [
        r.reference,
        r.productName,
        r.partNumber,
        r.buyerName,
        r.buyerCompany,
        r.buyerEmail,
        r.supplier?.companyName,
      ].some((v) => (v ?? "").toLowerCase().includes(q)),
    );
  }, [data, query]);

  const openView = (q: AdminQuotation) => {
    setActive(q);
    setMode("view");
  };
  const openApprove = (q: AdminQuotation) => {
    setActive(q);
    setMode("approve");
    setForm({
      quotedPrice: q.quotedPrice ? String(q.quotedPrice) : "",
      quotedLeadTime: q.quotedLeadTime ?? "",
      quotedAvailability: q.quotedAvailability ?? "In stock",
      quotedDelivery: q.quotedDelivery ?? "",
      validUntil: q.validUntil ? q.validUntil.slice(0, 10) : "",
      responseMessage: q.responseMessage ?? "",
      supplierId: q.supplierId ?? "",
    });
  };
  const openReject = (q: AdminQuotation) => {
    setActive(q);
    setMode("reject");
    setRejectReason(q.rejectionReason ?? "");
  };
  const close = () => {
    if (busy) return;
    setActive(null);
    setMode(null);
  };

  const syncRow = (updated: AdminQuotation) => {
    setData((curr) =>
      curr
        ? {
            ...curr,
            quotations: curr.quotations.map((q) => (q.id === updated.id ? updated : q)),
          }
        : curr,
    );
  };

  const submitApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    if (!active.supplierId && !form.supplierId) {
      setToast({ message: "Select a supplier for this unassigned request.", tone: "error" });
      return;
    }
    setBusy(true);
    try {
      const res = await api.post<{ quotation: AdminQuotation; message?: string }>(
        `/admin/buyer-quotations/${active.id}/approve`,
        form,
      );
      syncRow(res.quotation);
      setActive(null);
      setMode(null);
      setToast({ message: res.message ?? "Quotation approved and sent to the buyer.", tone: "success" });
      window.dispatchEvent(new Event("hi:admin-nav-refresh"));
      load();
    } catch (err) {
      setToast({
        message: err instanceof ApiError ? err.message : "Could not approve quotation.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const submitReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    if (rejectReason.trim().length < 5) {
      setToast({ message: "Enter a rejection reason of at least 5 characters.", tone: "error" });
      return;
    }
    setBusy(true);
    try {
      const res = await api.post<{ quotation: AdminQuotation; message?: string }>(
        `/admin/buyer-quotations/${active.id}/reject`,
        { reason: rejectReason.trim() },
      );
      syncRow(res.quotation);
      setActive(null);
      setMode(null);
      setToast({ message: res.message ?? "Quotation rejected.", tone: "success" });
      window.dispatchEvent(new Event("hi:admin-nav-refresh"));
      load();
    } catch (err) {
      setToast({
        message: err instanceof ApiError ? err.message : "Could not reject quotation.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const approveTotal =
    active && form.quotedPrice && Number(form.quotedPrice) > 0
      ? Number(form.quotedPrice) * Math.max(1, active.quantity)
      : null;

  const modalTitle =
    mode === "approve"
      ? `Approve quotation ${active?.reference ?? ""}`
      : mode === "reject"
        ? `Reject quotation ${active?.reference ?? ""}`
        : active
          ? `Quotation ${active.reference}`
          : "Quotation";

  return (
    <div className="ad-page">
      <section className="ad-hero">
        <div className="ad-hero-copy">
          <span className="ad-hero-kicker">
            <span className="ad-hero-pulse" />Operations<span className="ad-hero-sep">/</span>Buyer
            quotations
          </span>
          <h1>
            Buyer RFQs <em>and approvals.</em>
          </h1>
          <p>
            Review buyer quote requests, inspect full details, and approve with pricing or reject with
            feedback. Approved quotations are sent to the buyer to order or decline.
          </p>
        </div>
        <div className="ad-hero-panel">
          <div className="ad-hero-panel-head">
            <span>RFQ snapshot</span>
            <small>{data?.counts.NEW ?? 0} awaiting action</small>
          </div>
          <div className="ad-op-list">
            {[
              ["New requests", data?.counts.NEW ?? 0],
              ["Approved / responded", data?.counts.RESPONDED ?? 0],
              ["Converted to orders", data?.counts.ACCEPTED ?? 0],
              ["Declined", data?.counts.DECLINED ?? 0],
            ].map(([label, value]) => (
              <div className="ad-op" key={String(label)}>
                <span className="ad-op-icon is-blue">
                  <MailIcon className="ad-icon" />
                </span>
                <span className="ad-op-copy">
                  <strong>{label}</strong>
                  <small>Buyer quote pipeline</small>
                </span>
                <span className="ad-op-value">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="ad-card">
        <div className="ad-card-head ad-card-head-center">
          <div>
            <h2>Buyer quotation requests</h2>
            <p>View details, approve with pricing, or reject a request with feedback.</p>
          </div>
          <label className="sd-search">
            <SearchIcon className="sd-icon" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search buyer, product, reference..."
            />
          </label>
        </div>
        <div className="sd-tabs sd-tabs-wrap ad-tabs">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className={status === tab ? "active" : ""}
              onClick={() => setStatus(tab)}
            >
              {TAB_LABELS[tab]} <span className="sd-tab-count">{data?.counts[tab] ?? 0}</span>
            </button>
          ))}
        </div>
        {error && (
          <div className="ad-error" role="alert">
            <span>{error}</span>
            <button type="button" className="ad-btn ad-btn-sm" onClick={load}>
              Retry
            </button>
          </div>
        )}
        {!data ? (
          <div className="sd-skeleton-list" aria-busy="true">
            <div className="sd-skeleton sd-skeleton-line" />
            <div className="sd-skeleton sd-skeleton-line" />
          </div>
        ) : rows.length ? (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Buyer</th>
                  <th>Product / requirement</th>
                  <th>Supplier</th>
                  <th>Requested</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((q) => (
                  <tr key={q.id}>
                    <td>
                      <strong className="ad-mono">{q.reference}</strong>
                      <div className="ad-cell-sub">{q.partNumber ?? "General request"}</div>
                    </td>
                    <td>
                      <strong>{q.buyerCompany || q.buyerName}</strong>
                      <div className="ad-cell-sub">{q.buyerEmail}</div>
                    </td>
                    <td>
                      <div className="ad-product">
                        <span className="ad-thumb">
                          {q.productImage ? <img src={q.productImage} alt="" loading="lazy" /> : <PackageIcon className="ad-icon" />}
                        </span>
                        <span className="ad-product-copy">
                          <strong>{q.productName}</strong>
                          <small>
                            Qty {q.quantity}
                            {q.partNumber ? ` \u00b7 ${q.partNumber}` : ""}
                            {q.deliveryLocation ? ` \u00b7 ${q.deliveryLocation}` : ""}
                          </small>
                        </span>
                      </div>
                    </td>
                    <td>
                      {q.supplier?.companyName ?? (
                        <span className="ad-unassigned">Unassigned</span>
                      )}
                    </td>
                    <td>{formatDate(q.createdAt)}</td>
                    <td>
                      {isAdminApproved(q) ? (
                        <span className="status-pill status-approved">Admin approved</span>
                      ) : isAdminRejected(q) ? (
                        <span className="status-pill status-rejected">Rejected by admin</span>
                      ) : (
                        <StatusBadge status={q.status} />
                      )}
                    </td>
                    <td>
                      <div className="ad-actions">
                        <button
                          type="button"
                          className="ad-btn ad-btn-sm"
                          onClick={() => openView(q)}
                        >
                          <EyeIcon className="icon-14" /> View
                        </button>
                        {isActionable(q) && (
                          <>
                            <button
                              type="button"
                              className="ad-btn ad-btn-sm ad-btn-primary"
                              onClick={() => openApprove(q)}
                            >
                              <CheckCircleIcon className="icon-14" />{" "}
                              {isAdminApproved(q) ? "Update" : "Approve"}
                            </button>
                            <button
                              type="button"
                              className="ad-btn ad-btn-sm ad-btn-danger-outline"
                              onClick={() => openReject(q)}
                            >
                              <XCircleIcon className="icon-14" /> Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="ad-empty">
            <span className="ad-empty-icon">
              <QuoteIcon className="ad-icon-lg" />
            </span>
            <strong>No buyer quotations found</strong>
            <p>New buyer RFQs will appear here.</p>
          </div>
        )}
      </section>

      <Modal
        open={!!active && !!mode}
        title={modalTitle}
        onClose={close}
        size="lg"
        footer={
          <>
            {mode === "view" && active && isActionable(active) && (
              <>
                <button
                  type="button"
                  className="sd-btn sd-btn-danger-text"
                  onClick={() => openReject(active)}
                  disabled={busy}
                >
                  Reject request
                </button>
                <button
                  type="button"
                  className="sd-btn sd-btn-primary"
                  onClick={() => openApprove(active)}
                  disabled={busy}
                >
                  {isAdminApproved(active) ? "Update approval" : "Approve quotation"}
                </button>
              </>
            )}
            {mode === "view" && (
              <button type="button" className="sd-btn sd-btn-ghost" onClick={close}>
                Close
              </button>
            )}
            {mode === "approve" && (
              <>
                <button type="button" className="sd-btn sd-btn-ghost" onClick={close} disabled={busy}>
                  Cancel
                </button>
                <button
                  type="submit"
                  form="admin-rfq-approve-form"
                  className="sd-btn sd-btn-primary"
                  disabled={busy}
                >
                  {busy ? "Sending approval..." : "Approve & send quote"}
                </button>
              </>
            )}
            {mode === "reject" && (
              <>
                <button type="button" className="sd-btn sd-btn-ghost" onClick={close} disabled={busy}>
                  Cancel
                </button>
                <button
                  type="submit"
                  form="admin-rfq-reject-form"
                  className="sd-btn sd-btn-danger"
                  disabled={busy}
                >
                  {busy ? "Rejecting..." : "Reject quotation"}
                </button>
              </>
            )}
          </>
        }
      >
        {active && mode === "view" && (
          <div className="ad-detail-stack">
            <div className="ad-detail-product">
              <span className="ad-detail-product-media">
                {active.productImage ? <img src={active.productImage} alt="" /> : <PackageIcon className="ad-icon-lg" />}
              </span>
              <div className="ad-detail-product-copy">
                <div className="ad-detail-product-kicker">
                  <span className="ad-detail-label">Buyer quotation</span>
                  <span
                    className={`ad-detail-state ad-detail-state-${
                      isAdminApproved(active) ? "approved" : isAdminRejected(active) ? "declined" : active.status.toLowerCase()
                    }`}
                  >
                    {isAdminApproved(active) ? "Admin approved" : isAdminRejected(active) ? "Rejected by admin" : active.status}
                  </span>
                </div>
                <strong>{active.productName}</strong>
                <span className="ad-detail-product-meta">
                  <span className="ad-mono">{active.reference}</span>
                  {active.partNumber && <span>Part {active.partNumber}</span>}
                  <span>{active.quantity} unit{active.quantity === 1 ? "" : "s"}</span>
                </span>
              </div>
              <div className="ad-detail-product-total" aria-label={active.quotedPrice != null ? "Estimated quotation total" : "Requested quantity"}>
                <span>{active.quotedPrice != null ? "Estimated total" : "Requested"}</span>
                <strong>
                  {active.quotedPrice != null
                    ? formatPrice(active.quotedPrice * Math.max(1, active.quantity))
                    : `${active.quantity} unit${active.quantity === 1 ? "" : "s"}`}
                </strong>
                {active.quotedPrice != null && <small>{formatPrice(active.quotedPrice)} / unit</small>}
              </div>
            </div>

            <section className="ad-detail-section" aria-labelledby="ad-detail-request-heading">
              <div className="ad-detail-section-head">
                <h3 id="ad-detail-request-heading">Request details</h3>
                <span>Submitted {formatDateTime(active.createdAt)}</span>
              </div>
              <div className="ad-detail-grid">
                {[
                  ["Buyer", active.buyerName],
                  ["Company", active.buyerCompany || "\u2014"],
                  ["Email", active.buyerEmail],
                  ["Phone", active.buyerPhone || "\u2014"],
                  ["Delivery location", active.deliveryLocation || "\u2014"],
                  ["Required timeline", active.requiredBy || "\u2014"],
                ].map(([label, value]) => (
                  <div className="ad-detail-item" key={label}>
                    <span>{label}</span>
                    {label === "Email" ? <a href={`mailto:${value}`}>{value}</a> : <strong>{value}</strong>}
                  </div>
                ))}
              </div>
              <div className="ad-detail-block">
                <span className="ad-detail-label">Buyer message</span>
                <p>{active.message || "No message provided."}</p>
              </div>
            </section>

            {active.quotedPrice != null && (
              <section className="ad-detail-block ad-detail-block-accent ad-detail-section" aria-labelledby="ad-detail-response-heading">
                <div className="ad-detail-section-head">
                  <h3 id="ad-detail-response-heading">
                    {isAdminApproved(active) ? "Approved quotation" : "Quotation response"}
                  </h3>
                  {active.respondedAt && (
                    <span>
                      <ClockIcon className="icon-14" /> Sent {formatDateTime(active.respondedAt)}
                      {active.quotedBy === "ADMIN" ? " by administration" : " by supplier"}
                    </span>
                  )}
                </div>
                <div className="ad-detail-price-row">
                  <div><span>Unit price</span><strong>{formatPrice(active.quotedPrice)}</strong></div>
                  <div><span>Estimated total</span><strong>{formatPrice(active.quotedPrice * Math.max(1, active.quantity))}</strong></div>
                </div>
                <div className="ad-detail-grid ad-detail-grid-tight">
                  {[
                    ["Lead time", active.quotedLeadTime || "\u2014"],
                    ["Availability", active.quotedAvailability || "\u2014"],
                    ["Delivery", active.quotedDelivery || "\u2014"],
                    ["Valid until", active.validUntil ? formatDate(active.validUntil) : "\u2014"],
                  ].map(([label, value]) => (
                    <div className="ad-detail-item" key={label}>
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
                {active.responseMessage && <p className="ad-detail-note">{active.responseMessage}</p>}
              </section>
            )}

            {active.rejectionReason && (
              <div className="ad-detail-block ad-detail-block-danger">
                <span className="ad-detail-label">Rejection reason</span>
                <p>{active.rejectionReason}</p>
              </div>
            )}

            <div className="ad-detail-assignment">
              <span className="ad-detail-label">Assigned supplier</span>
              <strong>{active.supplier?.companyName ?? "No supplier assigned"}</strong>
              <span>
                {active.supplier
                  ? active.supplier.verified ? "Verified supplier" : "Supplier assigned"
                  : "Assign one when approving this quotation."}
              </span>
            </div>
          </div>
        )}

        {active && mode === "approve" && (
          <form id="admin-rfq-approve-form" className="sd-form sd-form-grid" onSubmit={submitApprove}>
            <div className="sd-rfq-context">
              <span className="sd-rfq-context-media">
                {active.productImage ? <img src={active.productImage} alt="" /> : <PackageIcon className="sd-icon" />}
              </span>
              <div className="sd-rfq-context-copy">
                <strong>{active.productName}</strong>
                <span>
                  {active.buyerCompany || active.buyerName} &middot; {active.quantity} unit
                  {active.quantity === 1 ? "" : "s"}
                  {active.deliveryLocation ? ` \u00b7 ${active.deliveryLocation}` : ""}
                </span>
                <p>{active.message}</p>
              </div>
            </div>

            {!active.supplierId && (
              <label className="sd-field sd-field-full">
                <span>Assign supplier *</span>
                <select
                  className="sd-select"
                  value={form.supplierId}
                  onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                  required
                >
                  <option value="">Select supplier</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.supplierProfile?.companyName ?? s.company ?? s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="sd-field">
              <span>Unit price (CAD) *</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.quotedPrice}
                onChange={(e) => setForm({ ...form, quotedPrice: e.target.value })}
                placeholder="0.00"
                required
              />
            </label>
            <label className="sd-field">
              <span>Lead time *</span>
              <input
                value={form.quotedLeadTime}
                onChange={(e) => setForm({ ...form, quotedLeadTime: e.target.value })}
                placeholder="e.g. 10-14 days"
                required
              />
            </label>
            <label className="sd-field">
              <span>Availability *</span>
              <select
                className="sd-select"
                value={form.quotedAvailability}
                onChange={(e) => setForm({ ...form, quotedAvailability: e.target.value })}
              >
                <option value="In stock">In stock</option>
                <option value="Limited stock">Limited stock</option>
                <option value="Available on request">Available on request</option>
              </select>
            </label>
            <label className="sd-field">
              <span>Valid until</span>
              <input
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
              />
            </label>
            <label className="sd-field sd-field-full">
              <span>Delivery details</span>
              <input
                value={form.quotedDelivery}
                onChange={(e) => setForm({ ...form, quotedDelivery: e.target.value })}
                placeholder="Shipping method, delivery window, pickup details..."
              />
            </label>
            <label className="sd-field sd-field-full">
              <span>Response message</span>
              <textarea
                rows={4}
                value={form.responseMessage}
                onChange={(e) => setForm({ ...form, responseMessage: e.target.value })}
                placeholder="Pricing notes, payment terms, warranty, or next steps..."
              />
            </label>

            <div className="sd-field-full ad-approve-summary">
              <div>
                <span>Buyer sees</span>
                <strong>
                  {approveTotal != null
                    ? `${formatPrice(Number(form.quotedPrice))} / unit \u00b7 ${formatPrice(approveTotal)} estimated total`
                    : "Approved quotation with your pricing and delivery details"}
                </strong>
              </div>
              <p>
                Approving notifies the buyer. They can then place the order, which creates an order in
                your Orders section, or decline the quotation.
              </p>
            </div>
          </form>
        )}

        {active && mode === "reject" && (
          <form id="admin-rfq-reject-form" className="sd-form" onSubmit={submitReject}>
            <div className="sd-rfq-context ad-reject-context">
              <span className="sd-rfq-context-media">
                {active.productImage ? <img src={active.productImage} alt="" /> : <PackageIcon className="sd-icon" />}
              </span>
              <div className="sd-rfq-context-copy">
                <strong>{active.productName}</strong>
                <span>
                  {active.buyerCompany || active.buyerName} &middot; {active.reference}
                </span>
                <p>{active.message}</p>
              </div>
            </div>
            <label className="sd-field sd-field-full">
              <span>Rejection reason *</span>
              <textarea
                rows={5}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain why this request cannot be quoted or what the buyer should change..."
                required
              />
              <small className="ad-field-hint">
                This reason is shown to the buyer. Minimum 5 characters.
              </small>
            </label>
            <div className="ad-reject-note">
              Rejecting closes this RFQ, notifies the buyer and supplier, and moves it to the Declined
              tab.
            </div>
          </form>
        )}
      </Modal>
      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />}
    </div>
  );
}
