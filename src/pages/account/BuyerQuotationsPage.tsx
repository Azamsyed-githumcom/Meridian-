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
import { formatDate, formatPrice } from "@/utils/utils.js";
import type { BuyerQuotation } from "@/utils/types.js";

const tabs = ["ALL", "RESPONDED", "ACCEPTED", "DECLINED"] as const;
type Tab = (typeof tabs)[number];

const tabLabels: Record<Tab, string> = {
  ALL: "All quotes",
  RESPONDED: "Ready to order",
  ACCEPTED: "Ordered",
  DECLINED: "Declined",
};

function isAdminApproved(quote: BuyerQuotation) {
  return quote.status === "RESPONDED" && (quote.adminDecision === "APPROVED" || quote.quotedBy === "ADMIN");
}
function isAdminRejected(quote: BuyerQuotation) {
  return quote.status === "DECLINED" && quote.adminDecision === "REJECTED";
}

function buyerStatusLabel(quote: BuyerQuotation) {
  if (quote.status === "NEW") return quote.supplierId ? "With supplier" : "In review";
  if (quote.status === "RESPONDED") return isAdminApproved(quote) ? "Admin approved" : "Awaiting approval";
  if (quote.status === "ACCEPTED") return "Ordered";
  if (quote.status === "DECLINED") return isAdminRejected(quote) ? "Not approved" : "Declined";
  if (quote.status === "EXPIRED") return "Expired";
  return quote.status;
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
          setNotice({ tone: "error", message: "We could not load your supplier quotes. Please refresh and try again." });
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  const counts = useMemo(() => {
    const source = quotes ?? [];
    return {
      ALL: source.length,
      RESPONDED: source.filter(isAdminApproved).length,
      ACCEPTED: source.filter((quote) => quote.status === "ACCEPTED").length,
      DECLINED: source.filter((quote) => quote.status === "DECLINED").length,
    } as Record<Tab, number>;
  }, [quotes]);

  const visible = useMemo(
    () =>
      (quotes ?? []).filter((quote) => {
        if (tab === "ALL") return true;
        if (tab === "RESPONDED") return isAdminApproved(quote);
        return quote.status === tab;
      }),
    [quotes, tab],
  );

  const acceptedValue = useMemo(
    () =>
      (quotes ?? [])
        .filter((quote) => quote.status === "ACCEPTED" && quote.quotedPrice)
        .reduce((total, quote) => total + (quote.quotedPrice ?? 0) * quote.quantity, 0),
    [quotes],
  );

  const decide = async (quote: BuyerQuotation, status: "ACCEPTED" | "DECLINED") => {
    setBusyId(quote.id);
    setNotice(null);
    try {
      const res = await api.patch<{ quotation: BuyerQuotation; message: string }>(
        `/buyer/quotations/${quote.id}/status`,
        { status },
      );
      setQuotes((current) =>
        (current ?? []).map((item) => (item.id === quote.id ? res.quotation : item)),
      );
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
        eyebrow="Buyer workspace / Quote responses"
        title="Quote"
        accent="responses."
        intro="Review pricing approved by our team, check availability and delivery details, then place your order or decline the quote."
        meta={
          <div className="bd-head-stat">
            <span>{counts.RESPONDED} ready to order</span>
            <strong>{formatPrice(acceptedValue, "CAD")} ordered</strong>
          </div>
        }
      />

      <div className="bd-toolbar">
        <div className="bd-tabs" role="tablist" aria-label="Filter supplier quotes">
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
          <CheckCircleIcon /> Placing an order from an approved quote creates your order instantly.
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
            const busy = busyId === quote.id;
            const hasResponse = quote.quotedPrice != null;
            const adminApproved = isAdminApproved(quote);
            const adminRejected = isAdminRejected(quote);
            const showPricing = hasResponse && quote.status !== "DECLINED";
            const detailsOpen = expanded.has(quote.id);
            return (
              <article className={`bd-quote bd-quote--${quote.status.toLowerCase()}`} key={quote.id}>
                <div className="bd-quote__head">
                  <div className="bd-quote__title">
                    <Link
                      to={quote.productSlug ? `/products/${quote.productSlug}` : `/products/all?q=${encodeURIComponent(quote.partNumber || quote.productName)}`}
                      className="bd-quote__media"
                    >
                      {quote.productImage ? (
                        <img src={quote.productImage} alt="" loading="lazy" />
                      ) : (
                        <PackageIcon />
                      )}
                    </Link>
                    <div>
                      <span className="bd-quote__ref">
                        {quote.reference} &middot; {quote.supplier.companyName}
                        {quote.supplier.verified ? " \u00b7 Verified supplier" : ""}
                      </span>
                      <h2>{quote.productName}</h2>
                    </div>
                  </div>
                  <div className="bd-quote__head-side">
                    <BuyerPill status={quote.status} label={buyerStatusLabel(quote)} />
                    {quote.quotedPrice != null && quote.status !== "DECLINED" && (
                      <div className="bd-quote__quick-price">
                        <strong>{formatPrice(quote.quotedPrice, "CAD")}</strong>
                        <small>per unit</small>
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

                <div
                  className="bd-quote__layout"
                  id={`quote-details-${quote.id}`}
                  hidden={!detailsOpen}
                >
                  <div className="bd-quote__request">
                    <span className="bd-quote__label">Your request</span>
                    <div className="bd-quote__facts">
                      <div><span>Quantity</span><strong>{quote.quantity} units</strong></div>
                      <div><span>Requested</span><strong>{formatDate(quote.createdAt)}</strong></div>
                      <div><span>Delivery</span><strong>{quote.deliveryLocation || "To confirm"}</strong></div>
                      <div><span>Required by</span><strong>{quote.requiredBy || "Not specified"}</strong></div>
                      <div><span>Part number</span><strong>{quote.partNumber || "\u2014"}</strong></div>
                    </div>
                    <p className="bd-quote__message">{quote.message}</p>
                    <div className="bd-quote__links">
                      <Link
                        to={quote.productSlug ? `/products/${quote.productSlug}` : `/products/all?q=${encodeURIComponent(quote.partNumber || quote.productName)}`}
                        className="bd-link"
                      >
                        Part details <ArrowUpRight className="icon-14" />
                      </Link>
                      <Link to={`/suppliers/${quote.supplier.slug}`} className="bd-link">
                        Supplier profile <ArrowUpRight className="icon-14" />
                      </Link>
                    </div>
                  </div>

                  <div className={`bd-quote__response${showPricing ? "" : " is-pending"}`}>
                    {adminApproved && (
                      <div className="bd-quote__approval">
                        <ShieldCheck className="icon-16" />
                        <span>
                          <strong>Approved by Hammer Industrial</strong>
                          <small>Price and delivery details verified by our team.</small>
                        </span>
                      </div>
                    )}
                    <span className="bd-quote__label">
                      {adminApproved ? "Approved quotation" : "Supplier response"}
                    </span>
                    {showPricing ? (
                      <>
                        <div className="bd-quote__price">
                          {formatPrice(quote.quotedPrice ?? 0, "CAD")}
                          <small>per unit</small>
                        </div>
                        <dl className="bd-quote__response-grid">
                          <div>
                            <dt>Lead time</dt>
                            <dd>{quote.quotedLeadTime || "To confirm"}</dd>
                          </div>
                          <div>
                            <dt>Availability</dt>
                            <dd>{quote.quotedAvailability || "To confirm"}</dd>
                          </div>
                          <div>
                            <dt>Valid until</dt>
                            <dd>{quote.validUntil ? formatDate(quote.validUntil) : "\u2014"}</dd>
                          </div>
                          <div>
                            <dt>Est. total</dt>
                            <dd>{formatPrice((quote.quotedPrice ?? 0) * quote.quantity, "CAD")}</dd>
                          </div>
                          <div className="bd-quote__response-wide">
                            <dt>Delivery details</dt>
                            <dd>{quote.quotedDelivery || "To be confirmed after ordering"}</dd>
                          </div>
                        </dl>
                        {quote.responseMessage && <p className="bd-quote__note">{quote.responseMessage}</p>}
                      </>
                    ) : quote.status === "DECLINED" ? (
                      <div className="bd-quote__declined">
                        <XCircleIcon className="icon-18" />
                        <div>
                          <strong>{adminRejected ? "Quotation not approved" : "Quotation declined"}</strong>
                          <p>
                            {adminRejected
                              ? quote.rejectionReason || "Our team could not approve this request."
                              : "This quotation is no longer active."}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="bd-quote__waiting">
                        <ClockIcon />
                        <div>
                          <strong>{quote.supplierId ? "Awaiting supplier pricing" : "Request in review"}</strong>
                          <p>
                            {quote.supplierId
                              ? "The supplier has received your request and will respond shortly."
                              : "Our team has received your request and will send pricing shortly."}
                          </p>
                        </div>
                      </div>
                    )}
                    {quote.status === "RESPONDED" && !adminApproved && (
                      <p className="bd-quote__hint">
                        Awaiting final pricing approval from our team. Ordering opens once this quote is accepted.
                      </p>
                    )}
                  </div>
                </div>

                {quote.status === "RESPONDED" && adminApproved && (
                  <div className="bd-quote__actions">
                    <button
                      type="button"
                      className="bd-btn bd-btn--primary bd-btn--sm"
                      onClick={() => decide(quote, "ACCEPTED")}
                      disabled={busy}
                    >
                      <CheckCircleIcon className="icon-14" />{" "}
                      {busy ? "Placing order..." : "Place order"}
                    </button>
                    <button
                      type="button"
                      className="bd-btn bd-btn--outline bd-btn--sm"
                      onClick={() => decide(quote, "DECLINED")}
                      disabled={busy}
                    >
                      <XCircleIcon className="icon-14" /> Decline
                    </button>
                    <span className="bd-quote__hint">
                      Placing your order confirms the accepted price and notifies our team.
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
              </article>
            );
          })}
        </div>
      ) : (
        <BuyerEmptyState
          icon={<SendIcon />}
          title={quotes.length ? "No quotes in this view" : "No quote responses yet"}
          description={
            quotes.length
              ? "Switch to another tab to see your other quote updates."
              : "Accepted quotes and pricing from our team will appear here once your requests are reviewed."
          }
          action={
            quotes.length ? (
              <button type="button" className="bd-btn bd-btn--primary bd-btn--sm" onClick={() => setTab("ALL")}>
                View all quotes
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
