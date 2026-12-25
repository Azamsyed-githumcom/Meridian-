import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { useSupplierQuotationsInfinite } from "@/hooks/queries.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { DashboardSkeleton, EmptyState, ErrorBanner, Modal, PageHeader, Toast } from "@/components/dashboard/DashboardUI.js";
import { ArrowUpRight, CheckCircleIcon, ChevronDown, ClockIcon, PackageIcon, QuoteIcon, SendIcon, XCircleIcon } from "@/components/Icons.js";
import { formatDate, formatDateTime, formatPrice } from "@/utils/utils.js";
import type { SupplierQuotation } from "@/utils/types.js";

const TABS = [
  { value: "ALL", label: "All RFQs" },
  { value: "NEW", label: "Needs response" },
  { value: "RESPONDED", label: "Responded" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "DECLINED", label: "Declined" },
];

type ResponseForm = {
  quotedPrice: string;
  quotedLeadTime: string;
  quotedAvailability: string;
  validUntil: string;
  responseMessage: string;
};

const EMPTY_FORM: ResponseForm = {
  quotedPrice: "",
  quotedLeadTime: "",
  quotedAvailability: "In stock",
  validUntil: "",
  responseMessage: "",
};

export function QuotationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("ALL");
  const [active, setActive] = useState<SupplierQuotation | null>(null);
  const [form, setForm] = useState<ResponseForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  const toggleDetails = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const {
    data,
    error,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useSupplierQuotationsInfinite({ status });
  const firstPage = data?.pages[0];
  const visible = useMemo(() => data?.pages.flatMap((page) => page.quotations) ?? [], [data]);
  const errorMessage = isError
    ? error instanceof ApiError ? error.message : "Couldn't load quotations. Please try again."
    : null;

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const openResponse = (quotation: SupplierQuotation) => {
    setActive(quotation);
    setErrors({});
    setForm({
      quotedPrice: quotation.quotedPrice ? String(quotation.quotedPrice) : "",
      quotedLeadTime: quotation.quotedLeadTime ?? "",
      quotedAvailability: quotation.quotedAvailability ?? "In stock",
      validUntil: quotation.validUntil ? quotation.validUntil.slice(0, 10) : "",
      responseMessage: quotation.responseMessage ?? "",
    });
  };

  const submitResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setSaving(true);
    setErrors({});
    try {
      const res = await api.post<{ quotation: SupplierQuotation; message: string }>(
        `/dashboard/quotations/${active.id}/respond`,
        form,
      );
      setActive(null);
      setToast({ message: res.message || "Quotation response sent.", tone: "success" });
      await queryClient.invalidateQueries({ queryKey: ["supplier", user?.id] });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.errors ?? {});
        setToast({ message: err.message, tone: "error" });
      } else {
        setToast({ message: "Could not send the quotation.", tone: "error" });
      }
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (quotation: SupplierQuotation, next: "ACCEPTED" | "DECLINED") => {
    setUpdatingId(quotation.id);
    try {
      const res = await api.patch<{ quotation: SupplierQuotation; message: string }>(
        `/dashboard/quotations/${quotation.id}/status`,
        { status: next },
      );
      if (active?.id === quotation.id) setActive(res.quotation);
      setToast({ message: `Quotation marked ${next.toLowerCase()}.`, tone: "success" });
      await queryClient.invalidateQueries({ queryKey: ["supplier", user?.id] });
    } catch (err) {
      setToast({ message: err instanceof ApiError ? err.message : "Could not update quotation status.", tone: "error" });
    } finally {
      setUpdatingId(null);
    }
  };

  const newCount = firstPage?.counts.NEW ?? 0;

  return (
    <div className="sd-page">
      <PageHeader
        title="Quotations / RFQs"
        subtitle="Respond to buyer requests for quotation with pricing, availability, and lead times."
      />

      {newCount > 0 && (
        <div className="sd-alert sd-alert-warning">
          <ClockIcon className="sd-icon" />
          <span>{newCount} RFQ{newCount === 1 ? " is" : "s are"} waiting for your response.</span>
        </div>
      )}

      <div className="sd-card sd-toolbar-card">
        <div className="sd-tabs sd-tabs-wrap">
          {TABS.map((tab) => (
            <button key={tab.value} type="button" className={status === tab.value ? "active" : ""} onClick={() => setStatus(tab.value)}>
              {tab.label}
              {firstPage && <span className="sd-tab-count">{firstPage.counts[tab.value] ?? 0}</span>}
            </button>
          ))}
        </div>
      </div>

      {errorMessage ? (
        <ErrorBanner message={errorMessage} onRetry={() => void refetch()} />
      ) : !data ? (
        <DashboardSkeleton rows={3} />
      ) : visible.length ? (
        <>
        <div className="sd-rfq-list">
          {visible.map((q) => {
            const detailsOpen = expanded.has(q.id);
            return (
            <article className={`sd-card sd-rfq-card ${q.status === "NEW" ? "is-new" : ""}`} key={q.id}>
              <div className="sd-rfq-head">
                <div className="sd-rfq-title">
                  <span className="sd-rfq-media">
                    {q.productImage ? <img src={q.productImage} alt="" loading="lazy" /> : <PackageIcon className="sd-icon" />}
                  </span>
                  <div>
                    <div className="sd-rfq-ref">
                      <span>{q.reference}</span>
                      <StatusBadge status={q.status} />
                    </div>
                    <h2>{q.productName}</h2>
                    <p>
                      {q.buyerCompany} &middot; {q.buyerName} &middot; {q.quantity} unit{q.quantity === 1 ? "" : "s"}
                      {q.partNumber ? ` \u00b7 Part ${q.partNumber}` : ""}
                    </p>
                  </div>
                </div>
                <div className="sd-rfq-actions">
                  {q.status === "NEW" || q.status === "RESPONDED" ? (
                    <button type="button" className="sd-btn sd-btn-primary sd-btn-sm" onClick={() => openResponse(q)}>
                      {q.status === "NEW" ? "Respond to RFQ" : "Update response"} <ArrowUpRight className="sd-icon" />
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="sd-rfq-compact">
                <p>{q.message}</p>
                <div className="sd-rfq-compact-foot">
                  <span>
                    {q.status === "NEW"
                      ? "Awaiting your quotation"
                      : q.quotedPrice != null
                        ? `${formatPrice(q.quotedPrice)} per unit`
                        : "Response sent"}
                  </span>
                  <button
                    type="button"
                    className="sd-rfq-toggle"
                    aria-expanded={detailsOpen}
                    aria-controls={`rfq-details-${q.id}`}
                    onClick={() => toggleDetails(q.id)}
                  >
                    {detailsOpen ? "Hide details" : "View details"}
                    <ChevronDown className={detailsOpen ? "is-open" : ""} />
                  </button>
                </div>
              </div>

              <div className="sd-rfq-body" id={`rfq-details-${q.id}`} hidden={!detailsOpen}>
                <div className="sd-rfq-message">
                  <span className="sd-kicker">Buyer request</span>
                  <p>{q.message}</p>
                  <dl className="sd-rfq-meta">
                    <div><dt>Received</dt><dd>{formatDate(q.createdAt)}</dd></div>
                    {q.deliveryLocation && <div><dt>Delivery</dt><dd>{q.deliveryLocation}</dd></div>}
                    {q.requiredBy && <div><dt>Required timeline</dt><dd>{q.requiredBy}</dd></div>}
                    <div><dt>Contact</dt><dd><a href={`mailto:${q.buyerEmail}`}>{q.buyerEmail}</a></dd></div>
                    {q.buyerPhone && <div><dt>Phone</dt><dd>{q.buyerPhone}</dd></div>}
                  </dl>
                </div>

                {q.status !== "NEW" && q.quotedPrice != null ? (
                  <div className="sd-rfq-quote">
                    <span className="sd-kicker">Your quotation</span>
                    <strong className="sd-rfq-price">{formatPrice(q.quotedPrice)} <small>/ unit</small></strong>
                    <dl className="sd-rfq-meta">
                      <div><dt>Lead time</dt><dd>{q.quotedLeadTime}</dd></div>
                      <div><dt>Availability</dt><dd>{q.quotedAvailability}</dd></div>
                      <div><dt>Estimated total</dt><dd>{formatPrice(q.quotedPrice * Math.max(1, q.quantity))}</dd></div>
                      <div><dt>Valid until</dt><dd>{q.validUntil ? formatDate(q.validUntil) : "—"}</dd></div>
                      <div><dt>Sent</dt><dd>{q.respondedAt ? formatDateTime(q.respondedAt) : "—"}</dd></div>
                      {q.quotedDelivery && <div><dt>Delivery details</dt><dd>{q.quotedDelivery}</dd></div>}
                    </dl>
                    {q.responseMessage && <p className="sd-rfq-response">{q.responseMessage}</p>}
                    {q.status === "RESPONDED" && (
                      <div className="sd-rfq-decision">
                        <button
                          type="button"
                          className="sd-btn sd-btn-ghost sd-btn-sm"
                          disabled={updatingId === q.id}
                          onClick={() => updateStatus(q, "ACCEPTED")}
                        >
                          <CheckCircleIcon className="sd-icon" /> Mark accepted
                        </button>
                        <button
                          type="button"
                          className="sd-btn sd-btn-ghost sd-btn-sm sd-btn-danger-text"
                          disabled={updatingId === q.id}
                          onClick={() => updateStatus(q, "DECLINED")}
                        >
                          <XCircleIcon className="sd-icon" /> Decline
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="sd-rfq-quote sd-rfq-quote-pending">
                    <span className="sd-kicker">Your quotation</span>
                    <strong>Awaiting your response</strong>
                    <p>Send pricing and availability to keep this opportunity moving.</p>
                    {q.status === "NEW" && (
                      <button type="button" className="sd-btn sd-btn-primary sd-btn-sm" onClick={() => openResponse(q)}>
                        <SendIcon className="sd-icon" /> Prepare quotation
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
            );
          })}
        </div>
        {hasNextPage && (
          <div className="sd-load-more">
            <button
              type="button"
              className="sd-btn sd-btn-ghost"
              onClick={() => void fetchNextPage()}
              disabled={isFetchingNextPage}
              aria-busy={isFetchingNextPage}
            >
              {isFetchingNextPage ? "Loading more quotations…" : "Load more quotations"}
            </button>
          </div>
        )}
        </>
      ) : (
        <div className="sd-card">
          <EmptyState
            icon={<QuoteIcon className="sd-icon-xl" />}
            title={status === "ALL" ? "No quotation requests yet." : "No RFQs in this view."}
            description="When buyers request a quote for your products, their RFQs appear here."
          />
        </div>
      )}

      <Modal
        open={active !== null}
        title={active ? `Respond to ${active.reference}` : "Respond to RFQ"}
        onClose={() => (saving ? undefined : setActive(null))}
        size="lg"
        footer={
          <>
            <button type="button" className="sd-btn sd-btn-ghost" onClick={() => setActive(null)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="rfq-response-form" className="sd-btn sd-btn-primary" disabled={saving}>
              {saving ? "Sending…" : "Send quotation"}
            </button>
          </>
        }
      >
        {active && (
          <form id="rfq-response-form" className="sd-form sd-form-grid" onSubmit={submitResponse}>
            <div className="sd-rfq-context">
              <span className="sd-rfq-context-media">
                {active.productImage ? <img src={active.productImage} alt="" /> : <PackageIcon className="sd-icon" />}
              </span>
              <div className="sd-rfq-context-copy">
                <strong>{active.productName}</strong>
                <span>{active.buyerCompany} &middot; {active.quantity} unit{active.quantity === 1 ? "" : "s"}</span>
                <p>{active.message}</p>
              </div>
            </div>
            <label className="sd-field">
              <span>Unit price (CAD) *</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.quotedPrice}
                onChange={(e) => setForm({ ...form, quotedPrice: e.target.value })}
                required
              />
              {errors.quotedPrice && <small className="sd-field-error">{errors.quotedPrice[0]}</small>}
            </label>
            <label className="sd-field">
              <span>Lead time *</span>
              <input
                value={form.quotedLeadTime}
                onChange={(e) => setForm({ ...form, quotedLeadTime: e.target.value })}
                placeholder="e.g. 10–14 days"
                required
              />
              {errors.quotedLeadTime && <small className="sd-field-error">{errors.quotedLeadTime[0]}</small>}
            </label>
            <label className="sd-field">
              <span>Availability *</span>
              <select
                value={form.quotedAvailability}
                onChange={(e) => setForm({ ...form, quotedAvailability: e.target.value })}
              >
                <option value="In stock">In stock</option>
                <option value="Limited stock">Limited stock</option>
                <option value="Available on request">Available on request</option>
              </select>
              {errors.quotedAvailability && <small className="sd-field-error">{errors.quotedAvailability[0]}</small>}
            </label>
            <label className="sd-field">
              <span>Quote valid until</span>
              <input
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
              />
            </label>
            <label className="sd-field sd-field-full">
              <span>Response message</span>
              <textarea
                rows={4}
                value={form.responseMessage}
                onChange={(e) => setForm({ ...form, responseMessage: e.target.value })}
                placeholder="Add notes about shipping, warranty, conditioning, or payment terms."
              />
            </label>
          </form>
        )}
      </Modal>

      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />}
    </div>
  );
}
