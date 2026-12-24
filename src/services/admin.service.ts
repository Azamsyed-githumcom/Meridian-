import { requireSupabase } from "@/lib/supabase.js";
import { requireRole } from "@/services/auth.service.js";
import {
  fetchOrderContext,
  fetchProductContext,
  fetchQuotationContext,
  fetchRows,
} from "@/services/context.js";
import { toApiError } from "@/services/errors.js";
import {
  b,
  buyerQuotationView,
  mapActivity,
  mapNotification,
  mapOrder,
  mapProduct,
  mapQuotation,
  mapSupplierProfile,
  s,
} from "@/services/mappers.js";
import type { AdminNavCounts, AdminOverview } from "@/utils/types.js";

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

function isPendingQuotationLead(row: { status?: unknown; leadStatus?: unknown }) {
  const status = s(row.status).toUpperCase();
  if (["ACCEPTED", "DECLINED", "EXPIRED", "CLOSED"].includes(status)) return false;
  const lead = s(row.leadStatus, "NEW").toUpperCase();
  if (["CLOSED", "QUOTED"].includes(lead)) return false;
  return true;
}

export async function getAdminNavCounts(): Promise<AdminNavCounts> {
  await requireRole("ADMIN");
  const client = requireSupabase();

  const [pendingProducts, pendingQuotations] = await Promise.all([
    client.from("products").select("id", { count: "exact", head: true }).eq("status", "PENDING"),
    client
      .from("quotations")
      .select("id,status,lead_status,buyer_id,is_guest")
      .not("status", "in", '("ACCEPTED","DECLINED","EXPIRED")'),
  ]);

  if (pendingProducts.error) throw toApiError(pendingProducts.error);
  if (pendingQuotations.error) throw toApiError(pendingQuotations.error);

  const pending = ((pendingQuotations.data ?? []) as Record<string, unknown>[]).filter((row) =>
    isPendingQuotationLead({ status: row.status, leadStatus: row.lead_status }),
  );
  const pendingGuestQuotes = pending.filter((row) => b(row.is_guest, !row.buyer_id)).length;
  const pendingRegisteredBuyerQuotes = pending.length - pendingGuestQuotes;

  return {
    pendingProducts: pendingProducts.count ?? 0,
    pendingBuyerQuotes: pending.length,
    pendingGuestQuotes,
    pendingRegisteredBuyerQuotes,
  };
}

