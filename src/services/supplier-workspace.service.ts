import { requireSupabase } from "@/lib/supabase.js";
import { requireRole } from "@/services/auth.service.js";
import {
  buildOrderContext,
  buildQuotationContext,
  fetchProductImagesMap,
  fetchRowsIn,
} from "@/services/context.js";
import { ApiError, toApiError, validationError } from "@/services/errors.js";
import {
  b,
  defaultSettings,
  mapActivity,
  mapConversation,
  mapInquiry,
  mapNotification,
  mapOrder,
  mapPayout,
  mapProduct,
  mapQuotation,
  mapQuotationStatus,
  mapSettings,
  n,
  s,
  type Row,
} from "@/services/mappers.js";
import type {
  OrderStatus,
  SupplierConversation,
  SupplierOrder,
  SupplierOverview,
  SupplierQuotation,
  SupplierSettings,
} from "@/utils/types.js";

const ORDER_STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
const QUOTATION_TABS = ["ALL", "NEW", "RESPONDED", "ACCEPTED", "DECLINED"] as const;
const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function pageParams(params: URLSearchParams) {
  const page = Math.max(1, Math.round(n(params.get("page"), 1)));
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.round(n(params.get("limit"), DEFAULT_PAGE_SIZE))));
  return { page, limit, from: (page - 1) * limit, to: page * limit - 1 };
}

function likePattern(q: string): string {
  return JSON.stringify(`%${q}%`);
}

function buildMonthlySeries(orders: SupplierOrder[]) {
  const now = new Date();
  const buckets: { key: string; label: string; revenue: number; orders: number }[] = [];
  for (let offset = 11; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const label = date.toLocaleDateString("en-CA", { month: "short" });
    buckets.push({ key, label, revenue: 0, orders: 0 });
  }
  const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const order of orders) {
    if (order.status === "CANCELLED") continue;
    const placed = new Date(order.placedAt);
    if (Number.isNaN(placed.getTime())) continue;
    const key = `${placed.getFullYear()}-${String(placed.getMonth() + 1).padStart(2, "0")}`;
    const bucket = byKey.get(key);
    if (!bucket) continue;
    bucket.orders += 1;
    bucket.revenue = round2(bucket.revenue + order.total);
  }
  return buckets.map(({ label, revenue, orders: count }) => ({ label, revenue, orders: count }));
}

function computePaymentSummary(orders: SupplierOrder[], payoutRows: Row[]) {
  const activeOrders = orders.filter((order) => order.status !== "CANCELLED");
  const paidOrders = activeOrders.filter((order) => order.paymentStatus === "PAID");
  const unpaidOrders = activeOrders.filter((order) => order.paymentStatus === "UNPAID");

  const grossRevenue = round2(paidOrders.reduce((sum, order) => sum + order.total, 0));
  const netEarnings = round2(grossRevenue * 0.92);
  const platformFee = round2(grossRevenue - netEarnings);
  const paidOut = round2(
    payoutRows
      .filter((row) => s(row.status).toUpperCase() === "PAID")
      .reduce((sum, row) => sum + n(row.amount), 0),
  );
  const pendingPayout = round2(
    payoutRows
      .filter((row) => ["PENDING", "PROCESSING"].includes(s(row.status).toUpperCase()))
      .reduce((sum, row) => sum + n(row.amount), 0),
  );
  const availableBalance = Math.max(0, round2(netEarnings - paidOut - pendingPayout));
  const unpaid = round2(unpaidOrders.reduce((sum, order) => sum + order.total, 0));

  return {
    grossRevenue,
    platformFee,
    netEarnings,
    paidOut,
    pendingPayout,
    availableBalance,
    unpaid,
  };
}

async function fetchSupplierConversationsList(supplierId: string): Promise<SupplierConversation[]> {
  const client = requireSupabase();
  const { data: convData, error: convError } = await client
    .from("conversations")
    .select("*")
    .eq("supplier_id", supplierId)
    .order("last_message_at", { ascending: false });
  if (convError) throw toApiError(convError);
  const convRows = (convData ?? []) as Row[];
  if (!convRows.length) return [];

  const ids = convRows.map((row) => s(row.id));
  const msgRows = await fetchRowsIn("messages", "*", "conversation_id", ids, "created_at", true);
  return convRows.map((row) => mapConversation(row, msgRows, "SUPPLIER"));
}

