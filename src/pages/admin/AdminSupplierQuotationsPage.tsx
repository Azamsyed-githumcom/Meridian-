import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { ArrowUpRight, PackageIcon, QuoteIcon, SearchIcon } from "@/components/Icons.js";
import { formatDate, formatPrice, parseJson } from "@/utils/utils.js";
import type { Product } from "@/utils/types.js";

type Response = { products: Product[]; counts: Record<string, number> };
const TABS = ["PENDING", "APPROVED", "REJECTED", "ALL"] as const;

export function AdminSupplierQuotationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = (searchParams.get("status") ?? "PENDING").toUpperCase();
  const [data, setData] = useState<Response | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api.get<Response>(`/admin/supplier-quotations?status=${encodeURIComponent(status)}`)
      .then(setData)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load supplier quotations."));
  }, [status]);

  useEffect(load, [load]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data?.products ?? [];
    if (!q) return list;
    return list.filter((p) => [p.name, p.partNumber, p.supplier.supplierProfile?.companyName, p.supplier.company, p.category?.name].some((v) => (v ?? "").toLowerCase().includes(q)));
  }, [data, query]);

  const counts = data?.counts ?? {};
  return (
    <div className="ad-page">
      <section className="ad-hero">
        <div className="ad-hero-copy">
          <span className="ad-hero-kicker"><span className="ad-hero-pulse" />Operations<span className="ad-hero-sep">/</span>Supplier quotations</span>
          <h1>Supplier submission <em>review queue.</em></h1>
          <p>Review supplier product submissions, verify details, approve into the catalogue, or return with clear feedback.</p>
        </div>
        <div className="ad-hero-panel">
          <div className="ad-hero-panel-head"><span>Queue snapshot</span><small>{counts.PENDING ?? 0} pending</small></div>
          <div className="ad-op-list">
            {[{ label: "Pending review", value: counts.PENDING ?? 0 }, { label: "Approved", value: counts.APPROVED ?? 0 }, { label: "Rejected", value: counts.REJECTED ?? 0 }].map((row) => (
              <div className="ad-op" key={row.label}><span className="ad-op-icon is-gold"><QuoteIcon className="ad-icon" /></span><span className="ad-op-copy"><strong>{row.label}</strong><small>Supplier catalogue submissions</small></span><span className="ad-op-value">{row.value}</span></div>
            ))}
          </div>
        </div>
      </section>

      <section className="ad-card">
        <div className="ad-card-head ad-card-head-center">
          <div>
            <h2>Submissions</h2>
            <p>Filter, inspect, and open a full review dossier.</p>
          </div>
          <label className="sd-search">
            <SearchIcon className="sd-icon" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search product, supplier, part..." />
          </label>
        </div>
        <div className="sd-tabs sd-tabs-wrap ad-tabs">
          {TABS.map((tab) => (
            <button key={tab} type="button" className={status === tab ? "active" : ""} onClick={() => setSearchParams(tab === "PENDING" ? {} : { status: tab })}>
              {tab === "ALL" ? "All" : tab.charAt(0) + tab.slice(1).toLowerCase()} <span className="sd-tab-count">{counts[tab] ?? 0}</span>
            </button>
          ))}
        </div>
        {error && <div className="ad-error" role="alert"><span>{error}</span><button type="button" className="ad-btn ad-btn-sm" onClick={load}>Retry</button></div>}
        {!data ? <div className="sd-skeleton-list" aria-busy="true"><div className="sd-skeleton sd-skeleton-line" /><div className="sd-skeleton sd-skeleton-line" /><div className="sd-skeleton sd-skeleton-line" /></div>
          : rows.length ? (
            <div className="ad-table-wrap">
              <table className="ad-table">
                <thead><tr><th>Submission</th><th>Supplier</th><th>Category</th><th>Price</th><th>Submitted</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {rows.map((p) => {
                    const images = parseJson<string[]>(p.images, []);
                    return (
                      <tr key={p.id}>
                        <td><div className="ad-product"><span className="ad-thumb">{images[0] ? <img src={images[0]} alt="" /> : <PackageIcon className="ad-icon" />}</span><span className="ad-product-copy"><Link to={`/admin/supplier-quotations/${p.id}`} className="ad-product-name">{p.name}</Link><small>{p.partNumber ?? "No part number"}</small></span></div></td>
                        <td>{p.supplier.supplierProfile?.companyName ?? p.supplier.company ?? p.supplier.name}</td>
                        <td>{p.category?.name ?? "—"}</td>
                        <td>{formatPrice(p.price)}</td>
                        <td>{p.submittedAt ? formatDate(p.submittedAt) : "—"}</td>
                        <td><StatusBadge status={p.status} /></td>
                        <td><Link to={`/admin/supplier-quotations/${p.id}`} className="ad-row-link" aria-label={`Review ${p.name}`}><ArrowUpRight className="icon-14" /></Link></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <div className="ad-empty"><span className="ad-empty-icon"><QuoteIcon className="ad-icon-lg" /></span><strong>No submissions found</strong><p>Try another filter or search term.</p></div>}
      </section>
    </div>
  );
}
