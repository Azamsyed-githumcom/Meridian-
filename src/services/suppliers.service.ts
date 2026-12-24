import { requireSupabase } from "@/lib/supabase.js";
import { requireRole } from "@/services/auth.service.js";
import { fetchOrderContext, fetchProductContext, fetchProfilesMap, fetchQuotationContext, fetchRows, fetchSuppliersMap } from "@/services/context.js";
import { ApiError, toApiError } from "@/services/errors.js";
import {
  adminOrderView,
  adminQuotationView,
  b,
  mapBuyerSupplierRef,
  mapOrder,
  mapProduct,
  mapQuotation,
  mapSupplierProfile,
  mapSupplierRecord,
  n,
  s,
  type Row,
} from "@/services/mappers.js";
import type { AdminSupplierRecord, SupplierProfile } from "@/utils/types.js";

function publicSupplier(profile: Row, supplier: Row | null, products: { id: string; price?: number }[]): SupplierProfile {
  return {
    ...mapSupplierProfile(supplier ?? { user_id: profile.id, company_name: s(profile.company) || s(profile.name), slug: s(profile.id), created_at: profile.created_at, updated_at: profile.updated_at }, profile),
    user: { products },
  };
}

export async function getSuppliers() {
  const [profiles, supplierMap] = await Promise.all([fetchProfilesMap(), fetchSuppliersMap()]);
  const { raw } = await fetchProductContext();
  const list = Array.from(profiles.values())
    .filter((profile) => s(profile.role).toUpperCase() === "SUPPLIER" && b(profile.active, true))
    .map((profile) => {
      const products = raw.filter((product) => s(product.supplier_id) === s(profile.id) && s(product.status).toUpperCase() === "APPROVED" && b(product.is_published)).map((product) => ({ id: s(product.id), price: n(product.price) }));
      return publicSupplier(profile, supplierMap.get(s(profile.id)) ?? null, products);
    })
    .sort((a, b) => a.companyName.localeCompare(b.companyName));
  return { suppliers: list };
}

export async function getSupplier(token: string) {
  const [suppliers, profiles] = await Promise.all([fetchSuppliersMap(), fetchProfilesMap()]);
  const supplier = Array.from(suppliers.values()).find((row) => s(row.slug) === token || s(row.user_id) === token || s(row.id) === token) ?? null;
  const profile = supplier ? profiles.get(s(supplier.user_id)) ?? null : null;
  if (!supplier || !profile) throw new ApiError("Supplier not found.", 404);
  const { raw, ctx } = await fetchProductContext();
  const visible = raw
    .filter((row) => s(row.supplier_id) === s(profile.id) && s(row.status).toUpperCase() === "APPROVED" && b(row.is_published))
    .map((row) => mapProduct(row, ctx))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return { supplier: { ...publicSupplier(profile, supplier, visible.map((product) => ({ id: product.id, price: product.price }))), user: { products: visible } } };
}

export async function getDashboardProfile() {
  const profile = await requireRole("SUPPLIER");
  const client = requireSupabase();
  const { data: supplier, error } = await client.from("suppliers").select("*").eq("user_id", profile.id).maybeSingle();
  if (error) throw toApiError(error);
  const mapped = mapSupplierProfile((supplier as Row | null) ?? { user_id: profile.id, company_name: s(profile.company) || s(profile.name), slug: s(profile.id), created_at: profile.created_at, updated_at: profile.updated_at }, profile);
  const fields = [mapped.companyName, mapped.tagline, mapped.description, mapped.location, mapped.country, mapped.website, mapped.foundedYear, mapped.specialties, mapped.heroImageUrl, mapped.logoUrl, mapped.phone, mapped.address, mapped.businessType];
  const completed = fields.filter((value) => value !== null && value !== undefined && String(value).trim() !== "").length;
  return { profile: mapped, completion: Math.round((completed / fields.length) * 100) };
}

async function adminSupplierMetrics(supplierProfile: Row, allProducts: Row[], allQuotes: Row[], allOrders: Row[]): Promise<AdminSupplierRecord["metrics"]> {
  const id = s(supplierProfile.id);
  const products = allProducts.filter((row) => s(row.supplier_id) === id);
  const orders = allOrders.filter((row) => s(row.supplier_id) === id);
  const quotes = allQuotes.filter((row) => s(row.supplier_id) === id);
  return {
    products: products.length,
    approved: products.filter((row) => s(row.status).toUpperCase() === "APPROVED").length,
    pending: products.filter((row) => s(row.status).toUpperCase() === "PENDING").length,
    orders: orders.length,
    orderValue: orders.filter((row) => s(row.status).toUpperCase() !== "CANCELLED").reduce((sum, row) => sum + n(row.total), 0),
    openQuotes: quotes.filter((row) => !["ACCEPTED", "DECLINED", "EXPIRED"].includes(s(row.status).toUpperCase())).length,
  };
}

