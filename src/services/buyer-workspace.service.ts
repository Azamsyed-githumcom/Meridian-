import { requireSupabase } from "@/lib/supabase.js";
import { currentProfile, requireRole } from "@/services/auth.service.js";
import {
  buildOrderContext,
  buildProductContext,
  buildQuotationContext,
  fetchProductImagesMap,
  fetchPublicSuppliersMap,
  fetchRowsIn,
  directoryProfiles,
} from "@/services/context.js";
import { ApiError, toApiError, validationError } from "@/services/errors.js";
import {
  b,
  buyerOrderView,
  buyerQuotationView,
  mapLeadStatus,
  mapInquiry,
  mapOrder,
  mapPricing,
  mapProduct,
  mapQuotation,
  mapQuotationStatus,
  n,
  s,
  type Row,
} from "@/services/mappers.js";
import type { BuyerNavCounts, BuyerOrder, BuyerOverview, BuyerQuotation, Inquiry } from "@/utils/types.js";

function belongsToBuyer(row: Row, profile: Row, emailKey: string): boolean {
  const buyerId = s(row.buyer_id);
  const myId = s(profile.id);
  if (buyerId) return buyerId === myId;
  const myEmail = s(profile.email).toLowerCase();
  const rowEmail = s(row[emailKey]).toLowerCase();
  return Boolean(myEmail && rowEmail && rowEmail === myEmail);
}

function isQuotationRowReady(row: Row): boolean {
  if (mapQuotationStatus(row.status) !== "RESPONDED") return false;
  if (mapLeadStatus(row) === "CLOSED") return false;
  const pricing = mapPricing(row.pricing);
  return Boolean(pricing && !pricing.isDraft);
}

function normalizeQuotationItems(rawItems: unknown): Record<string, unknown>[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.map((entry) => {
    const item = (entry && typeof entry === "object" ? entry : {}) as Record<string, unknown>;
    const name = s(item.name || item.productName, "Sourcing request");
    return {
      productId: s(item.productId) || null,
      name,
      productName: s(item.productName || item.name, name),
      slug: s(item.slug) || null,
      partNumber: s(item.partNumber) || null,
      manufacturer: s(item.manufacturer) || null,
      model: s(item.model) || null,
      quantity: Math.max(1, Math.round(n(item.quantity, 1))),
      targetPrice: item.targetPrice !== undefined && item.targetPrice !== null && item.targetPrice !== ""
        ? item.targetPrice
        : null,
      specifications: Array.isArray(item.specifications) ? item.specifications : [],
      image: s(item.image) || null,
      note: s(item.note || item.notes) || null,
      notes: s(item.notes || item.note) || null,
    };
  });
}

async function fetchBuyerRows(
  table: string,
  select: string,
  profile: Row,
  emailKey: string,
): Promise<Row[]> {
  const client = requireSupabase();
  const [owned, legacy] = await Promise.all([
    client.from(table).select(select).eq("buyer_id", s(profile.id)),
    client.from(table).select(select).is("buyer_id", null),
  ]);
  if (owned.error) throw toApiError(owned.error);
  if (legacy.error) throw toApiError(legacy.error);
  const rows = [...((owned.data ?? []) as Row[]), ...((legacy.data ?? []) as Row[])];
  const seen = new Set<string>();
  return rows.filter((row) => {
    const id = s(row.id);
    if (seen.has(id) || !belongsToBuyer(row, profile, emailKey)) return false;
    seen.add(id);
    return true;
  });
}

async function fetchBuyerQuoteSummaryRows(profile: Row): Promise<Row[]> {
  return fetchBuyerRows(
    "quotations",
    "id,inquiry_id,reference,status,admin_decision,quoted_price,lead_time,rejection_reason,responded_at,buyer_id,buyer_email",
    profile,
    "buyer_email",
  );
}

