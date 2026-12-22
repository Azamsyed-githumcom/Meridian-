import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { Modal, Toast } from "@/components/dashboard/DashboardUI.js";
import {
  ArrowLeft,
  ArrowRight,
  DownloadIcon,
  EditIcon,
  MailIcon,
  PackageIcon,
  PhoneIcon,
  QuoteIcon,
  SearchIcon,
  SendIcon,
  WhatsAppIcon,
} from "@/components/Icons.js";
import {
  QUOTATION_LEAD_STATUSES,
  absoluteAssetUrl,
  countryDialCode,
  formatDate,
  formatDateTime,
  formatPrice,
  initials,
  mailtoHref,
  normalizeWhatsAppNumber,
  quotationLeadStatusLabel,
  whatsAppHref,
} from "@/utils/utils.js";
import { companyInfo } from "@/utils/siteData.js";
import type { AdminQuotation, QuotationItem, QuotationLeadStatus } from "@/utils/types.js";

type LeadsResponse = {
  leads: AdminQuotation[];
  counts: Record<string, number>;
  total: number;
  page: number;
  totalPages: number;
  limit: number;
};

type PricingForm = {
  unitPrices: Record<string, string>;
  shipping: string;
  taxRate: string;
  deliveryTime: string;
  paymentTerms: string;
  notes: string;
};

const STATUS_TABS: Array<"ALL" | QuotationLeadStatus> = ["ALL", ...QUOTATION_LEAD_STATUSES];

type LeadSourceMode = "ALL" | "GUEST" | "REGISTERED";

const SOURCE_COPY: Record<LeadSourceMode, {
  crumb: string;
  titleLead: string;
  titleEm: string;
  intro: string;
  panelTitle: string;
  panelNote: string;
  cardTitle: string;
  cardNote: string;
  searchPlaceholder: string;
  emptyTitle: string;
  emptyText: string;
  sectionBadge: string;
}> = {
  ALL: {
    crumb: "Quotation leads",
    titleLead: "Quotation leads",
    titleEm: "and direct pricing.",
    intro: "Manage every guest and registered buyer quotation request from one place. Prepare pricing, save drafts, open WhatsApp or email, and confirm sending — without forcing customers to create an account.",
    panelTitle: "Quotation pipeline",
    panelNote: "Quotation lead pipeline",
    cardTitle: "All quotation leads",
    cardNote: "Search, filter, sort and manage guest leads alongside registered buyer quotation requests.",
    searchPlaceholder: "Search name, email, phone, product, part number, reference...",
    emptyTitle: "No quotation leads found",
    emptyText: "Guest and registered buyer quotation requests will appear here automatically.",
    sectionBadge: "All sources",
  },
  GUEST: {
    crumb: "Lead Quotation",
    titleLead: "Lead Quotation",
    titleEm: "without the friction.",
    intro: "Review quotation requests submitted by visitors through the public quote form. Prepare pricing, send directly by WhatsApp or email, and follow up — no buyer account required.",
    panelTitle: "Lead quotation pipeline",
    panelNote: "Lead quotation pipeline",
    cardTitle: "Lead Quotation",
    cardNote: "Public quote requests submitted without an account, kept separate from registered buyer activity.",
    searchPlaceholder: "Search lead name, email, phone, product, part number, reference...",
    emptyTitle: "No lead quotation requests found",
    emptyText: "Quote requests submitted through the public quote form will appear here automatically.",
    sectionBadge: "Public quote form",
  },
  REGISTERED: {
    crumb: "Registered Buyers Quotations",
    titleLead: "Registered Buyers Quotations",
    titleEm: "with full account context.",
    intro: "Manage quotation requests from customers with a Hammer Industrial buyer account. Prepare pricing, send it to the buyer dashboard so they can place their order, or reach the buyer directly by WhatsApp or email.",
    panelTitle: "Registered buyers quotation pipeline",
    panelNote: "Registered buyers quotation pipeline",
    cardTitle: "Registered Buyers Quotations",
    cardNote: "Quotation requests submitted by or linked to registered buyer accounts.",
    searchPlaceholder: "Search buyer name, company, email, phone, product, part number, reference...",
    emptyTitle: "No registered buyers quotations found",
    emptyText: "Quotation requests from registered buyer accounts will appear here automatically.",
    sectionBadge: "Buyer accounts",
  },
};

const LEAD_STATUS_TONE: Record<string, string> = {
  NEW_REQUEST: "new",
  UNDER_REVIEW: "pending",
  PRICING_PREPARED: "processing",
  SENT_TO_CUSTOMER: "shipped",
  FOLLOW_UP_REQUIRED: "confirmed",
  CLOSED: "draft",
};

