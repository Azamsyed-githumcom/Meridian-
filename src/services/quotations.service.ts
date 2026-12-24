import { requireSupabase } from "@/lib/supabase.js";
import { requireRole } from "@/services/auth.service.js";
import { fetchProductContext, fetchQuotationContext } from "@/services/context.js";
import { ApiError, toApiError, validationError } from "@/services/errors.js";
import {
  adminQuotationView,
  b,
  leadCustomerKey,
  mapLeadUser,
  mapPricing,
  mapProduct,
  mapQuotation,
  mapQuotationStatus,
  n,
  s,
  type Row,
} from "@/services/mappers.js";
import type { AdminQuotation, QuotationLeadStatus, QuotationPricing } from "@/utils/types.js";

const LEAD_STATUSES: QuotationLeadStatus[] = [
  "NEW_REQUEST",
  "UNDER_REVIEW",
  "PRICING_PREPARED",
  "SENT_TO_CUSTOMER",
  "FOLLOW_UP_REQUIRED",
  "CLOSED",
];
const SOURCE_FILTERS = ["ALL", "GUEST", "REGISTERED"];
const SUPPLIER_QUOTATION_STATUSES = ["PENDING", "APPROVED", "REJECTED"];

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

function timestamp(value: unknown) {
  const time = new Date(s(value)).getTime();
  return Number.isFinite(time) ? time : 0;
}

function isClosedQuotation(row: Row) {
  return ["ACCEPTED", "DECLINED", "EXPIRED"].includes(mapQuotationStatus(row.status));
}

function isFollowUpDue(row: Row, now: number) {
  if (isClosedQuotation(row)) return false;
  const due = timestamp(row.follow_up_at);
  return due > 0 && due <= now;
}

function adminQuotationWithFollowUp(row: Row, ctx: Parameters<typeof mapQuotation>[1], now: number): AdminQuotation {
  const quotation = adminQuotationView(mapQuotation(row, ctx));
  return isFollowUpDue(row, now) ? { ...quotation, leadStatus: "FOLLOW_UP_REQUIRED" } : quotation;
}

function statusRank(status: QuotationLeadStatus) {
  return LEAD_STATUSES.indexOf(status);
}

function decodeLeadUserId(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function groupLeadRows(rows: Row[]) {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const key = leadCustomerKey(row);
    const current = groups.get(key);
    if (current) current.push(row);
    else groups.set(key, [row]);
  }
  return Array.from(groups.entries()).map(([key, rows]) => ({ key, rows }));
}

export async function getAdminLeadUsers(params: URLSearchParams) {
  await requireRole("ADMIN");
  const { quotationRows } = await fetchQuotationContext();
  const now = Date.now();
  const all = groupLeadRows(quotationRows)
    .map((group) => {
      const lead = mapLeadUser(group);
      const grouped = group.rows;
      const firstAt = timestamp(lead.firstRequestAt);
      const followUp = grouped.some((row) => isFollowUpDue(row, now));
      return {
        ...lead,
        latestLeadStatus: followUp ? "FOLLOW_UP_REQUIRED" as const : lead.latestLeadStatus,
        _firstAt: firstAt,
        _latestAt: timestamp(lead.latestRequestAt),
        _isNew: firstAt >= now - 30 * 24 * 60 * 60 * 1000,
        _company: s(lead.company).toLowerCase(),
      };
    })
    .sort((a, b) => b._latestAt - a._latestAt);

  const metrics = {
    total: all.length,
    openRequests: all.reduce((sum, lead) => sum + lead.openRequests, 0),
    newLast30Days: all.filter((lead) => lead._isNew).length,
    companies: new Set(all.map((lead) => lead._company).filter(Boolean)).size,
  };

  const q = s(params.get("q")).toLowerCase();
  const filtered = q
    ? all.filter((lead) => [
      lead.name,
      lead.email,
      lead.phone,
      lead.company,
      lead.country,
      lead.latestReference,
      lead.latestRequestProduct,
    ].filter(Boolean).join(" ").toLowerCase().includes(q))
    : all;

  const sort = s(params.get("sort"), "recent").toLowerCase();
  const sorted = filtered.slice();
  if (sort === "oldest") sorted.sort((a, b) => a._firstAt - b._firstAt);
  else if (sort === "name") sorted.sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email));
  else if (sort === "requests") sorted.sort((a, b) => b.requestCount - a.requestCount || b._latestAt - a._latestAt);
  else sorted.sort((a, b) => b._latestAt - a._latestAt);

  const limit = Math.min(50, Math.max(1, Math.round(n(params.get("limit"), 12))));
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(totalPages, Math.max(1, Math.round(n(params.get("page"), 1))));
  const leadUsers = sorted.slice((page - 1) * limit, page * limit).map(({ _firstAt, _latestAt, _isNew, _company, ...lead }) => lead);
  return { leadUsers, metrics, total, page, totalPages, limit };
}

