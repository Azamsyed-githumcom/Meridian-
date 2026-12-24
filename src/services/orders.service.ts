import { requireSupabase } from "@/lib/supabase.js";
import { requireRole } from "@/services/auth.service.js";
import { fetchOrderContext } from "@/services/context.js";
import { ApiError, toApiError, validationError } from "@/services/errors.js";
import { adminOrderView, mapOrder, s, type Row } from "@/services/mappers.js";
import type { AdminOrder, OrderStatus, PaymentStatus } from "@/utils/types.js";

const ORDER_STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
const PAYMENT_STATUSES: PaymentStatus[] = ["UNPAID", "PAID", "REFUNDED"];

async function mappedAdminOrder(orderId: string): Promise<AdminOrder> {
  const { orderRows, ctx } = await fetchOrderContext();
  const row = orderRows.find((item) => s(item.id) === orderId);
  if (!row) throw new ApiError("Order not found.", 404);
  return adminOrderView(mapOrder(row, ctx), ctx);
}

export async function getAdminOrders(params: URLSearchParams) {
  await requireRole("ADMIN");
  const { orderRows, ctx } = await fetchOrderContext();
  const all = orderRows
    .map((row) => adminOrderView(mapOrder(row, ctx), ctx))
    .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());

  const paymentStatus = s(params.get("paymentStatus"), "ALL").toUpperCase();
  if (paymentStatus !== "ALL" && !PAYMENT_STATUSES.includes(paymentStatus as PaymentStatus)) {
    throw validationError({ paymentStatus: ["Select a valid payment status."] });
  }
  const status = s(params.get("status"), "ALL").toUpperCase();
  if (status !== "ALL" && !ORDER_STATUSES.includes(status as OrderStatus)) {
    throw validationError({ status: ["Select a valid order status."] });
  }

  const paymentFiltered = paymentStatus === "ALL" ? all : all.filter((order) => order.paymentStatus === paymentStatus);
  const counts: Record<string, number> = { ALL: paymentFiltered.length };
  for (const item of ORDER_STATUSES) counts[item] = 0;
  for (const order of paymentFiltered) counts[order.status] = (counts[order.status] ?? 0) + 1;
  const orders = status === "ALL" ? paymentFiltered : paymentFiltered.filter((order) => order.status === status);
  const validOrders = all.filter((order) => order.status !== "CANCELLED");

  return {
    orders,
    counts,
    summary: {
      totalValue: Math.round(validOrders.reduce((sum, order) => sum + order.total, 0) * 100) / 100,
      totalOrders: all.length,
    },
  };
}

export async function updateAdminOrderStatus(orderId: string, data: Record<string, unknown>) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const status = s(data.status).toUpperCase();
  if (!ORDER_STATUSES.includes(status as OrderStatus)) {
    throw validationError({ status: ["Select a valid order status."] });
  }
  const note = s(data.note).trim() || null;
  const tracking = s(data.trackingNumber ?? data.tracking).trim() || null;
  const carrier = s(data.carrier).trim() || null;
  const { error } = await client.rpc("update_order_status", {
    p_order_id: orderId,
    p_status: status,
    p_note: note,
    p_tracking: tracking,
    p_carrier: carrier,
  });
  if (error) throw toApiError(error);
  const order = await mappedAdminOrder(orderId);
  return { order, message: `Order ${order.orderNumber} marked ${status.charAt(0)}${status.slice(1).toLowerCase()}.` };
}

export async function updateAdminOrderPayment(orderId: string, data: Record<string, unknown>) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const paymentStatus = s(data.paymentStatus).toUpperCase();
  if (!PAYMENT_STATUSES.includes(paymentStatus as PaymentStatus)) {
    throw validationError({ paymentStatus: ["Select a valid payment status."] });
  }
  const note = s(data.note).trim() || null;
  const { error } = await client.rpc("update_order_payment", {
    p_order_id: orderId,
    p_payment_status: paymentStatus,
    p_note: note,
  });
  if (error) throw toApiError(error);
  const order = await mappedAdminOrder(orderId);
  return { order, message: `Payment marked ${paymentStatus.charAt(0)}${paymentStatus.slice(1).toLowerCase()}.` };
}
