import { requireSupabase } from "@/lib/supabase.js";
import { requireRole } from "@/services/auth.service.js";
import { fetchOrderContext, fetchProductImagesMap, fetchQuotationContext, fetchRows } from "@/services/context.js";
import { ApiError, toApiError } from "@/services/errors.js";
import {
  adminOrderView,
  b,
  buyerQuotationView,
  mapBuyerRecord,
  mapInquiry,
  mapOrder,
  mapQuotation,
  n,
  s,
  type Row,
} from "@/services/mappers.js";
import type { AdminBuyerRecord, AdminOrder, BuyerQuotation, Inquiry } from "@/utils/types.js";

function metricRows(profile: Row, inquiries: Row[], quotations: Row[], orders: Row[]) {
  const id = s(profile.id);
  const email = s(profile.email).toLowerCase();
  const belongs = (row: Row, emailKey: string) => {
    const buyerId = s(row.buyer_id);
    if (buyerId) return buyerId === id;
    return Boolean(email) && s(row[emailKey]).toLowerCase() === email;
  };
  const ownInquiries = inquiries.filter((row) => belongs(row, "email"));
  const ownQuotations = quotations.filter((row) => belongs(row, "buyer_email"));
  const ownOrders = orders.filter((row) => belongs(row, "buyer_email"));
  const activeOrders = ownOrders.filter((row) => s(row.status).toUpperCase() !== "CANCELLED");
  return {
    inquiries: ownInquiries,
    quotations: ownQuotations,
    orders: ownOrders,
    metrics: {
      inquiries: ownInquiries.length,
      quotations: ownQuotations.length,
      orders: ownOrders.length,
      orderValue: activeOrders.reduce((total, row) => total + n(row.total), 0),
    },
  };
}

export async function getAdminBuyers() {
  await requireRole("ADMIN");
  const [profiles, inquiries, quotations, orders] = await Promise.all([
    fetchRows("profiles", "*"),
    fetchRows("inquiries", "*"),
    fetchRows("quotations", "*"),
    fetchRows("orders", "*"),
  ]);
  const buyers = profiles
    .filter((profile) => s(profile.role).toUpperCase() === "BUYER")
    .map((profile) => mapBuyerRecord(profile, metricRows(profile, inquiries, quotations, orders).metrics))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return { buyers };
}

export async function getAdminBuyer(userId: string) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { data: profile, error } = await client.from("profiles").select("*").eq("id", userId).eq("role", "BUYER").maybeSingle();
  if (error) throw toApiError(error);
  if (!profile) throw new ApiError("Buyer not found.", 404);

  const [inquiryRows, quotationData, orderData, productImages, allProfiles] = await Promise.all([
    fetchRows("inquiries", "*", "created_at", false),
    fetchQuotationContext(),
    fetchOrderContext(),
    fetchProductImagesMap(),
    fetchRows("profiles", "*"),
  ]);
  const { ctx: quotationCtx, quotationRows } = quotationData;
  const { ctx: orderCtx, orderRows } = orderData;
  const belonged = metricRows(profile as Row, inquiryRows, quotationRows, orderRows);
  const { ctx: productCtx } = quotationData;
  const inquiryCtx = {
    products: productCtx.products,
    productImages,
    profiles: new Map(allProfiles.map((row) => [s(row.id), row])),
    suppliers: quotationCtx.suppliers,
    quotations: quotationRows,
  };

  const inquiries: Inquiry[] = belonged.inquiries
    .map((row) => mapInquiry(row, inquiryCtx))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const quotations: BuyerQuotation[] = belonged.quotations
    .map((row) => buyerQuotationView(mapQuotation(row, quotationCtx), quotationCtx))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const orders: AdminOrder[] = belonged.orders
    .map((row) => adminOrderView(mapOrder(row, orderCtx), orderCtx))
    .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());

  const buyer: AdminBuyerRecord = mapBuyerRecord(profile as Row, {
    ...belonged.metrics,
    orderValue: Math.round(belonged.metrics.orderValue * 100) / 100,
  });
  return { buyer, inquiries, quotations, orders };
}

export async function setBuyerActive(userId: string, data: Record<string, unknown>) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { data: current, error: fetchError } = await client.from("profiles").select("*").eq("id", userId).eq("role", "BUYER").maybeSingle();
  if (fetchError) throw toApiError(fetchError);
  if (!current) throw new ApiError("Buyer not found.", 404);
  const active = data.active !== undefined ? b(data.active) : !b((current as Row).active, true);
  const { data: updated, error } = await client
    .from("profiles")
    .update({ active, updated_at: new Date().toISOString() })
    .eq("id", userId)
    .eq("role", "BUYER")
    .select("*")
    .single();
  if (error) throw toApiError(error);
  return {
    status: "ok",
    message: active ? "Buyer reactivated." : "Buyer suspended.",
    buyer: mapBuyerRecord(updated as Row, { inquiries: 0, quotations: 0, orders: 0, orderValue: 0 }),
  };
}

export async function deleteBuyerAccount(userId: string) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { data: current, error: fetchError } = await client.from("profiles").select("id,role").eq("id", userId).maybeSingle();
  if (fetchError) throw toApiError(fetchError);
  if (!current) throw new ApiError("Buyer not found.", 404);
  if (s((current as Row).role).toUpperCase() !== "BUYER") throw new ApiError("Buyer not found.", 404);
  const { error } = await client.rpc("admin_delete_account", { p_user_id: userId });
  if (error) throw toApiError(error);
  return { status: "ok", message: "Buyer deleted." };
}