export async function getAdminLeadUser(userId: string) {
  await requireRole("ADMIN");
  const { quotationRows, ctx } = await fetchQuotationContext();
  const id = decodeLeadUserId(userId);
  const now = Date.now();
  const group = groupLeadRows(quotationRows).find((item) => item.key === id);
  if (!group) throw new ApiError("Lead user not found.", 404);
  const leadUser = mapLeadUser(group);
  const quotations = group.rows
    .slice()
    .sort((a, b) => timestamp(b.created_at) - timestamp(a.created_at))
    .map((row) => adminQuotationWithFollowUp(row, ctx, now));
  return { leadUser, quotations };
}

export async function getAdminQuotationLeads(params: URLSearchParams) {
  await requireRole("ADMIN");
  const { quotationRows, ctx } = await fetchQuotationContext();
  const now = Date.now();
  const all = quotationRows.map((row) => ({
    row,
    quotation: adminQuotationWithFollowUp(row, ctx, now),
  }));

  const status = s(params.get("status"), "ALL").toUpperCase();
  if (status !== "ALL" && !LEAD_STATUSES.includes(status as QuotationLeadStatus)) {
    throw validationError({ status: ["Select a valid quote status."] });
  }
  const source = s(params.get("source"), "ALL").toUpperCase();
  if (!SOURCE_FILTERS.includes(source)) {
    throw validationError({ source: ["Select a valid quote source."] });
  }
  const sort = s(params.get("sort"), "newest").toLowerCase();
  const q = s(params.get("q")).toLowerCase();

  let matched = all.filter(({ quotation }) => {
    if (source === "GUEST" && !quotation.isGuest) return false;
    if (source === "REGISTERED" && quotation.isGuest) return false;
    if (!q) return true;
    const searchable = [
      quotation.reference,
      quotation.buyerName,
      quotation.buyerCompany,
      quotation.buyerEmail,
      quotation.buyerPhone,
      quotation.country,
      quotation.deliveryLocation,
      quotation.productName,
      quotation.partNumber,
      quotation.quotedLeadTime,
    ].filter(Boolean).join(" ").toLowerCase();
    return searchable.includes(q);
  });

  const counts: Record<string, number> = { ALL: matched.length };
  for (const item of LEAD_STATUSES) counts[item] = 0;
  for (const { quotation } of matched) {
    const leadStatus = quotation.leadStatus ?? "NEW_REQUEST";
    counts[leadStatus] = (counts[leadStatus] ?? 0) + 1;
  }

  if (status !== "ALL") matched = matched.filter(({ quotation }) => quotation.leadStatus === status);

  matched.sort((a, b) => {
    if (sort === "oldest") return timestamp(a.quotation.createdAt) - timestamp(b.quotation.createdAt);
    if (sort === "customer") {
      return (a.quotation.buyerName || a.quotation.buyerEmail).localeCompare(b.quotation.buyerName || b.quotation.buyerEmail);
    }
    if (sort === "status") {
      return statusRank(a.quotation.leadStatus ?? "NEW_REQUEST") - statusRank(b.quotation.leadStatus ?? "NEW_REQUEST")
        || timestamp(b.quotation.createdAt) - timestamp(a.quotation.createdAt);
    }
    if (sort === "quantity") return b.quotation.quantity - a.quotation.quantity;
    if (sort === "followup") {
      const aDue = a.quotation.leadStatus === "FOLLOW_UP_REQUIRED";
      const bDue = b.quotation.leadStatus === "FOLLOW_UP_REQUIRED";
      if (aDue !== bDue) return aDue ? -1 : 1;
      return timestamp(a.row.follow_up_at) - timestamp(b.row.follow_up_at)
        || timestamp(b.quotation.createdAt) - timestamp(a.quotation.createdAt);
    }
    return timestamp(b.quotation.createdAt) - timestamp(a.quotation.createdAt);
  });

  const limit = Math.min(50, Math.max(1, Math.round(n(params.get("limit"), 12))));
  const total = matched.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(totalPages, Math.max(1, Math.round(n(params.get("page"), 1))));
  return {
    leads: matched.slice((page - 1) * limit, page * limit).map(({ quotation }) => quotation),
    counts,
    total,
    page,
    totalPages,
    limit,
  };
}