async function mapBuyerInquiries(
  profile: Row,
  inquiryRows: Row[],
  quotationRows?: Row[],
): Promise<Inquiry[]> {
  if (!inquiryRows.length) return [];
  const productIds = inquiryRows.map((row) => s(row.product_id));
  const [products, productImages, publicSuppliers, quotes] = await Promise.all([
    fetchRowsIn("products", "id,name,slug,part_number", "id", productIds),
    fetchProductImagesMap(productIds),
    fetchPublicSuppliersMap(),
    quotationRows ? Promise.resolve(quotationRows) : fetchBuyerQuoteSummaryRows(profile),
  ]);
  const productMap = new Map(products.map((row) => [s(row.id), row]));
  const profiles = directoryProfiles(publicSuppliers, profile);
  return inquiryRows
    .map((row) =>
      mapInquiry(row, {
        products: productMap,
        productImages,
        profiles,
        suppliers: publicSuppliers,
        quotations: quotes,
      }),
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

async function mapBuyerQuotations(profile: Row, quotationRows: Row[]): Promise<BuyerQuotation[]> {
  if (!quotationRows.length) return [];
  const ctx = await buildQuotationContext(quotationRows, { profile });
  return quotationRows
    .map((row) => buyerQuotationView(mapQuotation(row, ctx), ctx))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

async function mapBuyerOrders(profile: Row, orderRows: Row[]): Promise<BuyerOrder[]> {
  if (!orderRows.length) return [];
  const ctx = await buildOrderContext(orderRows, { profile });
  return orderRows
    .map((row) => buyerOrderView(mapOrder(row, ctx), ctx))
    .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());
}

export async function createQuotationRequest(input: Record<string, unknown>) {
  const client = requireSupabase();
  const profile = await currentProfile().catch(() => null);
  const buyerName = s(input.buyerName || input.name || profile?.name);
  const buyerEmail = s(input.buyerEmail || input.email || profile?.email).toLowerCase();
  const buyerPhone = s(input.buyerPhone || input.phone || profile?.phone);
  const buyerCompany = s(input.buyerCompany || input.company || profile?.company);
  const country = s(input.country || profile?.country);
  const destination = s(input.destination || input.deliveryLocation || country);
  const message = s(input.message);
  const items = normalizeQuotationItems(input.items);

  const errors: Record<string, string[]> = {};
  if (!buyerName) errors.name = ["Full name is required."];
  if (!buyerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
    errors.email = ["A valid email address is required."];
  }
  if (!message && items.length === 0) {
    errors.message = ["Please describe the parts you need or add items to your request."];
  }
  if (Object.keys(errors).length) throw validationError(errors);

  const payload: Record<string, unknown> = {
    buyerName,
    buyerEmail,
    buyerPhone,
    buyerCompany,
    country,
    destination,
    deliveryLocation: destination,
    message,
    productId: s(input.productId) || undefined,
    productName: s(input.productName) || items[0]?.name || undefined,
    category: s(input.category) || undefined,
    supplierId: s(input.supplierId) || undefined,
    submissionId: s(input.submissionId) || undefined,
    quantity: input.quantity !== undefined ? Math.max(1, Math.round(n(input.quantity, 1))) : undefined,
    targetPrice: input.targetPrice ?? undefined,
    partNumber: s(input.partNumber) || undefined,
    items,
  };

  const { data, error } = await client.rpc("create_quotation", { p_payload: payload });
  if (error) throw toApiError(error);
  const res = (data ?? {}) as Row;
  const reference = s(res.reference);
  const id = s(res.quotationId);
  const itemCount = Math.max(1, n(res.itemCount, items.length || 1));
  const totalQuantity = Math.max(
    1,
    n(res.totalQuantity, items.reduce((sum, item) => sum + Math.max(1, n(item.quantity, 1)), 0) || 1),
  );
  const createdAt = s(res.createdAt) || new Date().toISOString();

  return {
    status: "ok",
    reference,
    duplicate: Boolean(res.duplicate),
    message: s(res.message) || `Quotation request ${reference} received.`,
    quotation: {
      id,
      reference,
      createdAt,
      itemCount,
      totalQuantity,
    },
  };
}

export async function getBuyerNavCounts(): Promise<BuyerNavCounts> {
  const profile = await requireRole("BUYER");
  const [inquiries, quotations, orders] = await Promise.all([
    fetchBuyerRows("inquiries", "id,status,buyer_id,email", profile, "email"),
    fetchBuyerRows("quotations", "id,status,lead_status,pricing,buyer_id,buyer_email", profile, "buyer_email"),
    fetchBuyerRows("orders", "id,status,buyer_id,buyer_email", profile, "buyer_email"),
  ]);
  return {
    openInquiries: inquiries.filter((row) => s(row.status, "NEW").toUpperCase() === "NEW").length,
    quotesReady: quotations.filter(isQuotationRowReady).length,
    activeOrders: orders.filter((row) => !["DELIVERED", "CANCELLED"].includes(s(row.status, "PENDING").toUpperCase())).length,
  };
}

export async function getBuyerOverview(): Promise<BuyerOverview> {
  const profile = await requireRole("BUYER");
  const client = requireSupabase();
  const [inquiryRows, quotationRows, orderRows, recommendedRes] = await Promise.all([
    fetchBuyerRows("inquiries", "*", profile, "email"),
    fetchBuyerRows("quotations", "*", profile, "buyer_email"),
    fetchBuyerRows("orders", "*", profile, "buyer_email"),
    client
      .from("products")
      .select("*")
      .eq("status", "APPROVED")
      .eq("is_published", true)
      .order("featured", { ascending: false })
      .order("views", { ascending: false })
      .limit(4),
  ]);
  if (recommendedRes.error) throw toApiError(recommendedRes.error);
  const recommendedRows = (recommendedRes.data ?? []) as Row[];

  const [inquiries, quotations, orders, productCtx] = await Promise.all([
    mapBuyerInquiries(profile, inquiryRows, quotationRows),
    mapBuyerQuotations(profile, quotationRows),
    mapBuyerOrders(profile, orderRows),
    buildProductContext(recommendedRows, { profile }),
  ]);

  const activeOrders = orders.filter((order) => !["DELIVERED", "CANCELLED"].includes(order.status));
  const nonCancelledOrders = orders.filter((order) => order.status !== "CANCELLED");
  const recommendedProducts = recommendedRows
    .map((row) => mapProduct(row, productCtx))
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.views - a.views)
    .slice(0, 4);

  return {
    metrics: {
      openInquiries: inquiries.filter((inquiry) => inquiry.status === "NEW").length,
      respondedQuotes: quotationRows.filter(isQuotationRowReady).length,
      activeOrders: activeOrders.length,
      totalOrders: orders.length,
      totalSpend: Math.round(nonCancelledOrders.reduce((sum, order) => sum + order.total, 0) * 100) / 100,
      inTransit: orders.filter((order) => ["CONFIRMED", "PROCESSING", "SHIPPED"].includes(order.status)).length,
    },
    recentInquiries: inquiries.slice(0, 6),
    recentQuotations: quotations.slice(0, 6),
    recentOrders: orders.slice(0, 6),
    recommendedProducts,
  };
}

export async function getBuyerInquiries() {
  const profile = await requireRole("BUYER");
  const inquiryRows = await fetchBuyerRows("inquiries", "*", profile, "email");
  const inquiries = await mapBuyerInquiries(profile, inquiryRows);
  return { inquiries };
}

export async function getBuyerQuotations() {
  const profile = await requireRole("BUYER");
  const rows = await fetchBuyerRows("quotations", "*", profile, "buyer_email");
  const quotations = await mapBuyerQuotations(profile, rows);
  return { quotations };
}

export async function updateBuyerQuotationStatus(quotationId: string, data: Record<string, unknown>) {
  const profile = await requireRole("BUYER");
  const status = s(data.status).toUpperCase();
  if (status !== "ACCEPTED" && status !== "DECLINED") {
    throw validationError({ status: ["Status must be ACCEPTED or DECLINED."] });
  }

  const client = requireSupabase();
  const { data: quoteRow, error: checkError } = await client
    .from("quotations")
    .select("*")
    .eq("id", quotationId)
    .maybeSingle();
  if (checkError) throw toApiError(checkError);
  if (!quoteRow || !belongsToBuyer(quoteRow as Row, profile, "buyer_email")) {
    throw new ApiError("Quotation not found.", 404);
  }
  if (status === "ACCEPTED") {
    const pricing = (quoteRow as Row).pricing as Row | null;
    if (pricing && b(pricing.isDraft)) {
      throw new ApiError("This quotation is still being prepared and cannot be accepted yet.", 422);
    }
  }

  const { data: result, error } = await client.rpc("accept_quotation", {
    p_quotation_id: quotationId,
    p_status: status,
  });
  if (error) throw toApiError(error);

  const { data: refreshed, error: refreshError } = await client
    .from("quotations")
    .select("*")
    .eq("id", quotationId)
    .maybeSingle();
  if (refreshError) throw toApiError(refreshError);
  if (!refreshed) throw new ApiError("Quotation not found.", 404);
  const row = refreshed as Row;
  const ctx = await buildQuotationContext([row], { profile });
  const quotation = buyerQuotationView(mapQuotation(row, ctx), ctx);

  const res = (result ?? {}) as Row;
  return {
    quotation,
    orderId: s(res.orderId) || undefined,
    orderNumber: s(res.orderNumber) || undefined,
    duplicate: Boolean(res.duplicate),
    message: s(res.message) || (status === "ACCEPTED" ? "Quotation accepted and order created." : "Quotation declined."),
  };
}

export async function getBuyerOrders() {
  const profile = await requireRole("BUYER");
  const rows = await fetchBuyerRows("orders", "*", profile, "buyer_email");
  const orders = await mapBuyerOrders(profile, rows);
  return { orders };
}
