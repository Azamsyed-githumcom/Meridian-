import { adminUser, buyerUser, categories, productBySlug, products, supplierBySlug, suppliers } from "./mockData.js";
import type { Inquiry, Product, User } from "./types.js";

/** Browser-only data adapter. It intentionally replaces the former Express/Prisma API. */
export class ApiError extends Error {
  constructor(public status: number, message: string, public errors?: Record<string, string[]>) { super(message); }
}

type SessionUser = User & { supplierProfile?: (typeof suppliers)[number] | null };
const sessionKey = "hammer-industrial-demo-user";
const inquiriesKey = "hammer-industrial-quote-requests";
const getSession = (): SessionUser | null => {
  try { return JSON.parse(localStorage.getItem(sessionKey) ?? "null") as SessionUser | null; } catch { return null; }
};
const setSession = (user: SessionUser | null) => localStorage.setItem(sessionKey, JSON.stringify(user));
const getInquiries = (): Inquiry[] => {
  try { return JSON.parse(localStorage.getItem(inquiriesKey) ?? "[]") as Inquiry[]; } catch { return []; }
};
const setInquiries = (value: Inquiry[]) => localStorage.setItem(inquiriesKey, JSON.stringify(value));
const fail = (status: number, message: string): never => { throw new ApiError(status, message); };
const asRecord = (body: unknown): Record<string, string> =>
  body instanceof FormData
    ? Object.fromEntries([...body.entries()].map(([key, value]) => [key, String(value)]))
    : (body ?? {}) as Record<string, string>;

function supplierSession(seed = suppliers[0]): SessionUser {
  return { id: seed.userId, email: seed.email, name: seed.name, role: "SUPPLIER", company: seed.companyName, phone: null, country: seed.country, city: seed.location.split(",")[0], bio: null, avatarUrl: null, active: true, createdAt: seed.createdAt, updatedAt: seed.updatedAt, supplierProfile: seed };
}

function productList(path: URL) {
  let items = [...products];
  const q = path.searchParams.get("q")?.trim().toLowerCase();
  const category = path.searchParams.get("category");
  const manufacturer = path.searchParams.get("manufacturer");
  const brand = path.searchParams.get("brand");
  const availability = path.searchParams.get("availability");
  if (q) {
    const terms = q.split(/\s+/).filter(Boolean);
    const compactQuery = q.replace(/[^a-z0-9]+/g, "");
    items = items.filter((item) => {
      const haystack = [
        item.name,
        item.summary,
        item.description,
        item.partNumber,
        item.manufacturer,
        item.equipmentBrand,
        item.equipmentModel,
        item.partType,
        item.category?.name,
        item.category?.description,
        item.supplier?.company,
        item.supplier?.name,
        item.supplier?.supplierProfile?.companyName,
      ].filter(Boolean).join(" ").toLowerCase();
      if (terms.every((term) => haystack.includes(term))) return true;
      if (compactQuery) return haystack.replace(/[^a-z0-9]+/g, "").includes(compactQuery);
      return false;
    });
  }
  if (category) items = items.filter((item) => item.category.slug === category);
  if (manufacturer) items = items.filter((item) => item.manufacturer === manufacturer);
  if (brand) items = items.filter((item) => item.equipmentBrand === brand);
  if (availability) items = items.filter((item) => item.availability === availability);
  const sort = path.searchParams.get("sort");
  if (sort === "price-asc") items.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") items.sort((a, b) => b.price - a.price);
  if (sort === "name") items.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "part-number") items.sort((a, b) => (a.partNumber ?? "").localeCompare(b.partNumber ?? ""));
  if (sort === "views") items.sort((a, b) => b.views - a.views);
  if (sort === "availability") {
    const order = { IN_STOCK: 0, LIMITED: 1, ON_REQUEST: 2 } as const;
    items.sort((a, b) => order[a.availability ?? "ON_REQUEST"] - order[b.availability ?? "ON_REQUEST"]);
  }
  if (sort === "featured") items.sort((a, b) => Number(b.featured) - Number(a.featured));
  const page = Math.max(1, Number(path.searchParams.get("page")) || 1);
  const requestedLimit = Math.floor(Number(path.searchParams.get("limit")));
  const pageSize = Number.isFinite(requestedLimit) && requestedLimit > 0 ? Math.min(60, requestedLimit) : 24;
  return { products: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, totalPages: Math.max(1, Math.ceil(items.length / pageSize)), categories, manufacturers: [...new Set(products.map((item) => item.manufacturer).filter(Boolean))], brands: [...new Set(products.map((item) => item.equipmentBrand).filter(Boolean))] };
}