async function openQuotationRow(quotationId: string): Promise<Row> {
  const client = requireSupabase();
  const { data, error } = await client.from("quotations").select("*").eq("id", quotationId).maybeSingle();
  if (error) throw toApiError(error);
  if (!data) throw new ApiError("Quotation not found.", 404);
  const row = data as Row;
  if (isClosedQuotation(row) || row.order_id) {
    throw new ApiError("This quotation is already closed and can no longer be updated.", 422);
  }
  return row;
}

async function mappedAdminQuotation(quotationId: string, now = Date.now()) {
  const { quotationRows, ctx } = await fetchQuotationContext();
  const row = quotationRows.find((item) => s(item.id) === quotationId);
  if (!row) throw new ApiError("Quotation not found.", 404);
  return adminQuotationWithFollowUp(row, ctx, now);
}

function readPricingPayload(data: Record<string, unknown>): Row {
  return data.pricing && typeof data.pricing === "object" && !Array.isArray(data.pricing)
    ? data.pricing as Row
    : data;
}

function optionalText(value: unknown, field: string, label: string, maxLength: number) {
  const text = s(value);
  if (text.length > maxLength) throw validationError({ [field]: [`${label} must be ${maxLength} characters or less.`] });
  return text || null;
}

function boundedNumber(value: unknown, field: string, label: string, fallback: number, max?: number) {
  if (value === undefined || value === null || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || (max !== undefined && parsed > max)) {
    throw validationError({ [field]: [max !== undefined ? `${label} must be between 0 and ${max}.` : `${label} must be 0 or greater.`] });
  }
  return parsed;
}