async function fetchSupplierPayoutRows(supplierId: string): Promise<Row[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("supplier_payouts")
    .select("*")
    .eq("supplier_id", supplierId)
    .order("requested_at", { ascending: false });
  if (error) throw toApiError(error);
  return (data ?? []) as Row[];
}

async function fetchSupplierQuotationRow(supplierId: string, quotationId: string, profile: Row): Promise<SupplierQuotation> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("quotations")
    .select("*")
    .eq("id", quotationId)
    .eq("supplier_id", supplierId)
    .maybeSingle();
  if (error) throw toApiError(error);
  if (!data) throw new ApiError("Quotation not found.", 404);
  const ctx = await buildQuotationContext([data as Row], { profile });
  return mapQuotation(data as Row, ctx);
}

export async function getSupplierNavCounts() {
  const profile = await requireRole("SUPPLIER");
  const supplierId = s(profile.id);
  const client = requireSupabase();
  const [productsRes, ordersRes, quotationsRes, conversationsRes] = await Promise.all([
    client.from("products").select("status").eq("supplier_id", supplierId),
    client.from("orders").select("status").eq("supplier_id", supplierId),
    client.from("quotations").select("status").eq("supplier_id", supplierId),
    client.from("conversations").select("unread_for_supplier").eq("supplier_id", supplierId),
  ]);
  if (productsRes.error) throw toApiError(productsRes.error);
  if (ordersRes.error) throw toApiError(ordersRes.error);
  if (quotationsRes.error) throw toApiError(quotationsRes.error);
  if (conversationsRes.error) throw toApiError(conversationsRes.error);
  const products = (productsRes.data ?? []) as Row[];
  const orders = (ordersRes.data ?? []) as Row[];
  const quotations = (quotationsRes.data ?? []) as Row[];
  const conversations = (conversationsRes.data ?? []) as Row[];
  return {
    pendingProducts: products.filter((row) => s(row.status).toUpperCase() === "PENDING").length,
    rejectedProducts: products.filter((row) => s(row.status).toUpperCase() === "REJECTED").length,
    activeOrders: orders.filter((row) => !["DELIVERED", "CANCELLED"].includes(s(row.status).toUpperCase())).length,
    pendingQuotations: quotations.filter((row) => mapQuotationStatus(row.status) === "NEW").length,
    unreadMessages: conversations.filter((row) => n(row.unread_for_supplier) > 0).length,
  };
}

