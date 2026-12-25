import { requireSupabase } from "@/lib/supabase.js";
import {
  adminLogin,
  changePassword,
  getAuthenticatedUser,
  login,
  logout,
  register,
  updateProfile,
  updateSupplierProfile,
} from "@/services/auth.service.js";
import { getAdminNavCounts, getAdminOverview } from "@/services/admin.service.js";
import {
  createQuotationRequest,
  getBuyerInquiries,
  getBuyerNavCounts,
  getBuyerOrders,
  getBuyerOverview,
  getBuyerQuotations,
  updateBuyerQuotationStatus,
} from "@/services/buyer-workspace.service.js";
import {
  deleteBuyerAccount,
  getAdminBuyer,
  getAdminBuyers,
  setBuyerActive,
} from "@/services/buyers.service.js";
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  updateAdminCategory,
} from "@/services/categories.service.js";
import { ApiError, toApiError } from "@/services/errors.js";
import { getAdminOrders, updateAdminOrderPayment, updateAdminOrderStatus } from "@/services/orders.service.js";
import {
  createAdminProduct,
  createSupplierProduct,
  decideProduct,
  deleteAdminProduct,
  deleteSupplierProduct,
  getAdminProducts,
  getAdminReviewProduct,
  getAdminReviews,
  getAllPublicProducts,
  getCategoryProducts,
  getHomeProducts,
  getProductDetail,
  getPublicProducts,
  getSupplierProduct,
  getSupplierProducts,
  setProductPublication,
  submitSupplierProduct,
  toggleFeaturedProduct,
  updateAdminProduct,
  updateSupplierProduct,
} from "@/services/products.service.js";
import {
  approveAdminBuyerQuotation,
  getAdminBuyerQuotations,
  getAdminLeadUser,
  getAdminLeadUsers,
  getAdminQuotationLeads,
  getAdminSupplierQuotations,
  markAdminQuotationEmailPrepared,
  markAdminQuotationSent,
  markAdminQuotationWhatsAppOpened,
  rejectAdminBuyerQuotation,
  saveAdminQuotationPricing,
  sendAdminQuotationPricing,
} from "@/services/quotations.service.js";
import {
  deleteSupplierAccount,
  getAdminSupplier,
  getAdminSuppliers,
  getDashboardProfile,
  getSupplier,
  getSuppliers,
  setSupplierActive,
  setSupplierVerified,
} from "@/services/suppliers.service.js";
import {
  getSupplierInquiries,
  getSupplierMessages,
  getSupplierNavCounts,
  getSupplierOrder,
  getSupplierOrders,
  getSupplierOverview,
  getSupplierPayments,
  getSupplierQuotations,
  getSupplierSettings,
  markAllSupplierNotificationsRead,
  markSupplierMessageRead,
  markSupplierNotificationRead,
  replySupplierMessage,
  requestSupplierPayout,
  respondSupplierQuotation,
  updateSupplierInquiryStatus,
  updateSupplierOrderStatus,
  updateSupplierQuotationStatus,
  updateSupplierSettings,
} from "@/services/supplier-workspace.service.js";

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
type ApiBody = Record<string, unknown> | unknown[];

const objectBody = (body: unknown): Record<string, unknown> =>
  body && typeof body === "object" && !Array.isArray(body)
    ? body as Record<string, unknown>
    : {};

const normalizePath = (path: string) => {
  const url = new URL(path, "https://hammer.local");
  return { pathname: url.pathname.replace(/\/+$/, "") || "/", search: url.searchParams };
};

