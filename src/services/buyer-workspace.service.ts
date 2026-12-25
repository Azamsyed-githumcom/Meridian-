import { requireSupabase } from "@/lib/supabase.js";
import { currentProfile, requireRole } from "@/services/auth.service.js";
import {
  fetchOrderContext,
  fetchProductContext,
  fetchProductImagesMap,
  fetchPublicSuppliersMap,
  fetchQuotationContext,
  fetchRows,
} from "@/services/context.js";
import { ApiError, toApiError, validationError } from "@/services/errors.js";
import {
  b,
  buyerOrderView,
  buyerQuotationView,
  mapInquiry,
  mapOrder,
  mapProduct,
  mapQuotation,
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

function isQuoteReady(quote: BuyerQuotation): boolean {
  return quote.status === "RESPONDED"
    && Boolean(quote.pricing && !quote.pricing.isDraft)
    && quote.leadStatus !== "CLOSED";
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

async function fetchBuyerScopedInquiries(profile: Row): Promise<Inquiry[]> {
  const [inquiryRows, quotationRows, products, productImages, publicSuppliers] = await Promise.all([
    fetchRows("inquiries", "*", "created_at", false),
    fetchRows("quotations", "id,inquiry_id,reference,status,admin_decision,quoted_price,lead_time,rejection_reason,responded_at", "created_at", false),
    fetchRows("products", "id,name,slug,part_number"),
    fetchProductImagesMap(),
    fetchPublicSuppliersMap(),
  ]);

  const myInquiries = inquiryRows.filter((row) => belongsToBuyer(row, profile, "email"));
  const productMap = new Map(products.map((row) => [s(row.id), row]));
  const profileMap = new Map<string, Row>([[s(profile.id), profile]]);
  for (const [userId, supplier] of publicSuppliers) {
    if (!profileMap.has(userId)) {
      profileMap.set(userId, {
        id: userId,
        name: s(supplier.profile_name) || s(supplier.contact_name) || s(supplier.company_name),
        company: s(supplier.profile_company) || s(supplier.company_name),
        city: s(supplier.profile_city) || s(supplier.city),
        country: s(supplier.profile_country) || s(supplier.country),
        role: "SUPPLIER",
        active: true,
        email: "",
      });
    }
  }

  return myInquiries
    .map((row) =>
      mapInquiry(row, {
        products: productMap,
        productImages,
        profiles: profileMap,
        suppliers: publicSuppliers,
        quotations: quotationRows,
      }),
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

async function fetchBuyerScopedQuotations(profile: Row): Promise<BuyerQuotation[]> {
  const { ctx, quotationRows } = await fetchQuotationContext();
  return quotationRows
    .filter((row) => belongsToBuyer(row, profile, "buyer_email"))
    .map((row) => buyerQuotationView(mapQuotation(row, ctx), ctx))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

async function fetchBuyerScopedOrders(profile: Row): Promise<BuyerOrder[]> {
  const { ctx, orderRows } = await fetchOrderContext();
  return orderRows
    .filter((row) => belongsToBuyer(row, profile, "buyer_email"))
    .map((row) => buyerOrderView(mapOrder(row, ctx), ctx))
    .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());
}

export async function getBuyerNavCounts(): Promise<BuyerNavCounts> {
  const profile = await requireRole("BUYER");
  const [inquiries, quotations, orders] = await Promise.all([
    fetchBuyerScopedInquiries(profile),
    fetchBuyerScopedQuotations(profile),
    fetchBuyerScopedOrders(profile),
  ]);
  return {
    openInquiries: inquiries.filter((inquiry) => inquiry.status === "NEW").length,
    quotesReady: quotations.filter(isQuoteReady).length,
    activeOrders: orders.filter((order) => !["DELIVERED", "CANCELLED"].includes(order.status)).length,
  };
}

export async function getBuyerOverview(): Promise<BuyerOverview> {
  const profile = await requireRole("BUYER");
  const [inquiries, quotations, orders, productData] = await Promise.all([
    fetchBuyerScopedInquiries(profile),
    fetchBuyerScopedQuotations(profile),
    fetchBuyerScopedOrders(profile),
    fetchProductContext(),
  ]);

  const activeOrders = orders.filter((order) => !["DELIVERED", "CANCELLED"].includes(order.status));
  const nonCancelledOrders = orders.filter((order) => order.status !== "CANCELLED");
  const recommendedProducts = productData.raw
    .filter((row) => s(row.status).toUpperCase() === "APPROVED" && b(row.is_published))
    .map((row) => mapProduct(row, productData.ctx))
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.views - a.views)
    .slice(0, 4);

  return {
    metrics: {
      openInquiries: inquiries.filter((inquiry) => inquiry.status === "NEW").length,
      respondedQuotes: quotations.filter(isQuoteReady).length,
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
  const inquiries = await fetchBuyerScopedInquiries(profile);
  return { inquiries };
}

export async function getBuyerQuotations() {
  const profile = await requireRole("BUYER");
  const quotations = await fetchBuyerScopedQuotations(profile);
  return { quotations };
}

export async function updateBuyerQuotationStatus(quotationId: string, data: Record<string, unknown>) {
  const profile = await requireRole("BUYER");
  const status = s(data.status).toUpperCase();
  if (status !== "ACCEPTED" && status !== "DECLINED") {
    throw validationError({ status: ["Status must be ACCEPTED or DECLINED."] });
  }

  const client = requireSupabase();
  if (status === "ACCEPTED") {
    const { data: quoteRow, error: checkError } = await client
      .from("quotations")
      .select("id,pricing")
      .eq("id", quotationId)
      .maybeSingle();
    if (checkError) throw toApiError(checkError);
    if (!quoteRow) throw new ApiError("Quotation not found.", 404);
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

  const quotations = await fetchBuyerScopedQuotations(profile);
  const quotation = quotations.find((item) => item.id === quotationId);
  if (!quotation) throw new ApiError("Quotation not found.", 404);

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
  const orders = await fetchBuyerScopedOrders(profile);
  return { orders };
}