async function persistAdminPricing(row: Row, data: Record<string, unknown>, isDraft: boolean) {
  const client = requireSupabase();
  const quotationId = s(row.id);
  const { data: itemRows, error: itemError } = await client
    .from("quotation_items")
    .select("*")
    .eq("quotation_id", quotationId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (itemError) throw toApiError(itemError);
  const items = (itemRows ?? []) as Row[];
  if (!items.length) throw new ApiError("This quotation has no requested items to price.", 422);

  const payload = readPricingPayload(data);
  const rawLines = Array.isArray(payload.items) ? payload.items : [];
  if (!rawLines.length) throw validationError({ pricing: ["Provide a unit price for each requested item."] });
  const providedPrices = new Map<string, number>();
  for (const value of rawLines) {
    if (!value || typeof value !== "object") continue;
    const line = value as Row;
    const itemId = s(line.itemId ?? line.id);
    if (!itemId) continue;
    const rawPrice = line.unitPrice;
    const price = rawPrice === undefined || rawPrice === null || rawPrice === "" ? 0 : Number(rawPrice);
    if (!Number.isFinite(price) || price < 0) {
      throw validationError({ pricing: ["Unit prices must be valid non-negative numbers."] });
    }
    providedPrices.set(itemId, round2(price));
  }

  const now = new Date().toISOString();
  const currency = s(row.quoted_currency, "CAD").toUpperCase() || "CAD";
  let totalQuantity = 0;
  const lines = items.map((item) => {
    const itemId = s(item.id);
    const quantity = Math.max(1, Math.round(n(item.quantity, 1)));
    const unitPrice = providedPrices.get(itemId) ?? 0;
    if (!isDraft && unitPrice <= 0) {
      throw validationError({ pricing: [`Enter a unit price for ${s(item.product_name) || "each requested item"}.`] });
    }
    totalQuantity += quantity;
    return { itemId, unitPrice, total: round2(unitPrice * quantity) };
  });
  const subtotal = round2(lines.reduce((sum, line) => sum + line.total, 0));
  const shipping = round2(boundedNumber(payload.shipping, "shipping", "Shipping", 0));
  const taxRate = boundedNumber(payload.taxRate, "taxRate", "Tax rate", 0, 100);
  const taxAmount = round2(subtotal * (taxRate / 100));
  const total = round2(subtotal + shipping + taxAmount);
  const deliveryTime = optionalText(payload.deliveryTime, "deliveryTime", "Delivery time", 200);
  const paymentTerms = optionalText(payload.paymentTerms, "paymentTerms", "Payment terms", 500);
  const notes = optionalText(payload.notes, "notes", "Notes", 2000);
  if (!isDraft && total <= 0) throw validationError({ pricing: ["The quotation total must be greater than zero."] });

  const pricing: QuotationPricing = {
    items: lines,
    unitPrice: round2(subtotal / Math.max(1, totalQuantity)),
    subtotal,
    shipping,
    taxRate,
    taxAmount,
    total,
    currency,
    deliveryTime,
    paymentTerms,
    notes,
    isDraft,
    preparedAt: isDraft ? null : now,
    updatedAt: now,
  };
  const productSubtotal = round2(subtotal);
  const averageUnit = round2(productSubtotal / Math.max(1, totalQuantity));
  const patch: Row = {
    pricing,
    quoted_currency: currency,
    lead_time: deliveryTime ?? (s(row.lead_time) || null),
    quoted_price: isDraft ? row.quoted_price ?? null : averageUnit,
    supplier_note: notes ?? (s(row.supplier_note) || null),
    quoted_by: "ADMIN",
    status: isDraft ? "UNDER_REVIEW" : "QUOTED",
    lead_status: isDraft ? "REVIEWING" : "QUOTED",
    rejection_reason: null,
    admin_decision: null,
    admin_decision_at: null,
    sent_at: null,
    sent_via: null,
    whats_app_opened_at: null,
    whats_app_sent_at: null,
    email_prepared_at: null,
    email_sent_at: null,
    updated_at: now,
    ...(isDraft ? {} : { responded_at: now }),
  };
  const { data: updated, error } = await client.from("quotations").update(patch).eq("id", quotationId).select("*").single();
  if (error) throw toApiError(error);
  return { row: updated as Row, pricing };
}

function quotaPricingReady(row: Row) {
  const pricing = mapPricing(row.pricing);
  return Boolean(pricing && !pricing.isDraft && pricing.total > 0);
}

async function logQuotationActivity(actor: Row, action: string, quotationId: string, detail: Record<string, unknown>) {
  try {
    await requireSupabase().from("activity_logs").insert({
      actor_id: s(actor.id),
      action,
      entity_type: "quotation",
      entity_id: quotationId,
      detail,
    });
  } catch {
    // Audit logging must not fail the admin action.
  }
}

async function resolveBuyerId(row: Row) {
  const direct = s(row.buyer_id);
  if (direct) return direct;
  const email = s(row.buyer_email).toLowerCase();
  if (!email) return null;
  const client = requireSupabase();
  const { data, error } = await client.from("profiles").select("id,email").eq("role", "BUYER");
  if (error) return null;
  const match = ((data ?? []) as Row[]).find((profile) => s(profile.email).toLowerCase() === email);
  return match ? s(match.id) : null;
}

async function resolveSupplierId(row: Row) {
  const direct = s(row.supplier_id);
  if (direct) return direct;
  const email = s(row.supplier_email).toLowerCase();
  if (!email) return null;
  const client = requireSupabase();
  const { data, error } = await client.from("profiles").select("id,email").eq("role", "SUPPLIER");
  if (error) return null;
  const match = ((data ?? []) as Row[]).find((profile) => s(profile.email).toLowerCase() === email);
  return match ? s(match.id) : null;
}

async function notifyAccount(userId: string | null, title: string, message: string, link: string) {
  if (!userId) return;
  try {
    await requireSupabase().from("notifications").insert({
      user_id: userId,
      title,
      message,
      link,
      read: false,
    });
  } catch {
    // Notification delivery is best effort.
  }
}

async function notifyBuyer(row: Row, title: string, message: string, link = "/account/quotations") {
  await notifyAccount(await resolveBuyerId(row), title, message, link);
}

async function notifySupplier(row: Row, title: string, message: string) {
  await notifyAccount(await resolveSupplierId(row), title, message, "/dashboard/quotations");
}

export async function saveAdminQuotationPricing(quotationId: string, data: Record<string, unknown>) {
  const admin = await requireRole("ADMIN");
  const row = await openQuotationRow(quotationId);
  const payload = readPricingPayload(data);
  const isDraft = b(payload.isDraft);
  const { row: updated } = await persistAdminPricing(row, data, isDraft);
  await logQuotationActivity(admin, isDraft ? "QUOTATION_PRICING_DRAFT_SAVED" : "QUOTATION_PRICING_PREPARED", quotationId, {
    reference: s(updated.reference),
    total: n((updated.pricing as Row | undefined)?.total),
    isDraft,
  });
  const quotation = await mappedAdminQuotation(quotationId);
  return {
    quotation,
    message: isDraft ? "Pricing draft saved." : "Pricing prepared. Review and send it to the buyer when ready.",
  };
}

export async function sendAdminQuotationPricing(quotationId: string, data: Record<string, unknown>) {
  const admin = await requireRole("ADMIN");
  const row = await openQuotationRow(quotationId);
  const buyerId = await resolveBuyerId(row);
  if (b(row.is_guest, !row.buyer_id) || !buyerId) {
    throw new ApiError("Send pricing is available only for quotations linked to a registered buyer account.", 422);
  }
  const saved = await persistAdminPricing(row, data, false);
  const now = new Date().toISOString();
  const client = requireSupabase();
  const { error } = await client
    .from("quotations")
    .update({
      status: "QUOTED",
      lead_status: "QUOTED",
      sent_at: now,
      sent_via: "DASHBOARD",
      admin_decision: "APPROVED",
      admin_decision_at: now,
      updated_at: now,
    })
    .eq("id", quotationId);
  if (error) throw toApiError(error);
  await notifyAccount(buyerId, "Quotation ready for review", `Quotation ${s(saved.row.reference)} is ready in your dashboard. Review it and place your order when ready.`, "/account/quotations");
  await logQuotationActivity(admin, "QUOTATION_PRICING_SENT_TO_DASHBOARD", quotationId, {
    reference: s(saved.row.reference),
    total: saved.pricing.total,
  });
  const quotation = await mappedAdminQuotation(quotationId);
  return { quotation, message: "Pricing sent to the buyer dashboard. The buyer can now place the order." };
}

async function markQuotationChannelPrepared(quotationId: string, field: "whats_app_opened_at" | "email_prepared_at", action: string) {
  const admin = await requireRole("ADMIN");
  const row = await openQuotationRow(quotationId);
  if (!quotaPricingReady(row)) {
    throw new ApiError("Prepare and save final pricing before sending the quotation.", 422);
  }
  const now = new Date().toISOString();
  const { error } = await requireSupabase().from("quotations").update({ [field]: now, updated_at: now }).eq("id", quotationId);
  if (error) throw toApiError(error);
  await logQuotationActivity(admin, action, quotationId, { reference: s(row.reference) });
  return { quotation: await mappedAdminQuotation(quotationId) };
}

export async function markAdminQuotationWhatsAppOpened(quotationId: string) {
  return markQuotationChannelPrepared(quotationId, "whats_app_opened_at", "QUOTATION_WHATSAPP_OPENED");
}

export async function markAdminQuotationEmailPrepared(quotationId: string) {
  return markQuotationChannelPrepared(quotationId, "email_prepared_at", "QUOTATION_EMAIL_PREPARED");
}

export async function markAdminQuotationSent(quotationId: string, data: Record<string, unknown>) {
  const admin = await requireRole("ADMIN");
  const row = await openQuotationRow(quotationId);
  if (!quotaPricingReady(row)) {
    throw new ApiError("Prepare and save final pricing before marking the quotation as sent.", 422);
  }
  const via = s(data.via).toUpperCase();
  if (via !== "WHATSAPP" && via !== "EMAIL") throw validationError({ via: ["Choose WhatsApp or email."] });
  const now = new Date().toISOString();
  const patch: Row = {
    status: "QUOTED",
    lead_status: "QUOTED",
    sent_at: now,
    sent_via: via,
    admin_decision: "APPROVED",
    admin_decision_at: row.admin_decision_at ?? now,
    responded_at: row.responded_at ?? now,
    rejection_reason: null,
    updated_at: now,
    ...(via === "WHATSAPP" ? { whats_app_sent_at: now } : { email_sent_at: now }),
  };
  const { error } = await requireSupabase().from("quotations").update(patch).eq("id", quotationId);
  if (error) throw toApiError(error);
  await notifyBuyer(row, "Quotation sent", `Quotation ${s(row.reference)} was sent to you.`);
  await logQuotationActivity(admin, "QUOTATION_MARKED_SENT", quotationId, { reference: s(row.reference), via });
  const quotation = await mappedAdminQuotation(quotationId);
  return { quotation, message: `Quotation marked as sent via ${via === "WHATSAPP" ? "WhatsApp" : "email"}.` };
}

export async function getAdminBuyerQuotations(params: URLSearchParams) {
  await requireRole("ADMIN");
  const { quotationRows, ctx } = await fetchQuotationContext();
  const now = Date.now();
  const all = quotationRows
    .map((row) => adminQuotationWithFollowUp(row, ctx, now))
    .sort((a, b) => timestamp(b.createdAt) - timestamp(a.createdAt));
  const counts: Record<string, number> = { ALL: all.length, NEW: 0, RESPONDED: 0, ACCEPTED: 0, DECLINED: 0 };
  for (const quotation of all) {
    if (quotation.status === "NEW") counts.NEW += 1;
    else if (quotation.status === "RESPONDED") counts.RESPONDED += 1;
    else if (quotation.status === "ACCEPTED") counts.ACCEPTED += 1;
    else if (quotation.status === "DECLINED" || quotation.status === "EXPIRED") counts.DECLINED += 1;
  }
  const status = s(params.get("status"), "ALL").toUpperCase();
  if (!["ALL", "NEW", "RESPONDED", "ACCEPTED", "DECLINED"].includes(status)) {
    throw validationError({ status: ["Select a valid quotation status."] });
  }
  const quotations = status === "ALL"
    ? all
    : all.filter((quotation) => status === "DECLINED"
      ? quotation.status === "DECLINED" || quotation.status === "EXPIRED"
      : quotation.status === status);
  return { quotations, counts };
}

function parseValidUntil(value: unknown) {
  const text = s(value);
  if (!text) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw validationError({ validUntil: ["Enter a valid date."] });
  const date = new Date(`${text}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== text) {
    throw validationError({ validUntil: ["Enter a valid date."] });
  }
  return text;
}

export async function approveAdminBuyerQuotation(quotationId: string, data: Record<string, unknown>) {
  const admin = await requireRole("ADMIN");
  const client = requireSupabase();
  const row = await openQuotationRow(quotationId);
  const existingSupplier = s(row.supplier_id);
  const requestedSupplier = s(data.supplierId);
  const supplierId = requestedSupplier || existingSupplier;
  if (!supplierId) throw validationError({ supplierId: ["Select a supplier for this unassigned request."] });
  if (!existingSupplier || requestedSupplier !== existingSupplier) {
    const { data: supplier, error } = await client
      .from("profiles")
      .select("id,role,active")
      .eq("id", supplierId)
      .eq("role", "SUPPLIER")
      .maybeSingle();
    if (error) throw toApiError(error);
    if (!supplier) throw validationError({ supplierId: ["Select a valid supplier."] });
    if (!b((supplier as Row).active, true)) throw validationError({ supplierId: ["Select an active supplier."] });
  }

  const quotedPrice = Number(data.quotedPrice);
  if (!Number.isFinite(quotedPrice) || quotedPrice <= 0) {
    throw validationError({ quotedPrice: ["Enter a valid unit price."] });
  }
  const unitPrice = round2(quotedPrice);
  const leadTime = optionalText(data.quotedLeadTime, "quotedLeadTime", "Lead time", 200);
  if (!leadTime) throw validationError({ quotedLeadTime: ["Enter a lead time."] });
  const availability = optionalText(data.quotedAvailability, "quotedAvailability", "Availability", 120);
  if (!availability) throw validationError({ quotedAvailability: ["Enter availability."] });
  const delivery = optionalText(data.quotedDelivery, "quotedDelivery", "Delivery", 200);
  const validUntil = parseValidUntil(data.validUntil);
  const responseMessage = optionalText(data.responseMessage, "responseMessage", "Response message", 2000);

  const { data: itemRows, error: itemError } = await client
    .from("quotation_items")
    .select("*")
    .eq("quotation_id", quotationId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (itemError) throw toApiError(itemError);
  const items = (itemRows ?? []) as Row[];
  const totalQuantity = items.length
    ? items.reduce((sum, item) => sum + Math.max(1, Math.round(n(item.quantity, 1))), 0)
    : Math.max(1, Math.round(n(row.quantity, 1)));
  const currency = s(row.quoted_currency, "CAD").toUpperCase() || "CAD";
  const lines = items.map((item) => {
    const quantity = Math.max(1, Math.round(n(item.quantity, 1)));
    return { itemId: s(item.id), unitPrice, total: round2(unitPrice * quantity) };
  });
  const subtotal = round2(unitPrice * totalQuantity);
  const now = new Date().toISOString();
  const pricing: QuotationPricing = {
    items: lines,
    unitPrice,
    subtotal,
    shipping: 0,
    taxRate: 0,
    taxAmount: 0,
    total: subtotal,
    currency,
    deliveryTime: delivery ?? leadTime,
    paymentTerms: null,
    notes: responseMessage,
    isDraft: false,
    preparedAt: now,
    updatedAt: now,
  };
  const patch: Row = {
    supplier_id: supplierId,
    pricing,
    quoted_currency: currency,
    quoted_price: unitPrice,
    lead_time: leadTime,
    quoted_availability: availability,
    valid_until: validUntil,
    supplier_note: responseMessage,
    quoted_by: "ADMIN",
    admin_decision: "APPROVED",
    admin_decision_at: now,
    rejection_reason: null,
    status: "QUOTED",
    lead_status: "QUOTED",
    responded_at: now,
    sent_at: now,
    sent_via: "DASHBOARD",
    updated_at: now,
  };
  const { data: updated, error } = await client.from("quotations").update(patch).eq("id", quotationId).select("*").single();
  if (error) throw toApiError(error);
  const updatedRow = updated as Row;
  await notifyBuyer(updatedRow, "Quotation approved", `Quotation ${s(updatedRow.reference)} has been approved. Review the pricing and place your order when ready.`);
  await notifySupplier(updatedRow, "Quotation sent", `You have been assigned ${s(updatedRow.reference)} with pricing ready for the buyer.`);
  await logQuotationActivity(admin, "BUYER_QUOTATION_APPROVED", quotationId, {
    reference: s(updatedRow.reference),
    supplierId,
    unitPrice,
    total: subtotal,
  });
  const quotation = adminQuotationView(mapQuotation(updatedRow, (await fetchQuotationContext()).ctx));
  return { quotation, message: "Quotation approved and sent to the buyer." };
}

export async function rejectAdminBuyerQuotation(quotationId: string, data: Record<string, unknown>) {
  const admin = await requireRole("ADMIN");
  const client = requireSupabase();
  const row = await openQuotationRow(quotationId);
  const reason = optionalText(data.reason ?? data.rejectionReason, "reason", "Rejection reason", 1000);
  if (!reason || reason.length < 5) {
    throw validationError({ reason: ["Enter a rejection reason of at least 5 characters."] });
  }
  const now = new Date().toISOString();
  const { error } = await client
    .from("quotations")
    .update({
      status: "DECLINED",
      lead_status: "CLOSED",
      rejection_reason: reason,
      admin_decision: "REJECTED",
      admin_decision_at: now,
      updated_at: now,
    })
    .eq("id", quotationId);
  if (error) throw toApiError(error);
  const inquiryId = s(row.inquiry_id);
  if (inquiryId) {
    try {
      await client.from("inquiries").update({ status: "CLOSED", updated_at: now }).eq("id", inquiryId);
    } catch {
      // Inquiry status sync is best effort.
    }
  }
  await notifyBuyer(row, "Quotation declined", `Quotation ${s(row.reference)} was declined. Reason: ${reason}`);
  await notifySupplier(row, "Quotation declined", `Quotation ${s(row.reference)} was declined by the review team.`);
  await logQuotationActivity(admin, "BUYER_QUOTATION_REJECTED", quotationId, {
    reference: s(row.reference),
    reason,
  });
  const quotation = await mappedAdminQuotation(quotationId);
  return { quotation, message: "Quotation rejected." };
}

export async function getAdminSupplierQuotations(params: URLSearchParams) {
  await requireRole("ADMIN");
  const status = s(params.get("status"), "PENDING").toUpperCase();
  if (status !== "ALL" && !SUPPLIER_QUOTATION_STATUSES.includes(status)) {
    throw validationError({ status: ["Select a valid supplier quotation status."] });
  }
  const { raw, ctx } = await fetchProductContext();
  const submitted = raw.filter((row) => Boolean(row.submitted_at));
  const counts: Record<string, number> = { PENDING: 0, APPROVED: 0, REJECTED: 0, ALL: submitted.length };
  for (const row of submitted) {
    const productStatus = s(row.status).toUpperCase();
    if (productStatus in counts) counts[productStatus] += 1;
  }
  const selected = status === "ALL" ? submitted : submitted.filter((row) => s(row.status).toUpperCase() === status);
  const products = selected
    .map((row) => mapProduct(row, ctx))
    .sort((a, b) => timestamp(b.submittedAt ?? b.updatedAt) - timestamp(a.submittedAt ?? a.updatedAt));
  return { products, counts };
}