async function handle(pathname: string, method: Method, search: URLSearchParams, body: unknown): Promise<unknown> {
  const parts = pathname.split("/").filter(Boolean);
  const data = objectBody(body);
  const first = parts[0];
  const second = parts[1];
  const third = parts[2];

  if (parts.length === 2 && first === "auth" && second === "login" && method === "POST") return login(data);
  if (parts.length === 2 && first === "auth" && second === "admin-login" && method === "POST") return adminLogin(data);
  if (parts.length === 2 && first === "auth" && second === "register" && method === "POST") return register(data);
  if (parts.length === 2 && first === "auth" && second === "logout" && method === "POST") return logout();
  if (parts.length === 2 && first === "auth" && second === "me" && method === "GET") {
    return { user: await getAuthenticatedUser() };
  }

  if (parts.length === 1 && first === "products" && method === "GET") return getPublicProducts(search);
  if (parts.length === 1 && first === "products" && method === "POST") return createSupplierProduct(body);
  if (parts.length === 2 && first === "products" && second === "featured" && method === "GET") return getHomeProducts();
  if (parts.length === 2 && first === "products" && method === "GET") return getProductDetail(second);
  if (parts.length === 2 && first === "products" && second && method === "PUT") return updateSupplierProduct(second, body);
  if (parts.length === 2 && first === "products" && second && method === "PATCH") return updateSupplierProduct(second, body);
  if (parts.length === 2 && first === "products" && second && method === "DELETE") return deleteSupplierProduct(second);
  if (parts.length === 3 && first === "products" && third === "submit" && method === "POST") return submitSupplierProduct(second);

  if (pathname === "/home" && method === "GET") return getHomeProducts();
  if (pathname === "/marketplace" && method === "GET") return getAllPublicProducts();
  if (parts.length === 3 && first === "products" && second === "category" && method === "GET") return getCategoryProducts(third);

  if (pathname === "/categories" && method === "GET") {
    const client = requireSupabase();
    const { data: rows, error } = await client.from("categories").select("*").order("position");
    if (error) throw toApiError(error);
    return { categories: rows ?? [] };
  }

  if (parts.length === 1 && first === "suppliers" && method === "GET") return getSuppliers();
  if (parts.length === 2 && first === "suppliers" && method === "GET") return getSupplier(second);

  if (parts.length === 1 && first === "inquiries" && method === "POST") {
    const client = requireSupabase();
    const { data: result, error } = await client.rpc("create_inquiry", { p_payload: data });
    if (error) throw toApiError(error);
    return result ?? { status: "ok", message: "Your inquiry was submitted." };
  }

  if (parts.length === 1 && first === "quotations" && method === "POST") return createQuotationRequest(data);

  if (parts.length === 2 && first === "inquiries" && second === "buyer" && method === "GET") return getBuyerInquiries();
  if (parts.length === 2 && first === "inquiries" && second === "supplier" && method === "GET") return getSupplierInquiries();
  if (parts.length === 3 && first === "inquiries" && third === "status" && method === "PATCH") {
    return updateSupplierInquiryStatus(second, data);
  }

  if (parts.length === 2 && first === "inquiries" && method === "PATCH") {
    const client = requireSupabase();
    const { error } = await client.rpc("set_inquiry_status", {
      p_inquiry_id: second,
      p_status: String(data.status ?? ""),
    });
    if (error) throw toApiError(error);
    return { status: "ok", message: "Inquiry status updated." };
  }

  if (parts.length === 1 && first === "account" && method === "GET") {
    return { user: await getAuthenticatedUser() };
  }
  if (parts.length === 2 && first === "account" && second === "profile" && method === "PUT") return updateProfile(data);
  if (parts.length === 2 && first === "account" && second === "password" && method === "PUT") return changePassword(data);
  if (parts.length === 2 && first === "account" && second === "supplier-profile" && method === "PUT") return updateSupplierProfile(data);

  if (parts.length === 2 && first === "buyer" && second === "nav" && method === "GET") return getBuyerNavCounts();
  if (parts.length === 2 && first === "buyer" && second === "overview" && method === "GET") return getBuyerOverview();
  if (parts.length === 2 && first === "buyer" && second === "quotations" && method === "GET") return getBuyerQuotations();
  if (parts.length === 4 && first === "buyer" && second === "quotations" && parts[3] === "status" && method === "PATCH") {
    return updateBuyerQuotationStatus(third, data);
  }
  if (parts.length === 2 && first === "buyer" && second === "orders" && method === "GET") return getBuyerOrders();

  if (parts.length === 1 && first === "dashboard" && method === "GET") return getSupplierOverview();
  if (parts.length === 2 && first === "dashboard" && second === "nav" && method === "GET") return getSupplierNavCounts();
  if (parts.length === 2 && first === "dashboard" && second === "overview" && method === "GET") return getSupplierOverview();
  if (parts.length === 4 && first === "dashboard" && second === "notifications" && parts[3] === "read" && method === "PATCH") {
    return markSupplierNotificationRead(third);
  }
  if (parts.length === 3 && first === "dashboard" && second === "notifications" && third === "read-all" && method === "POST") {
    return markAllSupplierNotificationsRead();
  }
  if (parts.length === 2 && first === "dashboard" && second === "profile" && method === "GET") return getDashboardProfile();
  if (parts.length === 2 && first === "dashboard" && second === "products" && method === "GET") return getSupplierProducts(search);
  if (parts.length === 3 && first === "dashboard" && second === "products" && method === "GET") return getSupplierProduct(third);
  if (parts.length === 2 && first === "dashboard" && second === "orders" && method === "GET") return getSupplierOrders(search);
  if (parts.length === 3 && first === "dashboard" && second === "orders" && method === "GET") return getSupplierOrder(third);
  if (parts.length === 4 && first === "dashboard" && second === "orders" && parts[3] === "status" && method === "PATCH") {
    return updateSupplierOrderStatus(third, data);
  }
  if (parts.length === 2 && first === "dashboard" && second === "quotations" && method === "GET") return getSupplierQuotations(search);
  if (parts.length === 4 && first === "dashboard" && second === "quotations" && parts[3] === "respond" && method === "POST") {
    return respondSupplierQuotation(third, data);
  }
  if (parts.length === 4 && first === "dashboard" && second === "quotations" && parts[3] === "status" && method === "PATCH") {
    return updateSupplierQuotationStatus(third, data);
  }
  if (parts.length === 2 && first === "dashboard" && second === "messages" && method === "GET") return getSupplierMessages();
  if (parts.length === 4 && first === "dashboard" && second === "messages" && parts[3] === "read" && method === "PATCH") {
    return markSupplierMessageRead(third);
  }
  if (parts.length === 4 && first === "dashboard" && second === "messages" && parts[3] === "reply" && method === "POST") {
    return replySupplierMessage(third, data);
  }
  if (parts.length === 2 && first === "dashboard" && second === "payments" && method === "GET") return getSupplierPayments();
  if (parts.length === 2 && first === "dashboard" && second === "payouts" && method === "POST") return requestSupplierPayout(data);
  if (parts.length === 2 && first === "dashboard" && second === "settings" && method === "GET") return getSupplierSettings();
  if (parts.length === 2 && first === "dashboard" && second === "settings" && method === "PUT") return updateSupplierSettings(data);

  if (parts.length === 2 && first === "admin" && second === "overview" && method === "GET") return getAdminOverview();
  if (parts.length === 2 && first === "admin" && second === "nav" && method === "GET") return getAdminNavCounts();

  if (parts.length === 2 && first === "admin" && second === "categories" && method === "GET") return getAdminCategories();
  if (parts.length === 2 && first === "admin" && second === "categories" && method === "POST") return createAdminCategory(data);
  if (parts.length === 3 && first === "admin" && second === "categories" && method === "PATCH") return updateAdminCategory(third, data);
  if (parts.length === 3 && first === "admin" && second === "categories" && method === "DELETE") return deleteAdminCategory(third);

  if (parts.length === 2 && first === "admin" && second === "suppliers" && method === "GET") return getAdminSuppliers();
  if (parts.length === 3 && first === "admin" && second === "suppliers" && method === "GET") return getAdminSupplier(third);
  if (parts.length === 4 && first === "admin" && second === "suppliers" && parts[3] === "verify" && method === "POST") return setSupplierVerified(third, data);
  if (parts.length === 4 && first === "admin" && second === "suppliers" && parts[3] === "suspend" && method === "POST") return setSupplierActive(third, data);
  if (parts.length === 3 && first === "admin" && second === "suppliers" && method === "DELETE") return deleteSupplierAccount(third);

  if (parts.length === 2 && first === "admin" && second === "buyers" && method === "GET") return getAdminBuyers();
  if (parts.length === 3 && first === "admin" && second === "buyers" && method === "GET") return getAdminBuyer(third);
  if (parts.length === 4 && first === "admin" && second === "buyers" && parts[3] === "suspend" && method === "POST") return setBuyerActive(third, data);
  if (parts.length === 3 && first === "admin" && second === "buyers" && method === "DELETE") return deleteBuyerAccount(third);

  if (parts.length === 2 && first === "admin" && second === "orders" && method === "GET") return getAdminOrders(search);
  if (parts.length === 4 && first === "admin" && second === "orders" && parts[3] === "status" && method === "PATCH") return updateAdminOrderStatus(third, data);
  if (parts.length === 4 && first === "admin" && second === "orders" && parts[3] === "payment" && method === "PATCH") return updateAdminOrderPayment(third, data);

  if (parts.length === 2 && first === "admin" && second === "lead-users" && method === "GET") return getAdminLeadUsers(search);
  if (parts.length === 3 && first === "admin" && second === "lead-users" && method === "GET") return getAdminLeadUser(third);

  if (parts.length === 2 && first === "admin" && second === "quotation-leads" && method === "GET") return getAdminQuotationLeads(search);
  if (parts.length === 4 && first === "admin" && second === "quotation-leads" && parts[3] === "pricing" && method === "POST") return saveAdminQuotationPricing(third, data);
  if (parts.length === 4 && first === "admin" && second === "quotation-leads" && parts[3] === "send-pricing" && method === "POST") return sendAdminQuotationPricing(third, data);
  if (parts.length === 4 && first === "admin" && second === "quotation-leads" && parts[3] === "whatsapp-opened" && method === "POST") return markAdminQuotationWhatsAppOpened(third);
  if (parts.length === 4 && first === "admin" && second === "quotation-leads" && parts[3] === "email-prepared" && method === "POST") return markAdminQuotationEmailPrepared(third);
  if (parts.length === 4 && first === "admin" && second === "quotation-leads" && parts[3] === "mark-sent" && method === "POST") return markAdminQuotationSent(third, data);

  if (parts.length === 2 && first === "admin" && second === "buyer-quotations" && method === "GET") return getAdminBuyerQuotations(search);
  if (parts.length === 4 && first === "admin" && second === "buyer-quotations" && parts[3] === "approve" && method === "POST") return approveAdminBuyerQuotation(third, data);
  if (parts.length === 4 && first === "admin" && second === "buyer-quotations" && parts[3] === "reject" && method === "POST") return rejectAdminBuyerQuotation(third, data);

  if (parts.length === 2 && first === "admin" && second === "products" && method === "GET") return getAdminProducts(search);
  if (parts.length === 2 && first === "admin" && second === "products" && method === "POST") return createAdminProduct(body);
  if (parts.length === 3 && first === "admin" && second === "products" && method === "PATCH") return updateAdminProduct(third, data);
  if (parts.length === 3 && first === "admin" && second === "products" && method === "DELETE") return deleteAdminProduct(third);
  if (parts.length === 4 && first === "admin" && second === "products" && parts[3] === "feature" && method === "POST") return toggleFeaturedProduct(third);
  if (parts.length === 4 && first === "admin" && second === "products" && parts[3] === "publish" && method === "POST") return setProductPublication(third, true);
  if (parts.length === 4 && first === "admin" && second === "products" && parts[3] === "unpublish" && method === "POST") return setProductPublication(third, false);
  if (parts.length === 2 && first === "admin" && second === "reviews" && method === "GET") return getAdminReviews();
  if (parts.length === 3 && first === "admin" && second === "reviews" && method === "GET") return getAdminReviewProduct(third);
  if (parts.length === 3 && first === "admin" && second === "supplier-quotations" && method === "GET") {
    return getAdminReviewProduct(third);
  }
  if (parts.length === 4 && first === "admin" && second === "supplier-quotations" && parts[3] === "decision" && method === "POST") {
    return decideProduct(third, data);
  }
  if (parts.length === 2 && first === "admin" && second === "supplier-quotations" && method === "GET") {
    return getAdminSupplierQuotations(search);
  }

  throw new ApiError(
    "This operation is not implemented by the configured Supabase backend.",
    501,
  );
}

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const { pathname, search } = normalizePath(path);
  return await handle(pathname, method, search, body) as T;
}

async function formBody(body: FormData): Promise<{ data: Record<string, unknown>; files: File[] }> {
  const data: Record<string, unknown> = {};
  const files: File[] = [];
  body.forEach((value, key) => {
    if (value instanceof File) files.push(value);
    else data[key] = value;
  });
  return { data, files };
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, body),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  delete: <T>(path: string) => request<T>("DELETE", path),
  postForm: async <T>(path: string, body: FormData) => request<T>("POST", path, await formBody(body)),
  putForm: async <T>(path: string, body: FormData) => request<T>("PUT", path, await formBody(body)),
};

export { ApiError };
