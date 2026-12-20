import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { ConfirmDialog, DashboardSkeleton, EmptyState, ErrorBanner, PageHeader, Toast } from "@/components/dashboard/DashboardUI.js";
import {
  AlertTriangleIcon,
  ArrowUpRight,
  CheckCircleIcon,
  EditIcon,
  FilePlusIcon,
  HourglassIcon,
  PackageIcon,
  Plus,
  SearchIcon,
  TrashIcon,
} from "@/components/Icons.js";
import { formatDate, formatPrice, parseJson } from "@/utils/utils.js";
import type { Product } from "@/utils/types.js";

type Counts = { ALL: number; DRAFT: number; PENDING: number; APPROVED: number; REJECTED: number };

const STATUS_TABS: { label: string; value: string | null; key: keyof Counts }[] = [
  { label: "All products", value: null, key: "ALL" },
  { label: "Published", value: "APPROVED", key: "APPROVED" },
  { label: "Drafts", value: "DRAFT", key: "DRAFT" },
  { label: "In review", value: "PENDING", key: "PENDING" },
  { label: "Rejected", value: "REJECTED", key: "REJECTED" },
];

export function SupplierProductsView({
  title,
  subtitle,
  lockedStatus,
}: {
  title: string;
  subtitle: string;
  lockedStatus?: "PENDING" | "REJECTED";
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = lockedStatus ?? searchParams.get("status");
  const [products, setProducts] = useState<Product[] | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [debounced, setDebounced] = useState(query);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notice = searchParams.get("submitted")
    ? "Submission received. Your product is now in the review queue."
    : searchParams.get("updated")
      ? "Changes saved. The product has returned to review."
      : searchParams.get("deleted")
        ? "Product removed from your workspace."
        : searchParams.get("draftSaved")
          ? "Draft saved. You can finish and submit it any time."
          : null;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (toast) {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(null), 3500);
    }
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, [toast]);

  const load = useCallback(() => {
    setError(null);
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (debounced) params.set("q", debounced);
    const qs = params.toString();
    api
      .get<{ products: Product[]; counts: Counts }>(`/products/supplier/list${qs ? `?${qs}` : ""}`)
      .then((d) => {
        setProducts(d.products);
        setCounts(d.counts);
      })
      .catch((err) => {
        if (err instanceof ApiError) setError(err.message);
        else setError("Couldn't load your products. Please try again.");
      });
  }, [statusFilter, debounced]);

  useEffect(load, [load]);

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.delete(`/products/${deleting.id}`);
      setProducts((curr) => curr?.filter((p) => p.id !== deleting.id) ?? null);
      setCounts((curr) =>
        curr ? { ...curr, ALL: curr.ALL - 1, [deleting.status as keyof Counts]: Math.max(0, (curr[deleting.status as keyof Counts] ?? 1) - 1) } : curr,
      );
      setToast({ message: `"${deleting.name}" was removed.`, tone: "success" });
      window.dispatchEvent(new Event("sd:nav-refresh"));
      setDeleting(null);
    } catch (err) {
      setToast({ message: err instanceof ApiError ? err.message : "Could not remove this product.", tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitDraft = async (product: Product) => {
    setSubmitting(product.id);
    try {
      await api.post(`/products/${product.id}/submit`);
      setProducts((curr) =>
        curr
          ? statusFilter === "DRAFT"
            ? curr.filter((p) => p.id !== product.id)
            : curr.map((p) => (p.id === product.id ? { ...p, status: "PENDING" } : p))
          : null,
      );
      setCounts((curr) =>
        curr
          ? { ...curr, DRAFT: Math.max(0, curr.DRAFT - 1), PENDING: curr.PENDING + 1 }
          : curr,
      );
      setToast({ message: `"${product.name}" was submitted for approval.`, tone: "success" });
      window.dispatchEvent(new Event("sd:nav-refresh"));
    } catch (err) {
      setToast({ message: err instanceof ApiError ? err.message : "Could not submit this product.", tone: "error" });
    } finally {
      setSubmitting(null);
    }
  };

  const setTab = (value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set("status", value);
    else next.delete("status");
    next.delete("submitted");
    next.delete("updated");
    next.delete("draftSaved");
    setSearchParams(next);
  };

  return (
    <div className="sd-page">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <Link to="/dashboard/products/new" className="sd-btn sd-btn-primary">
            <Plus className="sd-icon" /> Add new product
          </Link>
        }
      />

      {notice && (
        <div className="sd-alert sd-alert-success" role="status">
          <CheckCircleIcon className="sd-icon" /> {notice}
        </div>
      )}

      {lockedStatus === "REJECTED" && (
        <div className="sd-alert sd-alert-danger">
          <AlertTriangleIcon className="sd-icon" />
          <span>Review the feedback below, update the listing, and resubmit it for approval.</span>
        </div>
      )}
      {lockedStatus === "PENDING" && (
        <div className="sd-alert sd-alert-warning">
          <HourglassIcon className="sd-icon" />
          <span>These listings are in the admin review queue and stay private until approved.</span>
        </div>
      )}

      <div className="sd-card sd-toolbar-card">
        {!lockedStatus && (
          <div className="sd-tabs sd-tabs-wrap">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.label}
                type="button"
                className={statusFilter === tab.value ? "active" : ""}
                onClick={() => setTab(tab.value)}
              >
                {tab.label}
                {counts && <span className="sd-tab-count">{counts[tab.key]}</span>}
              </button>
            ))}
          </div>
        )}
        <div className="sd-search-box">
          <SearchIcon className="sd-icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, part number or category…"
            aria-label="Search products"
          />
        </div>
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : !products ? (
        <DashboardSkeleton rows={3} />
      ) : products.length ? (
        <div className="sd-product-grid">
          {products.map((product) => {
            const images = parseJson<string[]>(product.images, []);
            return (
              <article className="sd-product-card" key={product.id}>
                <div className="sd-product-media">
                  {images[0] ? (
                    <img src={images[0]} alt={product.name} />
                  ) : (
                    <span className="sd-product-placeholder"><PackageIcon className="sd-icon-xl" /></span>
                  )}
                  <StatusBadge status={product.status} />
                </div>
                <div className="sd-product-body">
                  <span className="sd-product-cat">{product.category?.name ?? "Uncategorised"}</span>
                  <h3>{product.name}</h3>
                  <p>{product.summary}</p>
                  {product.status === "REJECTED" && product.rejectionReason && (
                    <div className="sd-reject-note">
                      <strong>Reviewer feedback</strong>
                      <span>{product.rejectionReason}</span>
                    </div>
                  )}
                  <dl className="sd-product-meta">
                    <div><dt>Price</dt><dd>{formatPrice(product.price)}</dd></div>
                    <div><dt>MOQ</dt><dd>{product.moq}</dd></div>
                    <div><dt>Part no.</dt><dd>{product.partNumber || "—"}</dd></div>
                    <div><dt>Updated</dt><dd>{formatDate(product.updatedAt)}</dd></div>
                  </dl>
                </div>
                <div className="sd-product-actions">
                  <Link to={`/dashboard/products/${product.id}`} className="sd-btn sd-btn-ghost sd-btn-sm">
                    <EditIcon className="sd-icon" />
                    {product.status === "REJECTED" ? "Revise" : product.status === "APPROVED" ? "Edit listing" : "Edit"}
                  </Link>
                  {product.status === "DRAFT" && (
                    <button
                      type="button"
                      className="sd-btn sd-btn-primary sd-btn-sm"
                      disabled={submitting === product.id}
                      onClick={() => handleSubmitDraft(product)}
                    >
                      {submitting === product.id ? "Submitting…" : "Submit for approval"}
                    </button>
                  )}
                  <button
                    type="button"
                    className="sd-icon-btn sd-icon-btn-danger"
                    disabled={deleting?.id === product.id}
                    onClick={() => setDeleting(product)}
                    aria-label={`Delete ${product.name}`}
                  >
                    <TrashIcon className="sd-icon" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="sd-card">
          <EmptyState
            icon={query ? <SearchIcon className="sd-icon-xl" /> : <PackageIcon className="sd-icon-xl" />}
            title={query ? "No products match your search." : lockedStatus === "REJECTED" ? "No rejected products." : lockedStatus === "PENDING" ? "Nothing waiting for approval." : "Your catalogue is empty."}
            description={
              query
                ? "Try a different keyword or clear the search."
                : lockedStatus === "PENDING"
                  ? "Submitted products will appear here while admins review them."
                  : lockedStatus === "REJECTED"
                    ? "Great work — no listings need changes right now."
                    : "Create your first product listing to start selling on Hammer Industrial."
            }
            action={
              query ? (
                <button type="button" className="sd-btn sd-btn-ghost" onClick={() => setQuery("")}>Clear search</button>
              ) : !lockedStatus ? (
                <Link to="/dashboard/products/new" className="sd-btn sd-btn-primary"><FilePlusIcon className="sd-icon" /> Add new product</Link>
              ) : undefined
            }
          />
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Remove product"
        message={deleting ? `Remove "${deleting.name}" from your catalogue? This action cannot be undone.` : ""}
        confirmLabel="Remove product"
        tone="danger"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />}
    </div>
  );
}