export async function getSupplierOverview(): Promise<SupplierOverview> {
  const profile = await requireRole("SUPPLIER");
  const supplierId = s(profile.id);
  const client = requireSupabase();

  const [productRes, orderRes, quotationRes, conversationRes, notifRes, actRes] = await Promise.all([
    client.from("products").select("id,name,status,is_published,views").eq("supplier_id", supplierId),
    client.from("orders").select("*").eq("supplier_id", supplierId).order("placed_at", { ascending: false }),
    client.from("quotations").select("status").eq("supplier_id", supplierId),
    client.from("conversations").select("unread_for_supplier").eq("supplier_id", supplierId),
    client
      .from("notifications")
      .select("*")
      .eq("user_id", supplierId)
      .order("created_at", { ascending: false })
      .limit(20),
    client
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  if (productRes.error) throw toApiError(productRes.error);
  if (orderRes.error) throw toApiError(orderRes.error);
  if (quotationRes.error) throw toApiError(quotationRes.error);
  if (conversationRes.error) throw toApiError(conversationRes.error);
  if (notifRes.error) throw toApiError(notifRes.error);
  if (actRes.error) throw toApiError(actRes.error);

  const ownProducts = (productRes.data ?? []) as Row[];
  const orderRows = (orderRes.data ?? []) as Row[];
  const quotationRows = (quotationRes.data ?? []) as Row[];
  const conversationRows = (conversationRes.data ?? []) as Row[];
  const ctx = await buildOrderContext(orderRows, { profile, includeEvents: false, includeImages: false });

  const recentRows = orderRows.slice(0, 8);
  const recentIds = recentRows.map((row) => s(row.id));
  const recentItems = ctx.items.filter((item) => recentIds.includes(s(item.order_id)));
  const recentProductIds = [
    ...recentRows.map((row) => s(row.product_id)),
    ...recentItems.map((item) => s(item.product_id)),
  ];
  if (recentIds.length) {
    ctx.events = await fetchRowsIn("order_events", "*", "order_id", recentIds, "created_at", true);
    ctx.productImages = await fetchProductImagesMap(recentProductIds);
  }

  const orders = orderRows.map((row) => mapOrder(row, ctx));
  const activeOrders = orders.filter((order) => order.status !== "CANCELLED");
  const totalRevenue = round2(activeOrders.reduce((sum, order) => sum + order.total, 0));
  const productsSold = activeOrders.reduce((sum, order) => sum + order.quantity, 0);
  const quoteStatuses = quotationRows.map((row) => mapQuotationStatus(row.status));
  const acceptedQuotes = quoteStatuses.filter((status) => status === "ACCEPTED").length;
  const conversionRate = quotationRows.length > 0 ? Math.round((acceptedQuotes / quotationRows.length) * 100) : 0;

  const statusCounts = new Map<OrderStatus, number>();
  for (const order of orders) statusCounts.set(order.status, (statusCounts.get(order.status) ?? 0) + 1);
  const orderStatus = ORDER_STATUSES
    .map((status) => ({ status, count: statusCounts.get(status) ?? 0 }))
    .filter((entry) => entry.count > 0);

  const productStats = new Map<string, { orders: number; revenue: number }>();
  for (const order of activeOrders) {
    if (!order.productId) continue;
    const current = productStats.get(order.productId) ?? { orders: 0, revenue: 0 };
    current.orders += order.quantity;
    current.revenue = round2(current.revenue + order.total);
    productStats.set(order.productId, current);
  }

  const ranked = ownProducts
    .map((row) => {
      const id = s(row.id);
      const stats = productStats.get(id) ?? { orders: 0, revenue: 0 };
      return {
        id,
        name: s(row.name),
        image: null as string | null,
        status: s(row.status, "DRAFT").toUpperCase(),
        views: n(row.views),
        orders: stats.orders,
        revenue: stats.revenue,
      };
    })
    .sort((a, b) => b.revenue - a.revenue || b.views - a.views)
    .slice(0, 6);
  const topImages = await fetchProductImagesMap(ranked.map((item) => item.id));
  const productPerformance = ranked.map((item) => ({
    ...item,
    image: topImages.get(item.id)?.[0] ?? null,
  }));

  const profilesMap = new Map<string, Row>([[supplierId, profile]]);
  const activities = ((actRes.data ?? []) as Row[]).map((row) => mapActivity(row, profilesMap));
  const notifications = ((notifRes.data ?? []) as Row[]).map(mapNotification);

  return {
    metrics: {
      totalProducts: ownProducts.length,
      published: ownProducts.filter((row) => s(row.status).toUpperCase() === "APPROVED" && b(row.is_published)).length,
      pending: ownProducts.filter((row) => s(row.status).toUpperCase() === "PENDING").length,
      rejected: ownProducts.filter((row) => s(row.status).toUpperCase() === "REJECTED").length,
      drafts: ownProducts.filter((row) => s(row.status).toUpperCase() === "DRAFT").length,
      totalOrders: orders.length,
      totalRevenue,
      pendingQuotations: quoteStatuses.filter((status) => status === "NEW").length,
      unreadMessages: conversationRows.filter((row) => n(row.unread_for_supplier) > 0).length,
      productsSold,
      conversionRate,
    },
    revenueSeries: buildMonthlySeries(orders),
    orderStatus,
    productPerformance,
    recentOrders: orders.slice(0, 8),
    activities,
    notifications,
  };
}

export async function markSupplierNotificationRead(notificationId: string) {
  const profile = await requireRole("SUPPLIER");
  const client = requireSupabase();
  const { error } = await client
    .from("notifications")
    .update({ read: true })
    .eq("id", notificationId)
    .eq("user_id", profile.id);
  if (error) throw toApiError(error);
  return { status: "ok" };
}

export async function markAllSupplierNotificationsRead() {
  const profile = await requireRole("SUPPLIER");
  const client = requireSupabase();
  const { error } = await client
    .from("notifications")
    .update({ read: true })
    .eq("user_id", profile.id)
    .eq("read", false);
  if (error) throw toApiError(error);
  return { status: "ok" };
}

export async function getSupplierInquiries() {
  const profile = await requireRole("SUPPLIER");
  const supplierId = s(profile.id);
  const client = requireSupabase();

  const { data: inqData, error: inqError } = await client
    .from("inquiries")
    .select("*")
    .eq("supplier_id", supplierId)
    .order("created_at", { ascending: false });
  if (inqError) throw toApiError(inqError);
  const inquiryRows = (inqData ?? []) as Row[];
  if (!inquiryRows.length) return { inquiries: [] };

  const productIds = inquiryRows.map((row) => s(row.product_id));
  const [quoteRows, products, productImages] = await Promise.all([
    (async () => {
      const { data, error } = await client
        .from("quotations")
        .select("id,inquiry_id,reference,status,admin_decision,quoted_price,lead_time,rejection_reason,responded_at")
        .eq("supplier_id", supplierId)
        .order("created_at", { ascending: false });
      if (error) throw toApiError(error);
      return (data ?? []) as Row[];
    })(),
    fetchRowsIn("products", "id,name,slug,part_number", "id", productIds),
    fetchProductImagesMap(productIds),
  ]);

  const productMap = new Map(products.map((row) => [s(row.id), row]));
  const profileMap = new Map<string, Row>([[supplierId, profile]]);
  const inquiries = inquiryRows.map((row) =>
    mapInquiry(row, {
      products: productMap,
      productImages,
      profiles: profileMap,
      suppliers: new Map(),
      quotations: quoteRows,
    }),
  );
  return { inquiries };
}

export async function updateSupplierInquiryStatus(inquiryId: string, data: Record<string, unknown>) {
  await requireRole("SUPPLIER");
  const status = s(data.status).toUpperCase();
  if (!["NEW", "REPLIED", "CLOSED"].includes(status)) {
    throw validationError({ status: ["Invalid inquiry status."] });
  }
  const client = requireSupabase();
  const { error } = await client.rpc("set_inquiry_status", {
    p_inquiry_id: inquiryId,
    p_status: status,
  });
  if (error) throw toApiError(error);
  return { status: "ok", message: "Inquiry status updated." };
}

export async function getSupplierOrders(params: URLSearchParams) {
  const profile = await requireRole("SUPPLIER");
  const supplierId = s(profile.id);
  const client = requireSupabase();
  const status = s(params.get("status"), "ALL").toUpperCase();
  const q = s(params.get("q"));
  const { page, limit, from, to } = pageParams(params);

  const [statsRes, listRes] = await Promise.all([
    client.from("orders").select("status,total").eq("supplier_id", supplierId),
    (async () => {
      let query = client
        .from("orders")
        .select("*", { count: "exact" })
        .eq("supplier_id", supplierId);
      if (status && status !== "ALL") query = query.eq("status", status);
      if (q) {
        const pattern = likePattern(q);
        const terms = [
          `order_number.ilike.${pattern}`,
          `buyer_name.ilike.${pattern}`,
          `buyer_company.ilike.${pattern}`,
          `product_name.ilike.${pattern}`,
        ];
        const { data: itemMatches } = await client
          .from("order_items")
          .select("order_id")
          .ilike("part_number", `%${q}%`)
          .limit(200);
        const orderIds = Array.from(new Set(((itemMatches ?? []) as Row[]).map((row) => s(row.order_id)).filter(Boolean)));
        if (orderIds.length) terms.push(`order_id.in.(${orderIds.join(",")})`);
        query = query.or(terms.join(","));
      }
      return query.order("placed_at", { ascending: false }).range(from, to);
    })(),
  ]);
  if (statsRes.error) throw toApiError(statsRes.error);
  if (listRes.error) throw toApiError(listRes.error);

  const stats = (statsRes.data ?? []) as Row[];
  const counts: Record<string, number> = { ALL: stats.length };
  for (const item of ORDER_STATUSES) counts[item] = 0;
  for (const row of stats) {
    const key = s(row.status, "PENDING").toUpperCase();
    counts[key] = (counts[key] ?? 0) + 1;
  }
  const rows = (listRes.data ?? []) as Row[];
  const ctx = await buildOrderContext(rows, { profile });
  const orders = rows
    .map((row) => mapOrder(row, ctx))
    .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());
  const total = listRes.count ?? from + rows.length;
  const nonCancelled = stats.filter((row) => s(row.status).toUpperCase() !== "CANCELLED");
  return {
    orders,
    counts,
    summary: {
      total: stats.length,
      revenue: round2(nonCancelled.reduce((sum, row) => sum + n(row.total), 0)),
      open: stats.filter((row) => !["DELIVERED", "CANCELLED"].includes(s(row.status).toUpperCase())).length,
    },
    page,
    limit,
    total,
    hasMore: from + rows.length < total,
  };
}

export async function getSupplierOrder(orderId: string) {
  const profile = await requireRole("SUPPLIER");
  const client = requireSupabase();
  const { data, error } = await client
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .eq("supplier_id", s(profile.id))
    .maybeSingle();
  if (error) throw toApiError(error);
  if (!data) throw new ApiError("Order not found.", 404);
  const ctx = await buildOrderContext([data as Row], { profile });
  return { order: mapOrder(data as Row, ctx) };
}

export async function updateSupplierOrderStatus(orderId: string, data: Record<string, unknown>) {
  await requireRole("SUPPLIER");
  const status = s(data.status).toUpperCase();
  if (!ORDER_STATUSES.includes(status as OrderStatus)) {
    throw validationError({ status: ["Select a valid order status."] });
  }
  const client = requireSupabase();
  const { error } = await client.rpc("update_order_status", {
    p_order_id: orderId,
    p_status: status,
    p_note: s(data.note) || null,
    p_tracking: s(data.trackingNumber ?? data.tracking) || null,
    p_carrier: s(data.carrier) || null,
  });
  if (error) throw toApiError(error);
  const { order } = await getSupplierOrder(orderId);
  return { order, message: `Order ${order.orderNumber} marked ${status.charAt(0)}${status.slice(1).toLowerCase()}.` };
}

const QUOTATION_DB_STATUSES: Record<string, string[]> = {
  NEW: ["SUBMITTED", "UNDER_REVIEW"],
  RESPONDED: ["QUOTED"],
  ACCEPTED: ["ACCEPTED"],
  DECLINED: ["DECLINED"],
};

export async function getSupplierQuotations(params: URLSearchParams) {
  const profile = await requireRole("SUPPLIER");
  const supplierId = s(profile.id);
  const client = requireSupabase();
  const status = s(params.get("status"), "ALL").toUpperCase();
  const q = s(params.get("q"));
  const { page, limit, from, to } = pageParams(params);

  const [statsRes, listRes] = await Promise.all([
    client.from("quotations").select("status").eq("supplier_id", supplierId),
    (async () => {
      let query = client
        .from("quotations")
        .select("*", { count: "exact" })
        .eq("supplier_id", supplierId);
      if (status && status !== "ALL") {
        const dbStatuses = QUOTATION_DB_STATUSES[status];
        if (!dbStatuses) return { data: [], error: null, count: 0 };
        query = query.in("status", dbStatuses);
      }
      if (q) {
        const pattern = likePattern(q);
        query = query.or([
          `reference.ilike.${pattern}`,
          `product_name.ilike.${pattern}`,
          `part_number.ilike.${pattern}`,
          `buyer_name.ilike.${pattern}`,
          `buyer_company.ilike.${pattern}`,
          `buyer_email.ilike.${pattern}`,
        ].join(","));
      }
      return query.order("created_at", { ascending: false }).range(from, to);
    })(),
  ]);
  if (statsRes.error) throw toApiError(statsRes.error);
  if (listRes.error) throw toApiError(listRes.error);

  const stats = (statsRes.data ?? []) as Row[];
  const counts: Record<string, number> = {};
  for (const tab of QUOTATION_TABS) counts[tab] = 0;
  counts.ALL = stats.length;
  for (const row of stats) {
    const mapped = mapQuotationStatus(row.status);
    counts[mapped] = (counts[mapped] ?? 0) + 1;
  }
  const rows = (listRes.data ?? []) as Row[];
  let quotations: SupplierQuotation[] = [];
  if (rows.length) {
    const ctx = await buildQuotationContext(rows, { profile });
    quotations = rows
      .map((row) => mapQuotation(row, ctx))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  const total = listRes.count ?? from + rows.length;
  return {
    quotations,
    counts,
    page,
    limit,
    total,
    hasMore: from + rows.length < total,
  };
}

export async function respondSupplierQuotation(quotationId: string, data: Record<string, unknown>) {
  const profile = await requireRole("SUPPLIER");
  const quotedPrice = n(data.quotedPrice, 0);
  const quotedLeadTime = s(data.quotedLeadTime);
  const quotedAvailability = s(data.quotedAvailability, "Available on request");
  const validUntil = s(data.validUntil) || null;
  const responseMessage = s(data.responseMessage) || null;

  const errors: Record<string, string[]> = {};
  if (quotedPrice <= 0) errors.quotedPrice = ["Enter a valid unit price greater than 0."];
  if (!quotedLeadTime) errors.quotedLeadTime = ["Lead time is required."];
  if (Object.keys(errors).length) throw validationError(errors);

  const client = requireSupabase();
  const { error } = await client.rpc("supplier_respond_quotation", {
    p_quotation_id: quotationId,
    p_quoted_price: round2(quotedPrice),
    p_lead_time: quotedLeadTime,
    p_availability: quotedAvailability,
    p_valid_until: validUntil,
    p_message: responseMessage,
  });
  if (error) throw toApiError(error);

  const quotation = await fetchSupplierQuotationRow(s(profile.id), quotationId, profile);
  return { quotation, message: `Quotation ${quotation.reference} sent.` };
}

export async function updateSupplierQuotationStatus(quotationId: string, data: Record<string, unknown>) {
  const profile = await requireRole("SUPPLIER");
  const status = s(data.status).toUpperCase();
  if (status !== "ACCEPTED" && status !== "DECLINED") {
    throw validationError({ status: ["Status must be ACCEPTED or DECLINED."] });
  }

  const client = requireSupabase();
  const { error } = await client.rpc("supplier_update_quotation_status", {
    p_quotation_id: quotationId,
    p_status: status,
  });
  if (error) throw toApiError(error);

  const quotation = await fetchSupplierQuotationRow(s(profile.id), quotationId, profile);
  return { quotation, message: `Quotation ${quotation.reference} marked ${status.toLowerCase()}.` };
}

export async function getSupplierMessages() {
  const profile = await requireRole("SUPPLIER");
  const conversations = await fetchSupplierConversationsList(s(profile.id));
  return {
    conversations,
    unread: conversations.filter((conversation) => conversation.unread).length,
  };
}

export async function markSupplierMessageRead(conversationId: string) {
  await requireRole("SUPPLIER");
  const client = requireSupabase();
  const { error } = await client.rpc("mark_conversation_read", {
    p_conversation_id: conversationId,
  });
  if (error) throw toApiError(error);
  return { status: "ok" };
}

export async function replySupplierMessage(conversationId: string, data: Record<string, unknown>) {
  const profile = await requireRole("SUPPLIER");
  const body = s(data.body);
  if (!body) throw validationError({ body: ["Write a message before sending."] });
  if (body.length > 4000) throw validationError({ body: ["Message must be 4,000 characters or fewer."] });

  const client = requireSupabase();
  const { error } = await client.rpc("reply_conversation", {
    p_conversation_id: conversationId,
    p_body: body,
  });
  if (error) throw toApiError(error);

  const { data: convRow, error: convError } = await client
    .from("conversations")
    .select("*")
    .eq("id", conversationId)
    .eq("supplier_id", s(profile.id))
    .maybeSingle();
  if (convError) throw toApiError(convError);
  if (!convRow) throw new ApiError("Conversation not found.", 404);
  const msgRows = await fetchRowsIn("messages", "*", "conversation_id", [conversationId], "created_at", true);
  return { conversation: mapConversation(convRow as Row, msgRows, "SUPPLIER") };
}

async function fetchSupplierOrdersForPayments(supplierId: string, profile: Row): Promise<SupplierOrder[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("orders")
    .select("*")
    .eq("supplier_id", supplierId)
    .order("placed_at", { ascending: false });
  if (error) throw toApiError(error);
  const rows = (data ?? []) as Row[];
  if (!rows.length) return [];
  const ctx = await buildOrderContext(rows, { profile, includeEvents: false, includeImages: false });
  return rows
    .map((row) => mapOrder(row, ctx))
    .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());
}

export async function getSupplierPayments() {
  const profile = await requireRole("SUPPLIER");
  const supplierId = s(profile.id);
  const [orders, payoutRows] = await Promise.all([
    fetchSupplierOrdersForPayments(supplierId, profile),
    fetchSupplierPayoutRows(supplierId),
  ]);
  const summary = computePaymentSummary(orders, payoutRows);
  return {
    summary,
    currency: "CAD",
    payouts: payoutRows.map(mapPayout),
    monthlyEarnings: buildMonthlySeries(orders),
    transactions: orders.filter((order) => order.status !== "CANCELLED"),
  };
}

export async function requestSupplierPayout(data: Record<string, unknown>) {
  const profile = await requireRole("SUPPLIER");
  const supplierId = s(profile.id);
  const amount = round2(n(data.amount, 0));
  const method = s(data.method, "Bank Transfer");
  const note = s(data.note);
  if (amount <= 0) throw validationError({ amount: ["Enter a payout amount greater than 0."] });

  const client = requireSupabase();
  const { data: result, error } = await client.rpc("request_payout", {
    p_amount: amount,
    p_method: method,
    p_note: note,
  });
  if (error) throw toApiError(error);

  const [orders, payoutRows] = await Promise.all([
    fetchSupplierOrdersForPayments(supplierId, profile),
    fetchSupplierPayoutRows(supplierId),
  ]);
  const createdRow = ((result as Row | null)?.payout ?? null) as Row | null;
  const payout = createdRow ? mapPayout(createdRow) : mapPayout(payoutRows[0] ?? {});
  const summary = computePaymentSummary(orders, payoutRows);
  return {
    payout,
    summary,
    message: `Payout request ${payout.reference} submitted.`,
  };
}

export async function getSupplierSettings(): Promise<{ settings: SupplierSettings }> {
  const profile = await requireRole("SUPPLIER");
  const client = requireSupabase();
  const { data, error } = await client
    .from("supplier_settings")
    .select("*")
    .eq("supplier_id", profile.id)
    .maybeSingle();
  if (error) throw toApiError(error);
  return { settings: data ? mapSettings(data as Row) : defaultSettings() };
}

export async function updateSupplierSettings(data: Record<string, unknown>): Promise<{ settings: SupplierSettings; message: string }> {
  const profile = await requireRole("SUPPLIER");
  const client = requireSupabase();
  const minRaw = s(data.minOrderValue);
  let minOrderValue: number | null = null;
  if (minRaw !== "") {
    const parsed = Number(minRaw);
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw validationError({ minOrderValue: ["Enter a valid minimum order value (0 or greater)."] });
    }
    minOrderValue = round2(parsed);
  }

  const patch = {
    supplier_id: profile.id,
    email_notifications: b(data.emailNotifications, true),
    notify_orders: b(data.orderAlerts, true),
    notify_quotes: b(data.quoteAlerts, true),
    notify_messages: b(data.messageAlerts, true),
    notify_products: b(data.productAlerts, true),
    marketing: b(data.marketing, false),
    auto_quote_reply: b(data.autoReply, false),
    currency: s(data.currency, "CAD") || "CAD",
    timezone: s(data.timezone, "America/Edmonton") || "America/Edmonton",
    language: s(data.language, "en") || "en",
    min_order_value: minOrderValue,
    updated_at: new Date().toISOString(),
  };

  const { data: updated, error } = await client
    .from("supplier_settings")
    .upsert(patch, { onConflict: "supplier_id" })
    .select("*")
    .single();
  if (error) throw toApiError(error);
  return {
    settings: mapSettings(updated as Row),
    message: "Settings saved.",
  };
}