function toNumber(value: string) {
  const n = Number(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function linePrice(lead: AdminQuotation, item: QuotationItem) {
  return lead.pricing?.items.find((line) => line.itemId === item.id)?.unitPrice ?? 0;
}

function itemImageFor(lead: AdminQuotation, item: QuotationItem) {
  if (item.image) return item.image;
  const items = lead.items || [];
  if ((!items.length || items[0]?.id === item.id) && lead.productImage) return lead.productImage;
  return null;
}

function itemImageUrlFor(lead: AdminQuotation, item: QuotationItem) {
  return absoluteAssetUrl(itemImageFor(lead, item));
}

function absoluteAppLink(path: string) {
  if (typeof window === "undefined") return path;
  return `${window.location.origin}${path}`;
}

function registeredBuyerMessageLines(lead: AdminQuotation) {
  const pricing = lead.pricing;
  const currency = pricing?.currency || "CAD";
  const dashboardUrl = absoluteAppLink("/account/quotations");
  const ordersUrl = absoluteAppLink("/account/orders");
  const greetingName = lead.buyerName || "Valued Customer";
  return [
    `Dear ${greetingName},`,
    "",
    "Warm greetings from Hammer Industrial.",
    "",
    pricing
      ? `We are pleased to inform you that pricing for your quotation ${lead.reference} has been prepared and is now available in your buyer dashboard. The quotation total is ${formatPrice(pricing.total, currency)}.`
      : `We are pleased to inform you that pricing for your quotation ${lead.reference} has been prepared and is now available in your buyer dashboard.`,
    "",
    `Please sign in to your buyer account to review the quotation and place your order: ${dashboardUrl}`,
    `You can also view and track your orders here: ${ordersUrl}`,
    "",
    "If you have any questions before placing your order, simply reply to this message and our team will be glad to assist you.",
    "",
    "Kind regards,",
    "Hammer Industrial",
    companyInfo.phone,
    companyInfo.email,
    companyInfo.address,
  ];
}

function buildBuyerDashboardMessage(lead: AdminQuotation) {
  return registeredBuyerMessageLines(lead).join("\n");
}

function buildBuyerDashboardEmailSubject(lead: AdminQuotation) {
  return `Your Hammer Industrial quotation ${lead.reference} is ready for review`;
}

function buildQuotationMessage(lead: AdminQuotation) {
  if (!lead.isGuest) return buildBuyerDashboardMessage(lead);
  const pricing = lead.pricing;
  if (!pricing) return "";
  const currency = pricing.currency || "CAD";
  const items = lead.items || [];
  const divider = "━━━━━━━━━━━━━━━━━━";
  const itemLines = items.map((item, index) => {
    const unitPrice = linePrice(lead, item);
    const lineTotal = unitPrice * Math.max(1, item.quantity);
    const imageUrl = itemImageUrlFor(lead, item);
    const detailLines = [
      item.partNumber ? `   • Part No: ${item.partNumber}` : null,
      item.manufacturer ? `   • Manufacturer: ${item.manufacturer}` : null,
      item.model ? `   • Model: ${item.model}` : null,
    ];
    return [
      `${index + 1}. *${item.name}*`,
      ...detailLines,
      `   • Quantity: ${item.quantity} × ${formatPrice(unitPrice, currency)} = ${formatPrice(lineTotal, currency)}`,
      imageUrl ? `   • 📷 Product image: ${imageUrl}` : null,
    ].filter((line): line is string => line !== null).join("\n");
  }).join("\n\n");

  const lines: Array<string | null> = [
    "*HAMMER INDUSTRIAL — QUOTATION*",
    "",
    `Hello ${lead.buyerName}, 👋`,
    "Thank you for your quotation request. Your request has been received and our team has prepared the quotation below for you.",
    "",
    divider,
    "*📋 QUOTATION DETAILS*",
    divider,
    `• *Reference:* ${lead.reference}`,
    `• *Date:* ${formatDate(new Date())}`,
    `• *Customer:* ${lead.buyerName}${lead.buyerCompany ? ` (${lead.buyerCompany})` : ""}`,
    "",
    divider,
    "*🛠 REQUESTED PRODUCTS*",
    divider,
    itemLines || "• General sourcing request",
    "",
    divider,
    "*💰 PRICING SUMMARY*",
    divider,
    `• Subtotal: ${formatPrice(pricing.subtotal, currency)}`,
    `• Shipping / delivery: ${formatPrice(pricing.shipping, currency)}`,
    `• Tax (${pricing.taxRate}%): ${formatPrice(pricing.taxAmount, currency)}`,
    `• *Quotation Total: ${formatPrice(pricing.total, currency)}*`,
    "",
    divider,
    "*🚚 DELIVERY, PAYMENT & NOTES*",
    divider,
    `• Estimated delivery time: ${pricing.deliveryTime || lead.quotedLeadTime || "To be confirmed"}`,
    `• Payment terms: ${pricing.paymentTerms || "To be confirmed"}`,
    lead.expiresAt || lead.validUntil ? `• Valid until: ${formatDate(lead.expiresAt || lead.validUntil || "")}` : null,
    pricing.notes ? `• Notes: ${pricing.notes}` : null,
    "",
    divider,
    "*🏢 HAMMER INDUSTRIAL*",
    divider,
    `📞 ${companyInfo.phone}`,
    `✉️ ${companyInfo.email}`,
  ];
  return lines.filter((line): line is string => line !== null).join("\n");
}

function buildEmailSubject(lead: AdminQuotation) {
  if (!lead.isGuest) return buildBuyerDashboardEmailSubject(lead);
  return `Quotation ${lead.reference} �?" Hammer Industrial`;
}

function buildEmailBody(lead: AdminQuotation) {
  if (!lead.isGuest) return buildBuyerDashboardMessage(lead);
  const pricing = lead.pricing;
  if (!pricing) return "";
  const currency = pricing.currency || "CAD";
  const items = lead.items || [];
  const itemLines = items.map((item, index) => {
    const unitPrice = linePrice(lead, item);
    const lineTotal = unitPrice * Math.max(1, item.quantity);
    const imageUrl = itemImageUrlFor(lead, item);
    return [
      `${index + 1}. ${item.name}`,
      item.partNumber ? `   Part Number: ${item.partNumber}` : "",
      item.manufacturer ? `   Manufacturer: ${item.manufacturer}` : "",
      item.model ? `   Model: ${item.model}` : "",
      `   Quantity: ${item.quantity}`,
      `   Unit Price: ${formatPrice(unitPrice, currency)}`,
      `   Line Total: ${formatPrice(lineTotal, currency)}`,
      imageUrl ? `   Product Image: ${imageUrl}` : "",
    ].filter(Boolean).join("\n");
  }).join("\n\n");
  return [
    `Dear ${lead.buyerName},`,
    "",
    `Thank you for your quotation request. Please find our pricing for ${lead.reference} below.`,
    "",
    "REQUESTED PRODUCTS",
    itemLines || "General sourcing request",
    "",
    "QUOTATION SUMMARY",
    `Subtotal: ${formatPrice(pricing.subtotal, currency)}`,
    `Shipping / delivery: ${formatPrice(pricing.shipping, currency)}`,
    `Tax (${pricing.taxRate}%): ${formatPrice(pricing.taxAmount, currency)}`,
    `TOTAL: ${formatPrice(pricing.total, currency)}`,
    "",
    `Estimated delivery time: ${pricing.deliveryTime || lead.quotedLeadTime || "To be confirmed"}`,
    `Payment terms: ${pricing.paymentTerms || "To be confirmed"}`,
    lead.expiresAt || lead.validUntil ? `Quotation valid until: ${formatDate(lead.expiresAt || lead.validUntil || "")}` : "",
    pricing.notes ? `Additional notes: ${pricing.notes}` : "",
    "",
    "To confirm this quotation or ask a question, reply to this email or message us on WhatsApp.",
    "",
    "Best regards,",
    "Hammer Industrial",
    companyInfo.phone,
    companyInfo.email,
  ].filter((line) => line !== "").join("\n");
}

export function AdminQuotationLeadsPage({ sourceMode = "ALL" }: { sourceMode?: LeadSourceMode }) {
  const copy = SOURCE_COPY[sourceMode];
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";
  const openLeadId = searchParams.get("open") ?? "";
  const autoOpenedRef = useRef<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"ALL" | QuotationLeadStatus>("ALL");
  const [sourceFilter, setSourceFilter] = useState<LeadSourceMode>(sourceMode);
  const [sort, setSort] = useState("newest");
  const [query, setQuery] = useState(urlQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(urlQuery);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LeadsResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const [active, setActive] = useState<AdminQuotation | null>(null);
  const [pricingForm, setPricingForm] = useState<PricingForm>({
    unitPrices: {}, shipping: "0", taxRate: "0", deliveryTime: "", paymentTerms: "", notes: "",
  });
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    setSourceFilter(sourceMode);
    setStatusFilter("ALL");
    setPage(1);
  }, [sourceMode]);

  useEffect(() => {
    setQuery(urlQuery);
    setDebouncedQuery(urlQuery);
    setPage(1);
  }, [urlQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const load = useCallback(() => {
    setLoadError(null);
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (sourceFilter !== "ALL") params.set("source", sourceFilter);
    if (sort) params.set("sort", sort);
    if (debouncedQuery) params.set("q", debouncedQuery);
    params.set("page", String(page));
    params.set("limit", "12");
    api
      .get<LeadsResponse>(`/admin/quotation-leads?${params.toString()}`)
      .then(setData)
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : "Could not load quotation leads."));
  }, [statusFilter, sourceFilter, sort, debouncedQuery, page]);

  useEffect(load, [load]);

  const counts = data?.counts ?? { ALL: 0 };
  const leads = data?.leads ?? [];

  const applyUpdatedLead = useCallback((updated: AdminQuotation) => {
    setActive((current) => (current && current.id === updated.id ? updated : current));
    setData((current) => current ? {
      ...current,
      leads: current.leads.map((lead) => lead.id === updated.id ? updated : lead),
    } : current);
    window.dispatchEvent(new Event("hi:admin-nav-refresh"));
  }, []);

  const openLead = (lead: AdminQuotation) => {
    setActive(lead);
    const prices: Record<string, string> = {};
    for (const item of lead.items || []) {
      const price = linePrice(lead, item);
      prices[item.id] = price ? String(price) : "";
    }
    setPricingForm({
      unitPrices: prices,
      shipping: lead.pricing ? String(lead.pricing.shipping) : "0",
      taxRate: lead.pricing ? String(lead.pricing.taxRate) : "0",
      deliveryTime: lead.pricing?.deliveryTime ?? lead.quotedLeadTime ?? "",
      paymentTerms: lead.pricing?.paymentTerms ?? "",
      notes: lead.pricing?.notes ?? "",
    });
  };

  useEffect(() => {
    if (!openLeadId || autoOpenedRef.current === openLeadId) return;
    const match = data?.leads.find((lead) => lead.id === openLeadId || lead.reference === openLeadId);
    if (!match) return;
    autoOpenedRef.current = openLeadId;
    openLead(match);
  }, [data, openLeadId]);

  const closeModal = () => {
    if (busy) return;
    setActive(null);
  };

  const pricingTotals = useMemo(() => {
    if (!active) return { subtotal: 0, shipping: 0, taxRate: 0, taxAmount: 0, total: 0 };
    const subtotal = (active.items || []).reduce((sum, item) => {
      const unit = toNumber(pricingForm.unitPrices[item.id] ?? "");
      return sum + Math.max(0, unit) * Math.max(1, item.quantity);
    }, 0);
    const shipping = Math.max(0, toNumber(pricingForm.shipping));
    const taxRate = Math.max(0, Math.min(100, toNumber(pricingForm.taxRate)));
    const taxAmount = subtotal * (taxRate / 100);
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      shipping: Math.round(shipping * 100) / 100,
      taxRate,
      taxAmount: Math.round(taxAmount * 100) / 100,
      total: Math.round((subtotal + shipping + taxAmount) * 100) / 100,
    };
  }, [active, pricingForm]);

  const pricingReady = Boolean(active?.pricing && !active.pricing.isDraft);

  const buildPricingRequest = (isDraft: boolean) => ({
    pricing: {
      items: (active?.items || []).map((item) => ({
        itemId: item.id,
        unitPrice: Math.max(0, toNumber(pricingForm.unitPrices[item.id] ?? "")),
      })),
      shipping: pricingTotals.shipping,
      taxRate: pricingTotals.taxRate,
      deliveryTime: pricingForm.deliveryTime.trim() || null,
      paymentTerms: pricingForm.paymentTerms.trim() || null,
      notes: pricingForm.notes.trim() || null,
      isDraft,
    },
  });

  const savePricing = async (isDraft: boolean) => {
    if (!active || busy) return;
    setBusy(isDraft ? "draft" : "pricing");
    try {
      const res = await api.post<{ quotation: AdminQuotation; message?: string }>(
        `/admin/quotation-leads/${active.id}/pricing`,
        buildPricingRequest(isDraft),
      );
      applyUpdatedLead(res.quotation);
      setToast({ message: res.message ?? (isDraft ? "Pricing draft saved." : "Pricing prepared."), tone: "success" });
      load();
    } catch (err) {
      setToast({ message: err instanceof ApiError ? err.message : "Could not save pricing.", tone: "error" });
    } finally {
      setBusy(null);
    }
  };

  const sendPricing = async () => {
    if (!active || busy) return;
    if (active.isGuest) {
      setToast({ message: "Send pricing is available only for quotations linked to a registered buyer account.", tone: "error" });
      return;
    }
    setBusy("send");
    try {
      const res = await api.post<{ quotation: AdminQuotation; message?: string }>(
        `/admin/quotation-leads/${active.id}/send-pricing`,
        buildPricingRequest(false),
      );
      applyUpdatedLead(res.quotation);
      setToast({ message: res.message ?? "Pricing sent to the buyer dashboard. The buyer can now place the order.", tone: "success" });
      load();
    } catch (err) {
      setToast({ message: err instanceof ApiError ? err.message : "Could not send pricing to the buyer dashboard.", tone: "error" });
    } finally {
      setBusy(null);
    }
  };

  const openWhatsApp = () => {
    if (!active) return;
    if (!pricingReady) {
      setToast({ message: "Prepare and save pricing before sending the quotation.", tone: "error" });
      return;
    }
    const phone = (active.buyerPhone || "").trim();
    if (!phone) {
      setToast({ message: "This lead does not have a phone number for WhatsApp.", tone: "error" });
      return;
    }
    const declaredCountry = (active.country || "").trim();
    const locationHint = (active.deliveryLocation || "").trim();
    const country = countryDialCode(declaredCountry)
      ? declaredCountry
      : locationHint && countryDialCode(locationHint)
        ? locationHint
        : "";
    const digits = normalizeWhatsAppNumber(phone, country);
    if (!digits) {
      const compactPhone = phone.replace(/\D/g, "");
      const isLocal = compactPhone.startsWith("0") || (!phone.startsWith("+") && !compactPhone.startsWith("00"));
      if (!country && isLocal) {
        setToast({
          message: "Cannot open WhatsApp: this lead's country is missing or could not be recognized for a local phone number. Add the country or store the phone number in full international format.",
          tone: "error",
        });
      } else {
        setToast({ message: "This lead does not have a valid WhatsApp number.", tone: "error" });
      }
      return;
    }
    const message = buildQuotationMessage(active);
    const href = whatsAppHref(phone, message, country);
    if (!href) {
      setToast({ message: "Could not generate a valid WhatsApp link for this lead.", tone: "error" });
      return;
    }
    const opened = window.open(href, "_blank");
    if (opened) {
      opened.opener = null;
    } else {
      window.location.assign(href);
    }
    void (async () => {
      try {
        const res = await api.post<{ quotation: AdminQuotation; message?: string }>(
          `/admin/quotation-leads/${active.id}/whatsapp-opened`,
        );
        applyUpdatedLead(res.quotation);
        setToast({ message: "WhatsApp opened. Confirm below once you have actually sent the message.", tone: "success" });
      } catch {
        // Opening WhatsApp should not be blocked if tracking fails.
      }
    })();
  };

  const shareWhatsAppImages = async () => {
    if (!active) return;
    const images = (active.items || [])
      .map((item) => ({ name: item.name, url: itemImageUrlFor(active, item) }))
      .filter((entry): entry is { name: string; url: string } => Boolean(entry.url));
    if (!images.length) {
      setToast({ message: "No product images are available for this quotation.", tone: "error" });
      return;
    }
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        const files = await Promise.all(images.map(async ({ name, url }, index) => {
          const response = await fetch(url);
          if (!response.ok) throw new Error("Image fetch failed.");
          const blob = await response.blob();
          const extension = (blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg").split("+")[0];
          const safeName = name.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "product";
          return new File([blob], `${index + 1}-${safeName}.${extension}`, { type: blob.type || "image/jpeg" });
        }));
        if (typeof navigator.canShare === "function" && navigator.canShare({ files })) {
          await navigator.share({
            files,
            title: `Quotation ${active.reference} — product images`,
            text: `Product images for quotation ${active.reference} — Hammer Industrial`,
          });
          setToast({ message: "Product images shared. Send them alongside the quotation in WhatsApp.", tone: "success" });
          return;
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(images.map(({ name, url }) => `${name}: ${url}`).join("\n"));
      setToast({ message: "Product image links copied — paste them into WhatsApp alongside the quotation.", tone: "success" });
    } catch {
      window.open(images[0].url, "_blank", "noopener,noreferrer");
    }
  };

  const openEmail = async () => {
    if (!active) return;
    if (!pricingReady) {
      setToast({ message: "Prepare and save pricing before sending the quotation.", tone: "error" });
      return;
    }
    if (!active.buyerEmail) {
      setToast({ message: "This lead does not have a valid email address.", tone: "error" });
      return;
    }
    const href = mailtoHref(active.buyerEmail, buildEmailSubject(active), buildEmailBody(active));
    window.location.href = href;
    try {
      const res = await api.post<{ quotation: AdminQuotation; message?: string }>(
        `/admin/quotation-leads/${active.id}/email-prepared`,
      );
      applyUpdatedLead(res.quotation);
      setToast({ message: "Email draft opened in your mail client. Confirm below after sending.", tone: "success" });
    } catch {
      // Opening the mail client should not be blocked if tracking fails.
    }
  };

  const markSent = async (via: "WHATSAPP" | "EMAIL") => {
    if (!active) return;
    if (!pricingReady) {
      setToast({ message: "Prepare and save pricing before marking as sent.", tone: "error" });
      return;
    }
    setBusy(`sent-${via}`);
    try {
      const res = await api.post<{ quotation: AdminQuotation; message?: string }>(
        `/admin/quotation-leads/${active.id}/mark-sent`,
        { via },
      );
      applyUpdatedLead(res.quotation);
      setToast({ message: res.message ?? "Quotation marked as sent.", tone: "success" });
      load();
    } catch (err) {
      setToast({ message: err instanceof ApiError ? err.message : "Could not update sending status.", tone: "error" });
    } finally {
      setBusy(null);
    }
  };

  const printQuotation = () => {
    window.print();
  };

  return (
    <div className="ad-page ql-page">
      <section className="ql-hero">
        <div className="ql-hero-copy">
          <span className="ql-hero-kicker">
            <span className="ad-hero-pulse" />Quotations<span className="ad-hero-sep">/</span>{copy.crumb}
          </span>
          <h1>
            {copy.titleLead} <em>{copy.titleEm}</em>
          </h1>
          <p>{copy.intro}</p>
        </div>
        <div className="ql-pipeline">
          <div className="ql-pipeline-head">
            <div>
              <span>{copy.panelTitle}</span>
              <strong>{counts.ALL ?? 0} total request{(counts.ALL ?? 0) === 1 ? "" : "s"}</strong>
            </div>
            <span className="ql-context-chip">{copy.sectionBadge}</span>
          </div>
          <div className="ql-pipeline-grid">
            {[
              ["New", counts.NEW_REQUEST ?? 0],
              ["In review", counts.UNDER_REVIEW ?? 0],
              ["Pricing ready", counts.PRICING_PREPARED ?? 0],
              ["Sent", counts.SENT_TO_CUSTOMER ?? 0],
              ["Follow-up", counts.FOLLOW_UP_REQUIRED ?? 0],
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
            <h2>{copy.cardTitle}</h2>
            <p>{copy.cardNote}</p>
          </div>
          <div className="ql-toolbar">
            <label className="sd-search ql-search">
              <SearchIcon className="sd-icon" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={copy.searchPlaceholder}
                aria-label="Search quotation leads"
              />
            </label>
            {sourceMode === "ALL" && (
              <select
                className="sd-select ql-select"
                value={sourceFilter}
                onChange={(e) => { setSourceFilter(e.target.value as LeadSourceMode); setPage(1); }}
                aria-label="Filter by customer source"
              >
                <option value="ALL">All sources</option>
                <option value="GUEST">Lead Quotation</option>
                <option value="REGISTERED">Registered Buyers Quotations</option>
              </select>
            )}
            <select
              className="sd-select ql-select"
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1); }}
              aria-label="Sort quotation leads"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="customer">Customer A–Z</option>
              <option value="status">Status</option>
              <option value="quantity">Largest quantity</option>
              <option value="followup">Follow-up due</option>
            </select>
          </div>
        </div>

        <div className="sd-tabs sd-tabs-wrap ad-tabs ql-tabs">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className={statusFilter === tab ? "active" : ""}
              onClick={() => { setStatusFilter(tab); setPage(1); }}
            >
              {tab === "ALL" ? "All" : quotationLeadStatusLabel[tab]} <span className="sd-tab-count">{counts[tab] ?? 0}</span>
            </button>
          ))}
        </div>

        {loadError && (
          <div className="ad-error" role="alert">
            <span>{loadError}</span>
            <button type="button" className="ad-btn ad-btn-sm" onClick={load}>Retry</button>
          </div>
        )}

        {!data ? (
          <div className="ql-card-grid ql-card-grid-skeleton" aria-busy="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <div className="ql-lead-card ql-lead-card-skeleton" key={index}>
                <div className="sd-skeleton sd-skeleton-line" />
                <div className="sd-skeleton sd-skeleton-line" />
                <div className="sd-skeleton sd-skeleton-line" />
              </div>
            ))}
          </div>
        ) : leads.length ? (
          <>
            <div className="ql-card-grid">
              {leads.map((lead) => {
                const items = lead.items || [];
                const first = items[0];
                const firstImage = first ? itemImageFor(lead, first) : lead.productImage;
                const totalUnits = items.reduce((sum, item) => sum + Math.max(1, item.quantity), 0);
                const status = lead.leadStatus || "NEW_REQUEST";
                return (
                  <article className="ql-lead-card" key={lead.id}>
                    <div className="ql-lead-top">
                      <div className="ql-lead-person">
                        <span className="ql-lead-avatar">{initials(lead.buyerName || lead.buyerEmail || "Lead")}</span>
                        <div className="ql-lead-identity">
                          <strong>{lead.buyerName}</strong>
                          <span>
                            {lead.buyerCompany || lead.country || lead.deliveryLocation || (lead.isGuest ? "Lead quotation" : "Registered buyer")}
                          </span>
                        </div>
                      </div>
                      <span className={`status-pill status-${LEAD_STATUS_TONE[status] ?? "new"}`}>
                        {quotationLeadStatusLabel[status]}
                      </span>
                    </div>

                    <div className="ql-lead-ref">
                      <span>{lead.reference}</span>
                      <span>{formatDate(lead.createdAt)}</span>
                    </div>

                    <div className="ql-lead-request">
                      <span className="ql-lead-thumb">
                        {firstImage ? <img src={firstImage} alt="" loading="lazy" /> : <PackageIcon className="ad-icon" />}
                      </span>
                      <div>
                        <strong>{first?.name || lead.productName}</strong>
                        <span>
                          {items.length > 1 ? `${items.length} products · ` : ""}
                          {totalUnits} unit{totalUnits === 1 ? "" : "s"}
                          {first?.partNumber ? ` · ${first.partNumber}` : ""}
                        </span>
                      </div>
                    </div>

                    <div className="ql-lead-foot">
                      <div className="ql-lead-price">
                        <span>{lead.pricing ? (lead.pricing.isDraft ? "Draft total" : "Quotation total") : "Pricing"}</span>
                        {lead.pricing ? (
                          <strong>{formatPrice(lead.pricing.total, lead.pricing.currency)}</strong>
                        ) : (
                          <strong className="is-muted">Not prepared</strong>
                        )}
                      </div>
                      <button
                        type="button"
                        className="ad-btn ad-btn-primary ql-lead-action"
                        onClick={() => openLead(lead)}
                      >
                        <EditIcon className="icon-14" /> {lead.pricing ? "Update pricing" : "Provide pricing"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="ql-pagination">
              <span>
                Showing {((data.page - 1) * data.limit) + 1}–{Math.min(data.total, data.page * data.limit)} of {data.total} request{data.total === 1 ? "" : "s"}
              </span>
              <div className="ql-pagination__controls">
                <button
                  type="button"
                  className="ad-btn ad-btn-sm"
                  disabled={data.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ArrowLeft className="icon-14" /> Previous
                </button>
                <span>Page {data.page} of {data.totalPages}</span>
                <button
                  type="button"
                  className="ad-btn ad-btn-sm"
                  disabled={data.page >= data.totalPages}
                  onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                >
                  Next <ArrowRight className="icon-14" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="ad-empty ql-empty">
            <span className="ad-empty-icon"><QuoteIcon className="ad-icon-lg" /></span>
            <strong>{copy.emptyTitle}</strong>
            <p>{copy.emptyText}</p>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(active)}
        title={active ? `${active.pricing ? "Update pricing" : "Provide pricing"} · ${active.reference}` : "Provide pricing"}
        onClose={closeModal}
        size="lg"
        footer={
          active ? (
            <>
              <button type="button" className="sd-btn sd-btn-ghost" onClick={closeModal} disabled={Boolean(busy)}>
                Close
              </button>
              <button
                type="button"
                className="sd-btn sd-btn-ghost"
                onClick={() => savePricing(true)}
                disabled={Boolean(busy)}
              >
                {busy === "draft" ? "Saving draft..." : "Save draft"}
              </button>
              <button
                type="button"
                className={active.isGuest ? "sd-btn sd-btn-primary" : "sd-btn sd-btn-ghost"}
                onClick={() => savePricing(false)}
                disabled={Boolean(busy)}
              >
                {busy === "pricing" ? "Saving pricing..." : "Save & prepare pricing"}
              </button>
              {!active.isGuest && (
                <button
                  type="button"
                  className="sd-btn sd-btn-primary"
                  onClick={sendPricing}
                  disabled={Boolean(busy)}
                >
                  <SendIcon className="icon-14" />
                  {busy === "send" ? "Sending pricing..." : "Send pricing"}
                </button>
              )}
            </>
          ) : undefined
        }
      >
        {active && (
          <div className="ql-modal">
            <div className="ql-modal-client">
              <div className="ql-modal-person">
                <span className="ql-modal-avatar">{initials(active.buyerName || active.buyerEmail || "Lead")}</span>
                <div>
                  <span className="ql-modal-eyebrow">
                    {active.isGuest ? "Lead quotation" : "Registered buyers quotation"}
                  </span>
                  <h3>{active.buyerName}</h3>
                  {active.buyerCompany && <p>{active.buyerCompany}</p>}
                </div>
              </div>
              <div className="ql-modal-client-side">
                <span className={`status-pill status-${LEAD_STATUS_TONE[active.leadStatus || "NEW_REQUEST"] ?? "new"}`}>
                  {quotationLeadStatusLabel[active.leadStatus || "NEW_REQUEST"]}
                </span>
                <div className="ql-modal-contact">
                  <a href={`mailto:${active.buyerEmail}`}><MailIcon className="icon-14" />{active.buyerEmail}</a>
                  {active.buyerPhone && <a href={`tel:${active.buyerPhone}`}><PhoneIcon className="icon-14" />{active.buyerPhone}</a>}
                  {(active.country || active.deliveryLocation) && (
                    <span>{active.country || active.deliveryLocation}</span>
                  )}
                </div>
              </div>
            </div>

            {active.message && (
              <div className="ql-modal-message">
                <QuoteIcon className="icon-16" />
                <div>
                  <span>Customer request</span>
                  <p>{active.message}</p>
                </div>
              </div>
            )}

            <section className="ql-modal-section" id="ql-pricing-section">
              <div className="ql-modal-section-head">
                <div className="ql-step-title">
                  <span className="ql-step-num">01</span>
                  <div>
                    <h4>Products &amp; pricing</h4>
                    <p>Enter unit prices and delivery terms for this request.</p>
                  </div>
                </div>
                <span className="ql-modal-currency">Currency · {active.pricing?.currency || "CAD"}</span>
              </div>
              <div className="ql-price-list">
                {(active.items || []).map((item) => {
                  const currency = active.pricing?.currency || "CAD";
                  const unitPrice = toNumber(pricingForm.unitPrices[item.id] ?? "");
                  const lineTotal = Math.max(0, unitPrice) * Math.max(1, item.quantity);
                  const meta = [
                    item.partNumber ? `Part No: ${item.partNumber}` : "",
                    item.manufacturer ? `Manufacturer: ${item.manufacturer}` : "",
                    item.model ? `Model: ${item.model}` : "",
                  ].filter(Boolean).join(" · ");
                  const specs = item.specifications ?? [];
                  const itemImage = itemImageFor(active, item);
                  return (
                    <div className="ql-price-item" key={item.id}>
                      <div className="ql-price-main">
                        <span className="ql-price-thumb">
                          {itemImage ? <img src={itemImage} alt="" /> : <PackageIcon className="ad-icon-lg" />}
                        </span>
                        <div className="ql-price-copy">
                          <div className="ql-price-title">
                            <strong>{item.name}</strong>
                            <span className="ql-qty-pill">Qty {item.quantity}</span>
                          </div>
                          {meta && <p className="ql-price-meta">{meta}</p>}
                          {(specs.length > 0 || item.note) && (
                            <details className="ql-price-details">
                              <summary>Specifications &amp; request notes</summary>
                              {specs.length > 0 && (
                                <dl className="ql-specs">
                                  {specs.slice(0, 5).map((spec, specIndex) => (
                                    <div key={`${spec.label}-${specIndex}`}>
                                      <dt>{spec.label}</dt>
                                      <dd>{spec.value}</dd>
                                    </div>
                                  ))}
                                </dl>
                              )}
                              {item.note && <p className="ql-item-note">Customer note: {item.note}</p>}
                            </details>
                          )}
                        </div>
                      </div>
                      <div className="ql-price-side">
                        <label className="ql-price-field">
                          <span>Unit price ({currency})</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={pricingForm.unitPrices[item.id] ?? ""}
                            onChange={(e) => setPricingForm((current) => ({
                              ...current,
                              unitPrices: { ...current.unitPrices, [item.id]: e.target.value },
                            }))}
                            placeholder="0.00"
                          />
                        </label>
                        <div className="ql-price-line">
                          <span>Line total</span>
                          <strong>{formatPrice(lineTotal, currency)}</strong>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="ql-pricing-bottom">
                <div className="ql-charge-grid">
                  <label className="ql-field">
                    <span>Shipping / delivery</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={pricingForm.shipping}
                      onChange={(e) => setPricingForm((c) => ({ ...c, shipping: e.target.value }))}
                    />
                  </label>
                  <label className="ql-field">
                    <span>Tax rate (%)</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={pricingForm.taxRate}
                      onChange={(e) => setPricingForm((c) => ({ ...c, taxRate: e.target.value }))}
                    />
                  </label>
                  <label className="ql-field">
                    <span>Estimated delivery</span>
                    <input
                      value={pricingForm.deliveryTime}
                      onChange={(e) => setPricingForm((c) => ({ ...c, deliveryTime: e.target.value }))}
                      placeholder="e.g. 7–10 business days"
                    />
                  </label>
                  <label className="ql-field">
                    <span>Payment terms</span>
                    <input
                      value={pricingForm.paymentTerms}
                      onChange={(e) => setPricingForm((c) => ({ ...c, paymentTerms: e.target.value }))}
                      placeholder="e.g. 50% deposit, balance before dispatch"
                    />
                  </label>
                  <label className="ql-field ql-field-full">
                    <span>Quotation notes (optional)</span>
                    <textarea
                      rows={3}
                      value={pricingForm.notes}
                      onChange={(e) => setPricingForm((c) => ({ ...c, notes: e.target.value }))}
                      placeholder="Warranty, lead time conditions, freight notes, validity..."
                    />
                  </label>
                </div>

                <aside className="ql-total-card">
                  <span className="ql-total-card-label">Quotation summary</span>
                  <div className="ql-total-row">
                    <span>Subtotal</span>
                    <strong>{formatPrice(pricingTotals.subtotal, active.pricing?.currency || "CAD")}</strong>
                  </div>
                  <div className="ql-total-row">
                    <span>Shipping</span>
                    <strong>{formatPrice(pricingTotals.shipping, active.pricing?.currency || "CAD")}</strong>
                  </div>
                  <div className="ql-total-row">
                    <span>Tax ({pricingTotals.taxRate}%)</span>
                    <strong>{formatPrice(pricingTotals.taxAmount, active.pricing?.currency || "CAD")}</strong>
                  </div>
                  <div className="ql-total-row ql-total-grand">
                    <span>Quotation total</span>
                    <strong>{formatPrice(pricingTotals.total, active.pricing?.currency || "CAD")}</strong>
                  </div>
                  <p>
                    {active.isGuest
                      ? "Save and prepare pricing to unlock sending."
                      : "Save draft to keep working, or send pricing directly to the buyer dashboard."}
                  </p>
                </aside>
              </div>
            </section>

            <section className="ql-modal-section ql-delivery-section">
              <div className="ql-modal-section-head">
                <div className="ql-step-title">
                  <span className="ql-step-num">02</span>
                  <div>
                    <h4>Send quotation</h4>
                    <p>
                      {!active.isGuest
                        ? "Send pricing to the buyer dashboard so the buyer can review and place the order, or contact the buyer directly."
                        : pricingReady
                          ? "Send the prepared quotation and confirm delivery."
                          : "Save prepared pricing to unlock sending."}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="ad-btn ad-btn-sm"
                  onClick={printQuotation}
                  disabled={!pricingReady}
                >
                  <DownloadIcon className="icon-14" /> Print / PDF
                </button>
              </div>

              <div className="ql-channel-grid">
                {!active.isGuest && (
                  <div className="ql-channel ql-channel-dashboard">
                    <div className="ql-channel-head">
                      <span className="ql-channel-icon is-dashboard"><SendIcon className="icon-16" /></span>
                      <div>
                        <strong>Buyer dashboard</strong>
                        <small>
                          {active.leadStatus === "SENT_TO_CUSTOMER"
                            ? active.sentAt
                              ? `Sent ${formatDateTime(active.sentAt)}${active.sentVia === "DASHBOARD" ? " to buyer dashboard" : active.sentVia ? ` via ${active.sentVia.toLowerCase()}` : ""}`
                              : "Sent to buyer"
                            : pricingReady
                              ? "Ready to send to the buyer's dashboard"
                              : "Enter pricing above and send it directly to the buyer"}
                        </small>
                      </div>
                    </div>
                    <div className="ql-channel-actions">
                      <button
                        type="button"
                        className="ad-btn ad-btn-sm ad-btn-primary"
                        onClick={sendPricing}
                        disabled={Boolean(busy)}
                      >
                        <SendIcon className="icon-14" />
                        {busy === "send"
                          ? "Sending..."
                          : active.leadStatus === "SENT_TO_CUSTOMER"
                            ? "Send updated pricing"
                            : "Send to dashboard"}
                      </button>
                    </div>
                  </div>
                )}

                <div className="ql-channel">
                  <div className="ql-channel-head">
                    <span className="ql-channel-icon is-whatsapp"><WhatsAppIcon className="icon-16" /></span>
                    <div>
                      <strong>WhatsApp</strong>
                      <small>
                        {active.whatsAppSentAt
                          ? `Sent ${formatDateTime(active.whatsAppSentAt)}`
                          : active.whatsAppOpenedAt
                            ? `Opened ${formatDateTime(active.whatsAppOpenedAt)} · not confirmed`
                            : pricingReady ? "Ready to open" : "Awaiting pricing"}
                      </small>
                    </div>
                  </div>
                  <div className="ql-channel-actions">
                    <button
                      type="button"
                      className="ad-btn ad-btn-sm ad-btn-primary"
                      onClick={openWhatsApp}
                      disabled={!pricingReady}
                    >
                      Open WhatsApp
                    </button>
                    <button
                      type="button"
                      className="ad-btn ad-btn-sm"
                      onClick={shareWhatsAppImages}
                      disabled={!pricingReady}
                    >
                      Share images
                    </button>
                    <button
                      type="button"
                      className="ad-btn ad-btn-sm"
                      onClick={() => markSent("WHATSAPP")}
                      disabled={!pricingReady || Boolean(busy)}
                    >
                      {busy === "sent-WHATSAPP" ? "Saving..." : "Mark sent"}
                    </button>
                  </div>
                </div>

                <div className="ql-channel">
                  <div className="ql-channel-head">
                    <span className="ql-channel-icon"><MailIcon className="icon-16" /></span>
                    <div>
                      <strong>Email</strong>
                      <small>
                        {active.emailSentAt
                          ? `Sent ${formatDateTime(active.emailSentAt)}`
                          : active.emailPreparedAt
                            ? `Draft opened ${formatDateTime(active.emailPreparedAt)} · not confirmed`
                            : pricingReady ? "Ready to open" : "Awaiting pricing"}
                      </small>
                    </div>
                  </div>
                  <div className="ql-channel-actions">
                    <button
                      type="button"
                      className="ad-btn ad-btn-sm"
                      onClick={openEmail}
                      disabled={!pricingReady}
                    >
                      Open email draft
                    </button>
                    <button
                      type="button"
                      className="ad-btn ad-btn-sm"
                      onClick={() => markSent("EMAIL")}
                      disabled={!pricingReady || Boolean(busy)}
                    >
                      {busy === "sent-EMAIL" ? "Saving..." : "Mark sent"}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </Modal>

      {active && (
        <div className="ql-print-sheet" aria-hidden="true">
          <div className="ql-print-head">
            <div>
              <strong>HAMMER INDUSTRIAL</strong>
              <span>Industrial spare parts &amp; equipment sourcing</span>
              <span>{companyInfo.address} · {companyInfo.phone} · {companyInfo.email}</span>
            </div>
            <div className="ql-print-ref">
              <span>QUOTATION</span>
              <strong>{active.reference}</strong>
              <small>{formatDate(active.createdAt)}</small>
            </div>
          </div>
          <div className="ql-print-meta">
            <div>
              <span>Prepared for</span>
              <strong>{active.buyerName}</strong>
              {active.buyerCompany && <div>{active.buyerCompany}</div>}
              <div>{active.buyerEmail}</div>
              <div>{active.buyerPhone || ""}</div>
              <div>{active.country || active.deliveryLocation || ""}</div>
            </div>
            <div>
              <span>Quotation details</span>
              <div>Reference: {active.reference}</div>
              <div>Status: {quotationLeadStatusLabel[active.leadStatus || "NEW_REQUEST"]}</div>
              <div>Estimated delivery: {active.pricing?.deliveryTime || active.quotedLeadTime || "To be confirmed"}</div>
              <div>Payment terms: {active.pricing?.paymentTerms || "To be confirmed"}</div>
              <div>Valid until: {active.expiresAt || active.validUntil ? formatDate(active.expiresAt || active.validUntil || "") : "—"}</div>
            </div>
          </div>
          <table className="ql-print-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Product</th>
                <th>Part number</th>
                <th>Qty</th>
                <th>Unit price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {(active.items || []).map((item, index) => {
                const unitPrice = linePrice(active, item);
                const lineTotal = unitPrice * Math.max(1, item.quantity);
                const currency = active.pricing?.currency || "CAD";
                const itemImage = itemImageUrlFor(active, item);
                return (
                  <tr key={item.id}>
                    <td>{index + 1}</td>
                    <td>
                      <div className="ql-print-product">
                        {itemImage && <img className="ql-print-thumb" src={itemImage} alt={item.name} />}
                        <div className="ql-print-product-copy">
                          <strong>{item.name}</strong>
                          {item.manufacturer && <div>{item.manufacturer}{item.model ? ` · ${item.model}` : ""}</div>}
                        </div>
                      </div>
                    </td>
                    <td>{item.partNumber || "—"}</td>
                    <td>{item.quantity}</td>
                    <td>{formatPrice(unitPrice, currency)}</td>
                    <td>{formatPrice(lineTotal, currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="ql-print-totals">
            <div><span>Subtotal</span><strong>{formatPrice(active.pricing?.subtotal ?? 0, active.pricing?.currency || "CAD")}</strong></div>
            <div><span>Shipping / delivery</span><strong>{formatPrice(active.pricing?.shipping ?? 0, active.pricing?.currency || "CAD")}</strong></div>
            <div><span>Tax ({active.pricing?.taxRate ?? 0}%)</span><strong>{formatPrice(active.pricing?.taxAmount ?? 0, active.pricing?.currency || "CAD")}</strong></div>
            <div className="ql-print-grand"><span>Quotation total</span><strong>{formatPrice(active.pricing?.total ?? 0, active.pricing?.currency || "CAD")}</strong></div>
          </div>
          {active.pricing?.notes && (
            <div className="ql-print-notes">
              <span>Notes and conditions</span>
              <p>{active.pricing.notes}</p>
            </div>
          )}
          <div className="ql-print-foot">
            <span>Thank you for choosing Hammer Industrial.</span>
            <span>This quotation is subject to availability and confirmation at time of order.</span>
          </div>
        </div>
      )}

      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />}
    </div>
  );
}