export async function getAdminOverview(): Promise<AdminOverview> {
  await requireRole("ADMIN");

  const [productData, quotationData, orderData, inquiryRows, notificationRows, activityRows] = await Promise.all([
    fetchProductContext(),
    fetchQuotationContext(),
    fetchOrderContext(),
    fetchRows("inquiries", "*", "created_at", false),
    fetchRows("notifications", "*", "created_at", false),
    fetchRows("activity_logs", "*", "created_at", false, 12),
  ]);

  const { raw: productRows, ctx: productCtx } = productData;
  const { quotationRows, ctx: quotationCtx } = quotationData;
  const { orderRows, ctx: orderCtx } = orderData;

  const products = productRows.map((row) => mapProduct(row, productCtx));
  const quotations = quotationRows.map((row) => mapQuotation(row, quotationCtx));
  const orders = orderRows.map((row) => mapOrder(row, orderCtx));

  const profileRows = Array.from(productCtx.profiles.values());
  const supplierProfiles = profileRows.filter((row) => s(row.role).toUpperCase() === "SUPPLIER");
  const buyerProfiles = profileRows.filter((row) => s(row.role).toUpperCase() === "BUYER");
  const adminIds = new Set(
    profileRows
      .filter((row) => s(row.role).toUpperCase() === "ADMIN")
      .map((row) => s(row.id)),
  );

  const pending = products
    .filter((product) => product.status === "PENDING")
    .sort((a, b) => new Date(b.submittedAt ?? b.createdAt).getTime() - new Date(a.submittedAt ?? a.createdAt).getTime());

  const pendingQuotations = quotations.filter((quotation) =>
    isPendingQuotationLead({ status: quotation.status, leadStatus: quotation.leadStatus }),
  );
  const pendingGuestQuotes = pendingQuotations.filter((quotation) => quotation.isGuest);
  const pendingRegisteredBuyerQuotes = pendingQuotations.filter((quotation) => !quotation.isGuest);

  const pendingBuyerQuotations = pendingQuotations
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8)
    .map((quotation) => buyerQuotationView(quotation, quotationCtx));

  const recentOrders = orders
    .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime())
    .slice(0, 8);

  const notifications = ((notificationRows as Record<string, unknown>[]) ?? [])
    .filter((row) => adminIds.has(s(row.user_id)))
    .slice(0, 12)
    .map(mapNotification);

  const approvedProducts = products.filter((product) => product.status === "APPROVED");
  const pendingCount = pending.length;
  const rejectedCount = products.filter((product) => product.status === "REJECTED").length;
  const draftCount = products.filter((product) => product.status === "DRAFT").length;

  const statusMix = [
    { label: "Approved", value: approvedProducts.length },
    { label: "Pending", value: pendingCount },
    { label: "Rejected", value: rejectedCount },
    { label: "Draft", value: draftCount },
  ];

  const availabilityMix = [
    { label: "In stock", value: products.filter((product) => product.availability === "IN_STOCK").length },
    { label: "Limited", value: products.filter((product) => product.availability === "LIMITED").length },
    { label: "On request", value: products.filter((product) => product.availability !== "IN_STOCK" && product.availability !== "LIMITED").length },
  ];

  const monthlyActivity: { label: string; orders: number; revenue: number }[] = [];
  const now = new Date();
  for (let offset = 5; offset >= 0; offset -= 1) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = monthKey(monthDate);
    const monthOrders = orders.filter((order) => monthKey(new Date(order.placedAt)) === key);
    monthlyActivity.push({
      label: monthDate.toLocaleString("en-US", { month: "short" }),
      orders: monthOrders.length,
      revenue: round2(
        monthOrders
          .filter((order) => order.status !== "CANCELLED")
          .reduce((total, order) => total + order.total, 0),
      ),
    });
  }

  const categoryMix = Array.from(productCtx.categories.values())
    .map((category) => {
      const categoryProducts = products.filter((product) => product.categoryId === category.id);
      return {
        id: category.id,
        name: category.name,
        slug: category.slug,
        total: categoryProducts.length,
        approved: categoryProducts.filter((product) => product.status === "APPROVED").length,
        pending: categoryProducts.filter((product) => product.status === "PENDING").length,
        views: categoryProducts.reduce((total, product) => total + product.views, 0),
        share: products.length ? round2((categoryProducts.length / products.length) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

  const topSuppliers = supplierProfiles
    .map((profile) => {
      const userId = s(profile.id);
      const supplierRow = productCtx.suppliers.get(userId) ?? null;
      const supplierProfile = mapSupplierProfile(
        supplierRow ?? {
          user_id: userId,
          company_name: s(profile.company) || s(profile.name),
          slug: userId,
          created_at: profile.created_at,
          updated_at: profile.updated_at,
        },
        profile,
      );
      const supplierProducts = products.filter((product) => product.supplierId === userId);
      const supplierOrders = orders.filter((order) => order.supplierId === userId);
      const supplierQuotes = quotations.filter((quotation) => quotation.supplierId === userId);
      return {
        id: userId,
        slug: supplierProfile.slug,
        name: supplierProfile.companyName || s(profile.name),
        contact: s(profile.name),
        location: supplierProfile.location || s(profile.city),
        country: supplierProfile.country || s(profile.country),
        verified: supplierProfile.verified,
        products: supplierProducts.length,
        approved: supplierProducts.filter((product) => product.status === "APPROVED").length,
        pending: supplierProducts.filter((product) => product.status === "PENDING").length,
        views: supplierProducts.reduce((total, product) => total + product.views, 0),
        orders: supplierOrders.length,
        orderValue: round2(
          supplierOrders
            .filter((order) => order.status !== "CANCELLED")
            .reduce((total, order) => total + order.total, 0),
        ),
        openQuotes: supplierQuotes.filter((quotation) =>
          ["NEW", "RESPONDED"].includes(quotation.status),
        ).length,
      };
    })
    .sort((a, b) => b.orderValue - a.orderValue || b.products - a.products)
    .slice(0, 8);

  const activeOrders = orders.filter((order) => !["DELIVERED", "CANCELLED"].includes(order.status)).length;

  const overview: AdminOverview = {
    metrics: {
      pending: pendingCount,
      approved: approvedProducts.length,
      rejected: rejectedCount,
      drafts: draftCount,
      totalProducts: products.length,
      suppliers: supplierProfiles.length,
      verifiedSuppliers: supplierProfiles.filter((profile) => b(productCtx.suppliers.get(s(profile.id))?.verified)).length,
      buyers: buyerProfiles.length,
      openInquiries: inquiryRows.filter((row) => ["NEW", "OPEN"].includes(s(row.status).toUpperCase())).length,
      totalInquiries: inquiryRows.length,
      totalViews: products.reduce((total, product) => total + product.views, 0),
      featured: products.filter((product) => product.featured).length,
      orderCount: orders.length,
      orderValue: round2(
        orders.filter((order) => order.status !== "CANCELLED").reduce((total, order) => total + order.total, 0),
      ),
      pendingBuyerQuotes: pendingQuotations.length,
      pendingGuestQuotes: pendingGuestQuotes.length,
      pendingRegisteredBuyerQuotes: pendingRegisteredBuyerQuotes.length,
      totalGuestQuotes: quotations.filter((quotation) => quotation.isGuest).length,
      totalRegisteredBuyerQuotes: quotations.filter((quotation) => !quotation.isGuest).length,
      respondedBuyerQuotes: quotations.filter((quotation) => Boolean(quotation.pricing && !quotation.pricing.isDraft)).length,
      acceptedBuyerQuotes: quotations.filter((quotation) => quotation.status === "ACCEPTED" || Boolean(quotation.orderId)).length,
      totalQuotations: quotations.length,
      totalOrders: orders.length,
      activeOrders,
      activeSuppliers: supplierProfiles.filter((profile) => b(profile.active, true)).length,
      activeBuyers: buyerProfiles.filter((profile) => b(profile.active, true)).length,
    },
    pending,
    pendingBuyerQuotations,
    recentOrders,
    notifications,
    statusMix,
    availabilityMix,
    monthlyActivity,
    categoryMix,
    topSuppliers,
    activity: activityRows.slice(0, 12).map((row) => mapActivity(row, productCtx.profiles)),
  };

  return overview;
}