export async function getAdminSuppliers() {
  await requireRole("ADMIN");
  const [profiles, suppliers, products, quotations, orders] = await Promise.all([
    fetchRows("profiles", "*"),
    fetchRows("suppliers", "*"),
    fetchRows("products", "*"),
    fetchRows("quotations", "*"),
    fetchRows("orders", "*"),
  ]);
  const supplierMap = new Map(suppliers.map((row) => [s(row.user_id), row]));
  const rows = await Promise.all(profiles
    .filter((profile) => s(profile.role).toUpperCase() === "SUPPLIER")
    .map(async (profile) => mapSupplierRecord(profile, supplierMap.get(s(profile.id)) ?? null, await adminSupplierMetrics(profile, products, quotations, orders))));
  rows.sort((a, b) => a.supplierProfile.companyName.localeCompare(b.supplierProfile.companyName));
  return { suppliers: rows };
}

export async function getAdminSupplier(userId: string) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { data: profile, error } = await client.from("profiles").select("*").eq("id", userId).eq("role", "SUPPLIER").maybeSingle();
  if (error) throw toApiError(error);
  if (!profile) throw new ApiError("Supplier not found.", 404);
  const [suppliers, products, quotations, orders] = await Promise.all([fetchRows("suppliers", "*"), fetchRows("products", "*"), fetchRows("quotations", "*"), fetchRows("orders", "*")]);
  const supplierProfile = suppliers.find((row) => s(row.user_id) === userId) ?? null;
  const supplier = mapSupplierRecord(profile as Row, supplierProfile, await adminSupplierMetrics(profile as Row, products, quotations, orders));
  const { ctx: pctx, raw: productRows } = await fetchProductContext();
  const supplierProducts = productRows.filter((row) => s(row.supplier_id) === userId).map((row) => mapProduct(row, pctx)).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  const { ctx: octx, orderRows } = await fetchOrderContext();
  const supplierOrders = orderRows.filter((row) => s(row.supplier_id) === userId).map((row) => adminOrderView(mapOrder(row, octx), octx)).sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());
  const { ctx: qctx, quotationRows } = await fetchQuotationContext();
  const supplierQuotes = quotationRows.filter((row) => s(row.supplier_id) === userId).map((row) => adminQuotationView(mapQuotation(row, qctx))).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return { supplier, products: supplierProducts, orders: supplierOrders, quotations: supplierQuotes };
}

export async function setSupplierVerified(userId: string, data: Record<string, unknown>) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { data: current, error: fetchError } = await client.from("suppliers").select("*").eq("user_id", userId).maybeSingle();
  if (fetchError) throw toApiError(fetchError);
  if (!current) throw new ApiError("Supplier not found.", 404);
  const verified = data.verified !== undefined ? b(data.verified) : !b((current as Row).verified);
  const { error } = await client.from("suppliers").update({ verified, updated_at: new Date().toISOString() }).eq("user_id", userId);
  if (error) throw toApiError(error);
  const { data: profile } = await client.from("profiles").select("*").eq("id", userId).single();
  const { data: supplier } = await client.from("suppliers").select("*").eq("user_id", userId).single();
  return { status: "ok", supplier: mapSupplierRecord(profile as Row, supplier as Row, { products: 0, approved: 0, pending: 0, orders: 0, orderValue: 0, openQuotes: 0 }) };
}

export async function setSupplierActive(userId: string, data: Record<string, unknown>) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { data: current, error: fetchError } = await client.from("profiles").select("*").eq("id", userId).eq("role", "SUPPLIER").maybeSingle();
  if (fetchError) throw toApiError(fetchError);
  if (!current) throw new ApiError("Supplier not found.", 404);
  const active = data.active !== undefined ? b(data.active) : !b((current as Row).active, true);
  const { error } = await client.from("profiles").update({ active, updated_at: new Date().toISOString() }).eq("id", userId);
  if (error) throw toApiError(error);
  return getAdminSupplier(userId);
}

export async function deleteSupplierAccount(userId: string) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { error } = await client.rpc("admin_delete_account", { p_user_id: userId });
  if (error) throw toApiError(error);
  return { status: "ok", message: "Supplier deleted." };
}
