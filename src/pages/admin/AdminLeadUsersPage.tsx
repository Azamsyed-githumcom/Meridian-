import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { Modal } from "@/components/dashboard/DashboardUI.js";
import {
  AlertTriangleIcon,
  ArrowLeft,
  ArrowRight,
  EyeIcon,
  MailIcon,
  PackageIcon,
  PhoneIcon,
  ProfileIcon,
  QuoteIcon,
  SearchIcon,
} from "@/components/Icons.js";
import { formatDate, formatDateTime, formatPrice, initials } from "@/utils/utils.js";
import type { AdminLeadUser, AdminQuotation } from "@/utils/types.js";

type LeadUsersResponse = {
  leadUsers: AdminLeadUser[];
  metrics: {
    total: number;
    openRequests: number;
    newLast30Days: number;
    companies: number;
  };
  total: number;
  page: number;
  totalPages: number;
  limit: number;
};

type LeadUserDetailResponse = {
  leadUser: AdminLeadUser;
  quotations: AdminQuotation[];
};

export function AdminLeadUsersPage() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LeadUsersResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selected, setSelected] = useState<AdminLeadUser | null>(null);
  const [detail, setDetail] = useState<LeadUserDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const load = useCallback(() => {
    setLoadError(null);
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (sort) params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", "12");
    api
      .get<LeadUsersResponse>(`/admin/lead-users?${params.toString()}`)
      .then(setData)
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : "Could not load lead users."));
  }, [debouncedQuery, sort, page]);

  useEffect(load, [load]);

  const loadDetail = useCallback((user: AdminLeadUser) => {
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    api
      .get<LeadUserDetailResponse>(`/admin/lead-users/${encodeURIComponent(user.id)}`)
      .then(setDetail)
      .catch((err) => setDetailError(err instanceof ApiError ? err.message : "Could not load this lead user."))
      .finally(() => setDetailLoading(false));
  }, []);

  const openDetails = (user: AdminLeadUser) => {
    setSelected(user);
    loadDetail(user);
  };

  const closeDetails = () => {
    setSelected(null);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(false);
  };

  const metrics = data?.metrics ?? { total: 0, openRequests: 0, newLast30Days: 0, companies: 0 };
  const leadUsers = data?.leadUsers ?? [];
  const hasQuery = Boolean(debouncedQuery);

  return (
    <div className="ad-page lu-page">
      <section className="ql-hero lu-hero">
        <div className="ql-hero-copy">
          <span className="ql-hero-kicker">
            <span className="ad-hero-pulse" />Lead desk<span className="ad-hero-sep">/</span>Lead users
          </span>
          <h1>
            Lead <em>users directory.</em>
          </h1>
          <p>
            Every contact captured through Lead Quotation requests in one clean directory. Open a contact to
            review their details, browse every quotation and jump directly to the one you need.
          </p>
        </div>
        <div className="ql-pipeline">
          <div className="ql-pipeline-head">
            <div>
              <span>Lead user overview</span>
              <strong>{metrics.total} unique contact{metrics.total === 1 ? "" : "s"}</strong>
            </div>
            <span className="ql-context-chip">Quotation contacts</span>
          </div>
          <div className="ql-pipeline-grid lu-pipeline-grid">
            {[
              ["Lead users", metrics.total],
              ["Open requests", metrics.openRequests],
              ["New in 30 days", metrics.newLast30Days],
              ["Companies", metrics.companies],
            ].map(([label, value]) => (
              <div className="ql-pipeline-stat" key={String(label)}>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="ql-board">
        <div className="ql-board-head">
          <div className="ql-board-title">
            <h2>Lead Users</h2>
            <p>Search contacts, review quotation activity and open full details for any lead user.</p>
          </div>
          <div className="ql-toolbar">
            <label className="sd-search ql-search">
              <SearchIcon className="sd-icon" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, company, email, phone, country, reference..."
                aria-label="Search lead users"
              />
            </label>
            <select
              className="sd-select ql-select"
              value={sort}
              onChange={(event) => { setSort(event.target.value); setPage(1); }}
              aria-label="Sort lead users"
            >
              <option value="recent">Recently active</option>
              <option value="oldest">Oldest lead</option>
              <option value="name">Name A-Z</option>
              <option value="requests">Most requests</option>
            </select>
          </div>
        </div>

        {loadError && (
          <div className="ad-error" role="alert">
            <AlertTriangleIcon className="ad-icon" />
            <span>{loadError}</span>
            <button type="button" className="ad-btn ad-btn-sm" onClick={load}>Retry</button>
          </div>
        )}

        {!data ? (
          <div className="lu-card-grid" aria-busy="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <div className="lu-user-card lu-user-card-skeleton" key={index}>
                <div className="lu-skeleton-person">
                  <div className="sd-skeleton lu-skeleton-avatar" />
                  <div className="lu-skeleton-lines">
                    <div className="sd-skeleton sd-skeleton-line" />
                    <div className="sd-skeleton sd-skeleton-line" />
                  </div>
                </div>
                <div className="sd-skeleton lu-skeleton-block" />
                <div className="sd-skeleton lu-skeleton-block lu-skeleton-block--narrow" />
                <div className="sd-skeleton lu-skeleton-action" />
              </div>
            ))}
          </div>
        ) : leadUsers.length ? (
          <>
            <div className="lu-card-grid">
              {leadUsers.map((lead) => (
                <article className="lu-user-card" key={lead.id}>
                  <div className="lu-user-identity-block">
                    <span className="lu-user-avatar">{initials(lead.name || lead.email)}</span>
                    <div className="lu-user-identity">
                      <strong>{lead.name}</strong>
                      <span className="lu-user-company">
                        {lead.company || lead.country || "Independent contact"}
                      </span>
                      <div className="lu-user-contact">
                        <a href={`mailto:${lead.email}`}>
                          <MailIcon className="icon-14" />
                          <span>{lead.email}</span>
                        </a>
                        {lead.phone && (
                          <a href={`tel:${lead.phone}`}>
                            <PhoneIcon className="icon-14" />
                            <span>{lead.phone}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="lu-user-latest">
                    <div className="lu-user-latest-head">
                      <span>Latest request</span>
                      <StatusBadge status={lead.latestLeadStatus} />
                    </div>
                    <strong>{lead.latestReference}</strong>
                    <p>{lead.latestRequestProduct}</p>
                    <span>{formatDateTime(lead.latestRequestAt)}</span>
                  </div>

                  <div className="lu-user-stats">
                    <div className="lu-user-stat">
                      <strong>{lead.requestCount}</strong>
                      <span>Quotations</span>
                    </div>
                    <div className={`lu-user-stat${lead.openRequests > 0 ? " is-open" : ""}`}>
                      <strong>{lead.openRequests}</strong>
                      <span>Open</span>
                    </div>
                    <div className="lu-user-stat">
                      <strong>{lead.totalQuantity}</strong>
                      <span>Units</span>
                    </div>
                  </div>

                  <div className="lu-user-foot">
                    <button
                      type="button"
                      className="ad-btn ad-btn-primary lu-user-action"
                      onClick={() => openDetails(lead)}
                    >
                      <EyeIcon className="icon-14" /> View details
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="ql-pagination">
              <span>
                Showing {((data.page - 1) * data.limit) + 1}–{Math.min(data.total, data.page * data.limit)} of {data.total} lead user{data.total === 1 ? "" : "s"}
              </span>
              <div className="ql-pagination__controls">
                <button
                  type="button"
                  className="ad-btn ad-btn-sm"
                  disabled={data.page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  <ArrowLeft className="icon-14" /> Previous
                </button>
                <span>Page {data.page} of {data.totalPages}</span>
                <button
                  type="button"
                  className="ad-btn ad-btn-sm"
                  disabled={data.page >= data.totalPages}
                  onClick={() => setPage((current) => Math.min(data.totalPages, current + 1))}
                >
                  Next <ArrowRight className="icon-14" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="ad-empty ql-empty">
            <span className="ad-empty-icon"><ProfileIcon className="ad-icon-lg" /></span>
            <strong>{hasQuery ? "No lead users match your search" : "No lead users yet"}</strong>
            <p>
              {hasQuery
                ? "Try a different name, company, email, phone or quotation reference."
                : "Contacts submitted through Lead Quotation requests will appear here automatically."}
            </p>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(selected)}
        title={selected ? `${selected.name} · Lead user` : "Lead user"}
        onClose={closeDetails}
        size="lg"
        footer={
          <button type="button" className="sd-btn sd-btn-ghost" onClick={closeDetails}>
            Close
          </button>
        }
      >
        {selected && (
          <div className="lu-detail">
            {detailLoading ? (
              <div className="sd-skeleton-list" aria-busy="true">
                <div className="sd-skeleton sd-skeleton-line" />
                <div className="sd-skeleton sd-skeleton-line" />
                <div className="sd-skeleton sd-skeleton-line" />
              </div>
            ) : detailError ? (
              <div className="ad-error" role="alert">
                <AlertTriangleIcon className="ad-icon" />
                <span>{detailError}</span>
                <button type="button" className="ad-btn ad-btn-sm" onClick={() => loadDetail(selected)}>
                  Retry
                </button>
              </div>
            ) : detail ? (
              <>
                <div className="lu-detail-head">
                  <div className="lu-detail-person">
                    <span className="lu-detail-avatar">
                      {initials(detail.leadUser.name || detail.leadUser.email)}
                    </span>
                    <div>
                      <span className="lu-detail-eyebrow">Lead user</span>
                      <h3>{detail.leadUser.name}</h3>
                      {detail.leadUser.company && <p>{detail.leadUser.company}</p>}
                    </div>
                  </div>
                  <div className="lu-detail-contact">
                    <a href={`mailto:${detail.leadUser.email}`}>
                      <MailIcon className="icon-14" /> {detail.leadUser.email}
                    </a>
                    {detail.leadUser.phone && (
                      <a href={`tel:${detail.leadUser.phone}`}>
                        <PhoneIcon className="icon-14" /> {detail.leadUser.phone}
                      </a>
                    )}
                    {detail.leadUser.country && <span>{detail.leadUser.country}</span>}
                  </div>
                </div>

                <div className="lu-detail-metrics">
                  <div>
                    <span>Quotations</span>
                    <strong>{detail.leadUser.requestCount}</strong>
                  </div>
                  <div>
                    <span>Open requests</span>
                    <strong>{detail.leadUser.openRequests}</strong>
                  </div>
                  <div>
                    <span>Total units</span>
                    <strong>{detail.leadUser.totalQuantity}</strong>
                  </div>
                  <div>
                    <span>First request</span>
                    <strong>{formatDate(detail.leadUser.firstRequestAt)}</strong>
                  </div>
                </div>

                <section className="lu-detail-section">
                  <div className="lu-detail-section-head">
                    <div>
                      <h4>Quotation history</h4>
                      <p>Select a quotation to open it, or view every quotation from this lead user.</p>
                    </div>
                    <Link
                      to={`/admin/lead-quotation?q=${encodeURIComponent(detail.leadUser.email)}`}
                      className="ad-btn ad-btn-sm"
                      onClick={closeDetails}
                    >
                      <QuoteIcon className="icon-14" /> See all quotations
                    </Link>
                  </div>

                  <div className="lu-quote-list">
                    {detail.quotations.map((quote) => {
                      const items = quote.items || [];
                      const first = items[0];
                      const totalUnits = items.reduce((sum, item) => sum + Math.max(1, item.quantity), 0);
                      return (
                        <Link
                          key={quote.id}
                          to={`/admin/lead-quotation?q=${encodeURIComponent(quote.reference)}&open=${encodeURIComponent(quote.id)}`}
                          className="lu-quote-row"
                          onClick={closeDetails}
                        >
                          <span className="lu-quote-thumb">
                            {first?.image || quote.productImage ? <img src={first?.image || quote.productImage || ""} alt="" /> : <PackageIcon className="ad-icon" />}
                          </span>
                          <div className="lu-quote-main">
                            <div className="lu-quote-title">
                              <strong>{first?.name || quote.productName}</strong>
                              <span>{quote.reference}</span>
                            </div>
                            <p>
                              {totalUnits} unit{totalUnits === 1 ? "" : "s"}
                              {items.length > 1 ? ` · ${items.length} products` : ""}
                              {first?.partNumber ? ` · ${first.partNumber}` : ""}
                            </p>
                            <span>{formatDateTime(quote.createdAt)}</span>
                          </div>
                          <div className="lu-quote-side">
                            <StatusBadge status={quote.leadStatus || "NEW_REQUEST"} />
                            {quote.pricing ? (
                              <strong>{formatPrice(quote.pricing.total, quote.pricing.currency)}</strong>
                            ) : (
                              <span>Not priced</span>
                            )}
                            <ArrowRight className="icon-14" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              </>
            ) : null}
          </div>
        )}
      </Modal>
    </div>
  );
}
