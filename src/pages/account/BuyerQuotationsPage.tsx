import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { BuyerEmptyState, BuyerLoading, BuyerPageHeader, BuyerPill } from "@/components/buyer/BuyerUI.js";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircleIcon,
  ChevronDown,
  ClockIcon,
  PackageIcon,
  SendIcon,
  ShieldCheck,
  XCircleIcon,
} from "@/components/Icons.js";
import { formatDate, formatDateTime, formatPrice, quotationLeadStatusLabel } from "@/utils/utils.js";
import type { BuyerQuotation, QuotationItem, QuotationLeadStatus } from "@/utils/types.js";

const tabs = ["ALL", "IN_REVIEW", "PRICING_READY", "SENT", "ORDERED", "CLOSED"] as const;
type Tab = (typeof tabs)[number];

const tabLabels: Record<Tab, string> = {
  ALL: "All requests",
  IN_REVIEW: "In review",
  PRICING_READY: "Pricing ready",
  SENT: "Sent to me",
  ORDERED: "Ordered",
  CLOSED: "Closed",
};

const QUOTATION_STATUS_TONE: Record<QuotationLeadStatus, string> = {
  NEW_REQUEST: "new",
  UNDER_REVIEW: "pending",
  PRICING_PREPARED: "responded",
  SENT_TO_CUSTOMER: "accepted",
  FOLLOW_UP_REQUIRED: "processing",
  CLOSED: "closed",
};

const QUOTATION_STATUS_CLASS: Record<QuotationLeadStatus, string> = {
  NEW_REQUEST: "new",
  UNDER_REVIEW: "new",
  PRICING_PREPARED: "responded",
  SENT_TO_CUSTOMER: "accepted",
  FOLLOW_UP_REQUIRED: "responded",
  CLOSED: "declined",
};

function statusOf(quote: BuyerQuotation): QuotationLeadStatus {
  return quote.leadStatus ?? "NEW_REQUEST";
}

function bucketOf(quote: BuyerQuotation): Tab {
  if (quote.status === "ACCEPTED") return "ORDERED";
  if (quote.status === "DECLINED" || quote.status === "EXPIRED") return "CLOSED";
  const status = statusOf(quote);
  if (status === "NEW_REQUEST" || status === "UNDER_REVIEW") return "IN_REVIEW";
  if (status === "PRICING_PREPARED") return "PRICING_READY";
  if (status === "SENT_TO_CUSTOMER" || status === "FOLLOW_UP_REQUIRED") return "SENT";
  return "CLOSED";
}

function displayStatusOf(quote: BuyerQuotation) {
  if (quote.status === "ACCEPTED") return { tone: "accepted", label: "Ordered" };
  if (quote.status === "DECLINED") return { tone: "declined", label: "Declined" };
  if (quote.status === "EXPIRED") return { tone: "expired", label: "Expired" };
  const status = statusOf(quote);
  return { tone: QUOTATION_STATUS_TONE[status], label: quotationLeadStatusLabel[status] };
}

function cardToneOf(quote: BuyerQuotation) {
  if (quote.status === "ACCEPTED") return "accepted";
  if (quote.status === "DECLINED" || quote.status === "EXPIRED") return "declined";
  return QUOTATION_STATUS_CLASS[statusOf(quote)];
}

function unitPriceFor(quote: BuyerQuotation, item: QuotationItem) {
  return quote.pricing?.items.find((line) => line.itemId === item.id)?.unitPrice ?? 0;
}

function itemImageFor(quote: BuyerQuotation, item: QuotationItem) {
  if (item.image) return item.image;
  const items = quote.items ?? [];
  if ((!items.length || items[0]?.id === item.id) && quote.productImage) return quote.productImage;
  return null;
}

