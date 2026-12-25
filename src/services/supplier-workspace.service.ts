import { requireSupabase } from "@/lib/supabase.js";
import { requireRole } from "@/services/auth.service.js";
import {
  fetchOrderContext,
  fetchProductContext,
  fetchProductImagesMap,
  fetchQuotationContext,
  fetchRows,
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
  mapQuotation,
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

function round2(value: number): number {
  return Math.round(value * 100) / 100;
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

async function fetchSupplierOrdersList(supplierId: string): Promise<SupplierOrder[]> {
  const { orderRows, ctx } = await fetchOrderContext();
  return orderRows
    .filter((row) => s(row.supplier_id) === supplierId)
    .map((row) => mapOrder(row, ctx))
    .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());
}

async function fetchSupplierQuotationsList(supplierId: string): Promise<SupplierQuotation[]> {
  const { quotationRows, ctx } = await fetchQuotationContext();
  return quotationRows
    .filter((row) => s(row.supplier_id) === supplierId)
    .map((row) => mapQuotation(row, ctx))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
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
  const { data: msgData, error: msgError } = await client
    .from("messages")
    .select("*")
    .in("conversation_id", ids)
    .order("created_at", { ascending: true });
  if (msgError) throw toApiError(msgError);
  const msgRows = (msgData ?? []) as Row[];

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

export async function getSupplierNavCounts() {
  const profile = await requireRole("SUPPLIER");
  const supplierId = s(profile.id);
  const [products, orders, quotations, conversations] = await Promise.all([
    fetchProductContext().then((data) => data.raw.filter((row) => s(row.supplier_id) === supplierId)),
    fetchSupplierOrdersList(supplierId),
    fetchSupplierQuotationsList(supplierId),
    fetchSupplierConversationsList(supplierId),
  ]);
  return {
    pendingProducts: products.filter((row) => s(row.status).toUpperCase() === "PENDING").length,
    rejectedProducts: products.filter((row) => s(row.status).toUpperCase() === "REJECTED").length,
    activeOrders: orders.filter((order) => !["DELIVERED", "CANCELLED"].includes(order.status)).length,
    pendingQuotations: quotations.filter((quote) => quote.status === "NEW").length,
    unreadMessages: conversations.filter((conversation) => conversation.unread).length,
  };
}

export async function getSupplierOverview(): Promise<SupplierOverview> {
  const profile = await requireRole("SUPPLIER");
  const supplierId = s(profile.id);
  const client = requireSupabase();

  const [productData, orders, quotations, conversations, notifRes, actRes] = await Promise.all([
    fetchProductContext(),
    fetchSupplierOrdersList(supplierId),
    fetchSupplierQuotationsList(supplierId),
    fetchSupplierConversationsList(supplierId),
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

  if (notifRes.error) throw toApiError(notifRes.error);
  if (actRes.error) throw toApiError(actRes.error);

  const ownProducts = productData.raw.filter((row) => s(row.supplier_id) === supplierId);
  const activeOrders = orders.filter((order) => order.status !== "CANCELLED");
  const totalRevenue = round2(activeOrders.reduce((sum, order) => sum + order.total, 0));
  const productsSold = activeOrders.reduce((sum, order) => sum + order.quantity, 0);
  const acceptedQuotes = quotations.filter((quote) => quote.status === "ACCEPTED").length;
  const conversionRate = quotations.length > 0 ? Math.round((acceptedQuotes / quotations.length) * 100) : 0;

  const statusCounts = new Map<OrderStatus, number>();
  for (const order of orders) {
    statusCounts.set(order.status, (statusCounts.get(order.status) ?? 0) + 1);
  }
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

  const productPerformance = ownProducts
    .map((row) => {
      const id = s(row.id);
      const stats = productStats.get(id) ?? { orders: 0, revenue: 0 };
      const images = productData.ctx.images.get(id) ?? [];
      return {
        id,
        name: s(row.name),
        image: images[0] ?? null,
        status: s(row.status, "DRAFT").toUpperCase(),
        views: n(row.views),
        orders: stats.orders,
        revenue: stats.revenue,
      };
    })
    .sort((a, b) => b.revenue - a.revenue || b.views - a.views)
    .slice(0, 6);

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
      pendingQuotations: quotations.filter((quote) => quote.status === "NEW").length,
      unreadMessages: conversations.filter((conversation) => conversation.unread).length,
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

  const [inqRes, quoteRows, products, productImages] = await Promise.all([
    client.from("inquiries").select("*").eq("supplier_id", supplierId).order("created_at", { ascending: false }),
    fetchRows("quotations", "id,inquiry_id,reference,status,admin_decision,quoted_price,lead_time,rejection_reason,responded_at", "created_at", false),
    fetchRows("products", "id,name,slug,part_number"),
    fetchProductImagesMap(),
  ]);
  if (inqRes.error) throw toApiError(inqRes.error);

  const productMap = new Map(products.map((row) => [s(row.id), row]));
  const profileMap = new Map<string, Row>([[supplierId, profile]]);
  const inquiries = ((inqRes.data ?? []) as Row[]).map((row) =>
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
  const all = await fetchSupplierOrdersList(s(profile.id));
  const status = s(params.get("status"), "ALL").toUpperCase();
  const q = s(params.get("q")).toLowerCase();

  const counts: Record<string, number> = { ALL: all.length };
  for (const item of ORDER_STATUSES) counts[item] = 0;
  for (const order of all) counts[order.status] = (counts[order.status] ?? 0) + 1;

  let filtered = status === "ALL" ? all : all.filter((order) => order.status === status);
  if (q) {
    filtered = filtered.filter((order) =>
      [order.orderNumber, order.buyerName, order.buyerCompany, order.productName, order.partNumber]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }

  const nonCancelled = all.filter((order) => order.status !== "CANCELLED");
  return {
    orders: filtered,
    counts,
    summary: {
      total: all.length,
      revenue: round2(nonCancelled.reduce((sum, order) => sum + order.total, 0)),
      open: all.filter((order) => !["DELIVERED", "CANCELLED"].includes(order.status)).length,
    },
  };
}

export async function getSupplierOrder(orderId: string) {
  const profile = await requireRole("SUPPLIER");
  const orders = await fetchSupplierOrdersList(s(profile.id));
  const order = orders.find((item) => item.id === orderId);
  if (!order) throw new ApiError("Order not found.", 404);
  return { order };
}

export async function updateSupplierOrderStatus(orderId: string, data: Record<string, unknown>) {
  const profile = await requireRole("SUPPLIER");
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
  if (order.supplierId !== s(profile.id)) throw new ApiError("Order not found.", 404);
  return { order, message: `Order ${order.orderNumber} marked ${status.charAt(0)}${status.slice(1).toLowerCase()}.` };
}

export async function getSupplierQuotations(params: URLSearchParams) {
  const profile = await requireRole("SUPPLIER");
  const all = await fetchSupplierQuotationsList(s(profile.id));
  const status = s(params.get("status"), "ALL").toUpperCase();

  const counts: Record<string, number> = {};
  for (const tab of QUOTATION_TABS) counts[tab] = 0;
  counts.ALL = all.length;
  for (const quote of all) {
    counts[quote.status] = (counts[quote.status] ?? 0) + 1;
  }

  const quotations = status === "ALL" ? all : all.filter((quote) => quote.status === status);
  return { quotations, counts };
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

  const quotations = await fetchSupplierQuotationsList(s(profile.id));
  const quotation = quotations.find((item) => item.id === quotationId);
  if (!quotation) throw new ApiError("Quotation not found.", 404);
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

  const quotations = await fetchSupplierQuotationsList(s(profile.id));
  const quotation = quotations.find((item) => item.id === quotationId);
  if (!quotation) throw new ApiError("Quotation not found.", 404);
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

  const conversations = await fetchSupplierConversationsList(s(profile.id));
  const conversation = conversations.find((item) => item.id === conversationId);
  if (!conversation) throw new ApiError("Conversation not found.", 404);
  return { conversation };
}

export async function getSupplierPayments() {
  const profile = await requireRole("SUPPLIER");
  const supplierId = s(profile.id);
  const [orders, payoutRows] = await Promise.all([
    fetchSupplierOrdersList(supplierId),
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
    fetchSupplierOrdersList(supplierId),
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
