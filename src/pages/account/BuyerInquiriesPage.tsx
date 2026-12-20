import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { BuyerEmptyState, BuyerLoading, BuyerPageHeader, BuyerPill } from "@/components/buyer/BuyerUI.js";
import { ArrowRight, ArrowUpRight, ChevronDown, ClockIcon, QuoteIcon, SearchIcon } from "@/components/Icons.js";
import { formatDate, formatPrice, inquiryStatusLabel, timeAgo } from "@/utils/utils.js";
import type { Inquiry } from "@/utils/types.js";

const filters = ["ALL", "NEW", "REPLIED", "CLOSED"] as const;
type Filter = (typeof filters)[number];

const filterLabels: Record<Filter, string> = {
  ALL: "All requests",
  NEW: "Pending quotes",
  REPLIED: "Responded",
  CLOSED: "Rejected quotes",
};

export function BuyerInquiriesPage() {
  const [inquiries, setInquiries] = useState<Inquiry[] | null>(null);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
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
      .get<{ inquiries: Inquiry[] }>("/inquiries/buyer")
      .then((data) => {
        if (alive) setInquiries(data.inquiries);
      })
      .catch(() => {
        if (alive) {
          setInquiries([]);
          setError("We could not load your quote requests. Please refresh and try again.");
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  const counts = useMemo(() => {
    const source = inquiries ?? [];
    return {
      ALL: source.length,
      NEW: source.filter((item) => item.status === "NEW").length,
      REPLIED: source.filter((item) => item.status === "REPLIED").length,
      CLOSED: source.filter((item) => item.status === "CLOSED").length,
    } as Record<Filter, number>;
  }, [inquiries]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (inquiries ?? []).filter((inquiry) => {
      if (filter !== "ALL" && inquiry.status !== filter) return false;
      if (!term) return true;
      const haystack = [
        inquiry.id,
        inquiry.product?.name,
        inquiry.quotation?.reference,
        inquiry.supplier?.supplierProfile?.companyName,
        inquiry.supplier?.company,
        inquiry.message,
        inquiry.deliveryLocation,
        inquiry.quantity ? String(inquiry.quantity) : "",
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [inquiries, filter, query]);

  return (
    <div className="bd-page">
      <BuyerPageHeader
        eyebrow="Buyer workspace / Quote requests"
        title="Your parts"
        accent="requests."
        intro="Track every request from submission through admin pricing, approval and final outcome."
        meta={
          <div className="bd-head-stat">
            <span>{counts.ALL} total</span>
            <strong>{counts.NEW} pending</strong>
          </div>
        }
      />

      <div className="bd-toolbar">
        <div className="bd-tabs" role="tablist" aria-label="Filter quote requests">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={filter === item}
              className={filter === item ? "is-active" : ""}
              onClick={() => setFilter(item)}
            >
              {filterLabels[item]}
              <span>{counts[item]}</span>
            </button>
          ))}
        </div>
        <label className="bd-search">
          <SearchIcon />
          <span className="sr-only">Search quote requests</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search parts, suppliers or references"
          />
        </label>
      </div>

      {error && (
        <div className="bd-alert" role="status">
          {error}
        </div>
      )}

      {inquiries === null ? (
        <BuyerLoading rows={4} />
      ) : visible.length ? (
        <div className="bd-inquiry-list">
          {visible.map((inquiry) => {
            const supplierName =
              inquiry.supplier?.supplierProfile?.companyName ??
              inquiry.supplier?.company ??
              "Supplier";
            const supplierSlug = inquiry.supplier?.supplierProfile?.slug;
            const isClosed = inquiry.status === "CLOSED";
            const detailsOpen = expanded.has(inquiry.id);
            return (
              <article className={`bd-inquiry${isClosed ? " is-closed" : ""}`} key={inquiry.id}>
                <div className="bd-inquiry__media">
                  {inquiry.product?.image ? (
                    <img src={inquiry.product.image} alt="" loading="lazy" />
                  ) : (
                    <QuoteIcon />
                  )}
                </div>
                <div className="bd-inquiry__body">
                  <div className="bd-inquiry__top">
                    <div>
                      <span className="bd-inquiry__ref">
                        Request {inquiry.id.slice(-8).toUpperCase()} &middot; {timeAgo(inquiry.createdAt)}
                        {inquiry.quotation?.reference ? ` \u00b7 ${inquiry.quotation.reference}` : ""}
                      </span>
                      <h2>
                        {inquiry.product?.slug ? (
                          <Link to={`/products/${inquiry.product.slug}`}>{inquiry.product.name}</Link>
                        ) : (
                          inquiry.product?.name ?? "Part request"
                        )}
                      </h2>
                    </div>
                    <BuyerPill
                      status={inquiry.status}
                      label={inquiryStatusLabel[inquiry.status] ?? inquiry.status}
                    />
                  </div>

                  <div className="bd-inquiry__quick">
                    <span>{supplierName}</span>
                    <span>{inquiry.quantity ? `${inquiry.quantity} units` : "Quantity not specified"}</span>
                    {inquiry.status === "REPLIED" && inquiry.quotation?.quotedPrice != null && (
                      <strong>{formatPrice(inquiry.quotation.quotedPrice, "CAD")} / unit</strong>
                    )}
                  </div>

                  <div className="bd-inquiry__controls">
                    <button
                      type="button"
                      className="bd-detail-toggle"
                      aria-expanded={detailsOpen}
                      aria-controls={`inquiry-details-${inquiry.id}`}
                      onClick={() => toggleDetails(inquiry.id)}
                    >
                      {detailsOpen ? "Hide details" : "View details"}
                      <ChevronDown className={detailsOpen ? "is-open" : ""} />
                    </button>
                    {inquiry.status === "NEW" ? (
                      <span className="bd-inquiry__awaiting">
                        <ClockIcon /> Awaiting admin pricing
                      </span>
                    ) : (
                      <Link to="/account/quotations" className="bd-btn bd-btn--sm bd-btn--outline">
                        {inquiry.status === "CLOSED" ? "View outcome" : "View quotation"}{" "}
                        <ArrowUpRight className="icon-14" />
                      </Link>
                    )}
                  </div>

                  <div
                    className="bd-inquiry__details"
                    id={`inquiry-details-${inquiry.id}`}
                    hidden={!detailsOpen}
                  >
                    <div className="bd-inquiry__message">
                      <span className="bd-inquiry__detail-label">Your message</span>
                      <p>{inquiry.message}</p>
                    </div>
                    <dl className="bd-meta-grid">
                      <div>
                        <dt>Supplier</dt>
                        <dd>{supplierName}</dd>
                      </div>
                      <div>
                        <dt>Quantity</dt>
                        <dd>{inquiry.quantity ? `${inquiry.quantity} units` : "Not specified"}</dd>
                      </div>
                      <div>
                        <dt>Delivery</dt>
                        <dd>{inquiry.deliveryLocation || "To be confirmed"}</dd>
                      </div>
                      <div>
                        <dt>Requested</dt>
                        <dd>{formatDate(inquiry.createdAt)}</dd>
                      </div>
                      {inquiry.timeline && (
                        <div>
                          <dt>Timeline</dt>
                          <dd>{inquiry.timeline}</dd>
                        </div>
                      )}
                    </dl>

                    {inquiry.status === "REPLIED" && inquiry.quotation?.quotedPrice != null && (
                      <p className="bd-inquiry__note">
                        Approved pricing: {formatPrice(inquiry.quotation.quotedPrice, "CAD")} per unit
                        {inquiry.quotation.quotedLeadTime ? ` \u00b7 ${inquiry.quotation.quotedLeadTime}` : ""}
                      </p>
                    )}
                    {inquiry.status === "CLOSED" && inquiry.quotation?.rejectionReason && (
                      <p className="bd-inquiry__note bd-inquiry__note--danger">
                        {inquiry.quotation.adminDecision === "REJECTED" ? "Rejected by administration: " : "Reason: "}
                        {inquiry.quotation.rejectionReason}
                      </p>
                    )}

                    <div className="bd-inquiry__links">
                      {inquiry.product?.slug && (
                        <Link to={`/products/${inquiry.product.slug}`} className="bd-link">
                          View part <ArrowUpRight className="icon-14" />
                        </Link>
                      )}
                      {supplierSlug && (
                        <Link to={`/suppliers/${supplierSlug}`} className="bd-link">
                          Supplier profile <ArrowUpRight className="icon-14" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <BuyerEmptyState
          icon={<QuoteIcon />}
          title={inquiries.length ? "No requests match those filters" : "No quote requests yet"}
          description={
            inquiries.length
              ? "Try a different search term or clear the status filter."
              : "When you submit a request, you can track its pricing, approval and outcome here."
          }
          action={
            inquiries.length ? (
              <button
                type="button"
                className="bd-btn bd-btn--primary bd-btn--sm"
                onClick={() => {
                  setFilter("ALL");
                  setQuery("");
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link to="/products/all" className="bd-btn bd-btn--primary bd-btn--sm">
                Browse catalogue <ArrowRight className="icon-14" />
              </Link>
            )
          }
        />
      )}

      <div className="bd-tip">
        <ClockIcon />
        <p>
          Pending quotes are awaiting admin pricing. Once pricing is approved, the request moves to
          Responded, where you can review the quotation and place your order. Requests we cannot approve
          move to Rejected quotes with the reason.
        </p>
      </div>
    </div>
  );
}