async function request<T>(method: string, rawPath: string, body?: unknown): Promise<T> {
  const path = new URL(rawPath, window.location.origin);
  const route = path.pathname; const user = getSession(); const data = asRecord(body);
  if (route === "/auth/me") return { user } as T;
  if (route === "/auth/logout") { setSession(null); return { status: "ok" } as T; }
  if (route === "/auth/google") { const next = { ...buyerUser, supplierProfile: null }; setSession(next); return { status: "success", redirect: "/account" } as T; }
  if (route === "/auth/login" || route === "/auth/register") {
    const email = (data.email || "").toLowerCase();
    const next = email === adminUser.email ? { ...adminUser, supplierProfile: null } : email.includes("freja") || email.includes("supplier") ? supplierSession() : { ...buyerUser, name: data.name || buyerUser.name, email: data.email || buyerUser.email, company: data.company || buyerUser.company, supplierProfile: null };
    setSession(next); const redirect = next.role === "ADMIN" ? "/admin" : next.role === "SUPPLIER" ? "/dashboard" : "/account";
    return { status: "success", redirect } as T;
  }
  if (route === "/products/home") return { products, categories: categories.map((category) => ({ ...category, products: products.filter((product) => product.categoryId === category.id).map((product) => ({ id: product.id })) })), approvedCount: products.length, supplierCount: suppliers.length, pendingCount: 4 } as T;
  if (route === "/products") return productList(path) as T;
  if (route === "/suppliers") return { suppliers } as T;
  if (route.startsWith("/suppliers/")) { const supplier = supplierBySlug(route.split("/").pop()!); return supplier ? { supplier } as T : fail(404, "Supplier not found"); }
  if (route === "/products/supplier/list") return { products: user?.supplierProfile?.user.products ?? [] } as T;
  if (route.startsWith("/products/supplier/")) { const product = (user?.supplierProfile?.user.products ?? []).find((item) => item.id === route.split("/").pop()); return product ? { product, categories } as T : fail(404, "Product not found"); }
  if (route.startsWith("/products/")) { const product = productBySlug(route.split("/").pop()!); return product ? { product, related: products.filter((item) => item.categoryId === product.categoryId && item.id !== product.id).slice(0, 4) } as T : fail(404, "Product not found"); }
  if (route === "/inquiries/buyer") return { inquiries: getInquiries() } as T;
  if (route === "/inquiries/supplier") return { inquiries: getInquiries() } as T;
  if (route === "/inquiries" && method === "POST") { const attachment = body instanceof FormData ? body.get("attachment") : null; const inquiry: Inquiry = { id: `quote-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, productId: data.productId, buyerId: user?.id ?? "guest", supplierId: data.supplierId, name: data.name || user?.name || "Visitor", email: data.email || user?.email || "", company: data.company || null, phone: data.phone || null, quantity: Number(data.quantity) || null, message: data.message || "", partNumber: data.partNumber || null, deliveryLocation: data.deliveryLocation || null, timeline: data.timeline || null, partPreference: data.partPreference || null, shippingMethod: data.shippingMethod || null, productNote: data.productNote || null, requestNotes: data.requestNotes || null, quoteRef: data.quoteRef || null, attachmentName: attachment instanceof File && attachment.name ? attachment.name : null, status: "NEW", createdAt: new Date().toISOString() }; setInquiries([inquiry, ...getInquiries()]); return { status: "success", message: "Quote request received. A parts specialist will respond shortly." } as T; }
  if (route === "/dashboard/overview") return { metrics: { products: user?.supplierProfile?.user.products.length ?? 0, pending: 0, inquiries: getInquiries().length, views: 1234 }, products: user?.supplierProfile?.user.products ?? [], inquiries: getInquiries() } as T;
  if (route === "/dashboard/profile") return { profile: user?.supplierProfile ?? null } as T;
  if (route === "/admin/overview") { const timestamp = new Date().toISOString(); return { pendingCount: 4, approvedCount: products.length, supplierCount: suppliers.length, buyerCount: 12, pending: products.slice(0, 4), activity: [{ id: "activity-1", type: "QUOTE", message: "New quote request received from a fleet operator.", actorId: null, productId: null, createdAt: timestamp }, { id: "activity-2", type: "INVENTORY", message: "Inventory updated for K3V112DTP hydraulic pump.", actorId: null, productId: null, createdAt: timestamp }] } as T; }
  if (route === "/admin/reviews") return { products: products.slice(0, 4).map((product) => ({ ...product, status: "PENDING" })) } as T;
  if (route.startsWith("/admin/reviews/")) { const product = products.find((item) => item.id === route.split("/").pop()); return product ? { product: { ...product, status: "PENDING" } } as T : fail(404, "Review not found"); }
  if (route === "/admin/products") return { products } as T;
  if (route === "/admin/users") return { users: [adminUser, buyerUser, ...suppliers.map((supplier) => supplierSession(supplier))] } as T;
  if (route === "/admin/categories") return { categories: categories.map((category) => ({ ...category, _count: { products: products.filter((product) => product.categoryId === category.id).length } })) } as T;
  return { status: "success", message: "Saved in this browser session." } as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path), post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, body), patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  delete: <T>(path: string) => request<T>("DELETE", path), postForm: <T>(path: string, body: FormData) => request<T>("POST", path, body), putForm: <T>(path: string, body: FormData) => request<T>("PUT", path, body),
};