export function BuyerQuotationsPage() {
  const [quotes, setQuotes] = useState<BuyerQuotation[] | null>(null);
  const [tab, setTab] = useState<Tab>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; message: string } | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  const toggleDetails = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  useEffect(() => {
    let alive = true;
    api
      .get<{ quotations: BuyerQuotation[] }>("/buyer/quotations")
      .then((data) => {
        if (alive) setQuotes(data.quotations);
      })
      .catch(() => {
        if (alive) {
          setQuotes([]);
          setNotice({ tone: "error", message: "We could not load your quotation requests. Please refresh and try again." });
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  const counts = useMemo(() => {
    const source = quotes ?? [];
    const next: Record<Tab, number> = { ALL: source.length, IN_REVIEW: 0, PRICING_READY: 0, SENT: 0, ORDERED: 0, CLOSED: 0 };
    source.forEach((quote) => {
      next[bucketOf(quote)] += 1;
    });
    return next;
  }, [quotes]);

  const visible = useMemo(
    () => (quotes ?? []).filter((quote) => tab === "ALL" || bucketOf(quote) === tab),
    [quotes, tab],
  );

  const pricedValue = useMemo(
    () =>
      (quotes ?? [])
        .filter((quote) => quote.pricing && !quote.pricing.isDraft)
        .reduce((total, quote) => total + (quote.pricing?.total ?? 0), 0),
    [quotes],
  );

  const decide = async (quote: BuyerQuotation, status: "ACCEPTED" | "DECLINED") => {
    if (busyId) return;
    setBusyId(quote.id);
    setNotice(null);
    try {
      const res = await api.patch<{ quotation: BuyerQuotation; message: string }>(
        `/buyer/quotations/${quote.id}/status`,
        { status },
      );
      setQuotes((current) => (current ?? []).map((item) => (item.id === quote.id ? res.quotation : item)));
      setNotice({ tone: "success", message: res.message });
      window.dispatchEvent(new Event("hi:buyer-nav-refresh"));
    } catch (err) {
      setNotice({
        tone: "error",
        message: err instanceof Error ? err.message : "The quotation could not be updated. Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bd-page">
      <BuyerPageHeader
        eyebrow="Buyer workspace / Quotation requests"
        title="Your quotation"
        accent="requests."
        intro="Track every request submitted from your account. Review pricing prepared by our team, place your order when ready, and follow fulfilment from your dashboard."
        meta={
          <div className="bd-head-stat">
            <span>{counts.IN_REVIEW + counts.PRICING_READY + counts.SENT} active requests</span>
            <strong>{formatPrice(pricedValue, "CAD")} quoted</strong>
          </div>
        }
      />

      <div className="bd-toolbar">
        <div className="bd-tabs" role="tablist" aria-label="Filter quotation requests">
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
        <div className="bd-toolbar__note">
          <CheckCircleIcon /> Pricing is prepared by our team. Placing an order from a priced quotation creates it instantly.
        </div>
      </div>

      {notice && (
        <div className={`bd-alert bd-alert--${notice.tone}`} role="status">
          {notice.message}
        </div>
      )}

      {quotes === null ? (
        <BuyerLoading rows={4} />
      ) : visible.length ? (
        <div className="bd-quote-list">
          {visible.map((quote) => {
            const status = statusOf(quote);
            const displayStatus = displayStatusOf(quote);
            const items = quote.items ?? [];
            const pricing = quote.pricing && !quote.pricing.isDraft ? quote.pricing : null;
            const currency = pricing?.currency || "CAD";
            const firstItem = items[0];
            const totalUnits = items.reduce((sum, item) => sum + Math.max(1, item.quantity), 0);
            const image = firstItem?.image || quote.productImage;
            const detailsOpen = expanded.has(quote.id);
            const busy = busyId === quote.id;
            const canDecide = quote.status === "RESPONDED" && status !== "CLOSED" && Boolean(pricing);
            const productHref = quote.productSlug
              ? `/products/${quote.productSlug}`
              : `/products/all?q=${encodeURIComponent(quote.partNumber || quote.productName)}`;

            return (
              <article className={`bd-quote bd-quote--${cardToneOf(quote)}`} key={quote.id}>
                <div className="bd-quote__head">
                  <div className="bd-quote__title">
                    <Link to={productHref} className="bd-quote__media" aria-label={quote.productName}>
                      {image ? <img src={image} alt="" loading="lazy" /> : <PackageIcon />}
                    </Link>
                    <div>
                      <span className="bd-quote__ref">
                        {quote.reference} &middot; {items.length || 1} item{items.length === 1 ? "" : "s"} &middot; {totalUnits || quote.quantity} unit{totalUnits === 1 ? "" : "s"}
                      </span>
                      <h2>{quote.productName}</h2>
                    </div>
                  </div>
                  <div className="bd-quote__head-side">
                    <BuyerPill status={displayStatus.tone} label={displayStatus.label} />
                    {pricing && (
                      <div className="bd-quote__quick-price">
                        <strong>{formatPrice(pricing.total, currency)}</strong>
                        <small>quotation total</small>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="bd-detail-toggle"
                    aria-expanded={detailsOpen}
                    aria-controls={`quote-details-${quote.id}`}
                    onClick={() => toggleDetails(quote.id)}
                  >
                    {detailsOpen ? "Hide details" : "View details"}
                    <ChevronDown className={detailsOpen ? "is-open" : ""} />
                  </button>
                </div>

                <div className="bd-quote__layout" id={`quote-details-${quote.id}`} hidden={!detailsOpen}>
                  <div className="bd-quote__request">
                    <span className="bd-quote__label">Your request</span>
                    <div className="bd-quote__facts">
                      <div><span>Quantity</span><strong>{totalUnits || quote.quantity} units</strong></div>
                      <div><span>Requested</span><strong>{formatDate(quote.createdAt)}</strong></div>
                      <div><span>Location</span><strong>{quote.country || quote.deliveryLocation || "To confirm"}</strong></div>
                      <div><span>Required by</span><strong>{quote.requiredBy || "Not specified"}</strong></div>
                    </div>

                    {items.length > 0 && (
                      <ul className="bd-quote__items">
                        {items.map((item) => {
                          const itemImage = itemImageFor(quote, item);
                          return (
                            <li key={item.id}>
                              <span className="bd-quote__item-main">
                                {itemImage && <img className="bd-quote__item-thumb" src={itemImage} alt="" loading="lazy" />}
                                <span className="bd-quote__item-copy">
                                  <strong>{item.name}</strong>
                                  <small>
                                    {[item.partNumber ? `Part No: ${item.partNumber}` : "", item.manufacturer, item.model]
                                      .filter(Boolean)
                                      .join(" · ") || "Fitment to be confirmed"}
                                  </small>
                                  {item.note && <em>Note: {item.note}</em>}
                                </span>
                              </span>
                              <b>× {item.quantity}</b>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {quote.message && <p className="bd-quote__message">{quote.message}</p>}
                    <div className="bd-quote__links">
                      <Link to={productHref} className="bd-link">
                        Part details <ArrowUpRight className="icon-14" />
                      </Link>
                      {quote.supplier?.slug && quote.supplier.id !== "general" && (
                        <Link to={`/suppliers/${quote.supplier.slug}`} className="bd-link">
                          Supplier profile <ArrowUpRight className="icon-14" />
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className={`bd-quote__response${pricing ? "" : " is-pending"}`}>
                    {pricing ? (
                      <>
                        <div className="bd-quote__approval">
                          <ShieldCheck className="icon-16" />
                          <span>
                            <strong>Pricing prepared by Hammer Industrial</strong>
                            <small>
                              {quote.status === "ACCEPTED"
                                ? "Quotation accepted and converted to an order."
                                : quote.sentAt
                                  ? `Sent ${formatDateTime(quote.sentAt)}${quote.sentVia ? ` via ${quote.sentVia === "DASHBOARD" ? "your dashboard" : quote.sentVia.toLowerCase()}` : ""}. Review the details and place your order when ready.`
                                  : "Your pricing is ready for review. Place your order whenever you are ready."}
                            </small>
                          </span>
                        </div>
                        <span className="bd-quote__label">Quotation total</span>
                        <div className="bd-quote__price">
                          {formatPrice(pricing.total, currency)}
                          <small>all items</small>
                        </div>
                        <dl className="bd-quote__response-grid">
                          <div>
                            <dt>Subtotal</dt>
                            <dd>{formatPrice(pricing.subtotal, currency)}</dd>
                          </div>
                          <div>
                            <dt>Shipping / delivery</dt>
                            <dd>{formatPrice(pricing.shipping, currency)}</dd>
                          </div>
                          <div>
                            <dt>Tax ({pricing.taxRate}%)</dt>
                            <dd>{formatPrice(pricing.taxAmount, currency)}</dd>
                          </div>
                          <div>
                            <dt>Valid until</dt>
                            <dd>{quote.expiresAt || quote.validUntil ? formatDate(quote.expiresAt || quote.validUntil || "") : "—"}</dd>
                          </div>
                          <div>
                            <dt>Estimated delivery</dt>
                            <dd>{pricing.deliveryTime || quote.quotedLeadTime || "To confirm"}</dd>
                          </div>
                          <div>
                            <dt>Payment terms</dt>
                            <dd>{pricing.paymentTerms || "To confirm"}</dd>
                          </div>
                        </dl>

                        {items.length > 0 && (
                          <ul className="bd-quote__pricing-list">
                            {items.map((item) => {
                              const unit = unitPriceFor(quote, item);
                              const itemImage = itemImageFor(quote, item);
                              return (
                                <li key={item.id}>
                                  <span className="bd-quote__item-main">
                                    {itemImage && <img className="bd-quote__item-thumb" src={itemImage} alt="" loading="lazy" />}
                                    <span className="bd-quote__item-copy">
                                      <strong>{item.name}</strong>
                                      <small>{item.quantity} × {formatPrice(unit, currency)}</small>
                                    </span>
                                  </span>
                                  <b>{formatPrice(unit * Math.max(1, item.quantity), currency)}</b>
                                </li>
                              );
                            })}
                          </ul>
                        )}

                        {pricing.notes && <p className="bd-quote__note">{pricing.notes}</p>}
                      </>
                    ) : (
                      <>
                        <span className="bd-quote__label">Status</span>
                        <div className="bd-quote__waiting">
                          {status === "UNDER_REVIEW" ? <ClockIcon /> : <SendIcon />}
                          <div>
                            <strong>
                              {status === "UNDER_REVIEW" ? "Our team is reviewing your request" : "Request received"}
                            </strong>
                            <p>
                              {status === "UNDER_REVIEW"
                                ? "We are confirming availability and preparing your pricing. Your quotation will be available in your dashboard, WhatsApp, or email."
                                : "Your request is in our quotation queue. We will prepare pricing and make it available in your dashboard, WhatsApp, or email."}
                            </p>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {canDecide && (
                  <div className="bd-quote__actions">
                    <button
                      type="button"
                      className="bd-btn bd-btn--primary bd-btn--sm"
                      onClick={() => decide(quote, "ACCEPTED")}
                      disabled={busy || Boolean(busyId)}
                    >
                      <CheckCircleIcon className="icon-14" />
                      {busy ? "Placing order..." : "Place order"}
                    </button>
                    <button
                      type="button"
                      className="bd-btn bd-btn--outline bd-btn--sm"
                      onClick={() => decide(quote, "DECLINED")}
                      disabled={busy || Boolean(busyId)}
                    >
                      <XCircleIcon className="icon-14" /> Decline
                    </button>
                    <span className="bd-quote__hint">
                      Placing your order confirms the quoted price and notifies our team.
                    </span>
                  </div>
                )}

                {quote.status === "ACCEPTED" && (
                  <div className="bd-quote__outcome">
                    <span>
                      <CheckCircleIcon className="icon-16" /> Order created from this quotation.
                    </span>
                    <Link to="/account/orders" className="bd-link">
                      View orders <ArrowRight className="icon-14" />
                    </Link>
                  </div>
                )}

                {status === "CLOSED" && quote.status !== "ACCEPTED" && (
                  <div className="bd-quote__outcome">
                    <span>
                      <XCircleIcon className="icon-16" />
                      {quote.status === "DECLINED"
                        ? "You declined this quotation."
                        : quote.status === "EXPIRED"
                          ? "This quotation has expired."
                          : "This quotation request is closed."}
                    </span>
                    <Link to="/quote" className="bd-link">
                      Start a new request <ArrowRight className="icon-14" />
                    </Link>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <BuyerEmptyState
          icon={<SendIcon />}
          title={quotes.length ? "No requests in this view" : "No quotation requests yet"}
          description={
            quotes.length
              ? "Switch to another tab to see your other quotation requests."
              : "Submit a request from the quote page or your cart. Our team will prepare pricing for your dashboard."
          }
          action={
            quotes.length ? (
              <button type="button" className="bd-btn bd-btn--primary bd-btn--sm" onClick={() => setTab("ALL")}>
                View all requests
              </button>
            ) : (
              <Link to="/quote" className="bd-btn bd-btn--primary bd-btn--sm">
                Request a quote <ArrowRight className="icon-14" />
              </Link>
            )
          }
        />
      )}
    </div>
  );
}
