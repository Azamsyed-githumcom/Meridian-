import { requireSupabase } from "@/lib/supabase.js";
import { toApiError } from "@/services/errors.js";
import {
  mapCategories,
  mapSupplierProfile,
  s,
  type OrderContext,
  type ProductContext,
  type QuotationContext,
  type Row,
} from "@/services/mappers.js";
import type { Category } from "@/utils/types.js";

export async function fetchRows(table: string, select = "*", orderBy?: string, ascending = true, limit?: number): Promise<Row[]> {
  const client = requireSupabase();
  let query = client.from(table).select(select);
  if (orderBy) query = query.order(orderBy, { ascending });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw toApiError(error);
  return (data ?? []) as Row[];
}

export async function fetchProfile(userId: string): Promise<Row | null> {
  const client = requireSupabase();
  const { data, error } = await client.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) throw toApiError(error);
  return (data as Row | null) ?? null;
}

export async function fetchSupplierByUser(userId: string): Promise<Row | null> {
  const client = requireSupabase();
  const { data, error } = await client.from("suppliers").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw toApiError(error);
  return (data as Row | null) ?? null;
}

export async function fetchCategories(): Promise<{ rows: Row[]; map: Map<string, Category> }> {
  const rows = await fetchRows("categories", "*", "position", true);
  const client = requireSupabase();
  const { data, error } = await client.from("products").select("category_id");
  if (error) throw toApiError(error);
  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as Row[]) {
    const id = String(row.category_id);
    counts[id] = (counts[id] ?? 0) + 1;
  }
  return { rows, map: mapCategories(rows, counts) };
}

async function isAuthenticated(): Promise<boolean> {
  const client = requireSupabase();
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

export async function fetchPublicSuppliersMap(): Promise<Map<string, Row>> {
  const rows = await fetchRows("public_suppliers", "*");
  return new Map(rows.map((row) => [s(row.user_id), row]));
}

function profileFromPublicSupplier(row: Row): Row {
  return {
    id: s(row.user_id),
    name: s(row.profile_name) || s(row.contact_name) || s(row.company_name),
    company: s(row.profile_company) || s(row.company_name),
    city: s(row.profile_city) || s(row.city),
    country: s(row.profile_country) || s(row.country),
    role: "SUPPLIER",
    active: true,
    email: "",
    created_at: s(row.created_at),
    updated_at: s(row.updated_at),
  };
}

export async function fetchProfilesMap(): Promise<Map<string, Row>> {
  const publicSuppliers = await fetchPublicSuppliersMap();
  const rows = (await isAuthenticated()) ? await fetchRows("profiles", "*") : [];
  const map = new Map(rows.map((row) => [String(row.id), row]));
  for (const [userId, supplier] of publicSuppliers) {
    if (!map.has(userId)) map.set(userId, profileFromPublicSupplier(supplier));
  }
  return map;
}

export async function fetchSuppliersMap(): Promise<Map<string, Row>> {
  const publicSuppliers = await fetchPublicSuppliersMap();
  const rows = (await isAuthenticated()) ? await fetchRows("suppliers", "*") : [];
  const map = new Map(publicSuppliers);
  for (const row of rows) map.set(s(row.user_id), row);
  return map;
}

export async function fetchProductImagesMap(): Promise<Map<string, string[]>> {
  const rows = await fetchRows("product_images", "*", "position", true);
  const signed = new Map<string, string>();
  const paths = rows
    .map((row) => String(row.storage_path ?? "").trim())
    .filter((path) => path && !rows.some((row) => String(row.storage_path ?? "").trim() === path && String(row.url ?? "").trim()));
  if (paths.length) {
    try {
      const client = requireSupabase();
      const { data } = await client.storage.from("product-images").createSignedUrls(Array.from(new Set(paths)), 60 * 60 * 24 * 7);
      for (const item of data ?? []) {
        if (item.path && item.signedUrl) signed.set(item.path, item.signedUrl);
      }
    } catch {
      // Fall through to any stored URL; public products still render static assets.
    }
  }
  const map = new Map<string, string[]>();
  for (const row of rows) {
    const productId = String(row.product_id);
    const url = String(row.url ?? "").trim() || signed.get(String(row.storage_path ?? "").trim()) || "";
    if (!url) continue;
    const list = map.get(productId) ?? [];
    list.push(url);
    map.set(productId, list);
  }
  return map;
}

export async function fetchProductContext(): Promise<{ ctx: ProductContext; raw: Row[] }> {
  const [categories, profiles, suppliers, images, products] = await Promise.all([
    fetchCategories(),
    fetchProfilesMap(),
    fetchSuppliersMap(),
    fetchProductImagesMap(),
    fetchRows("products", "*", "created_at", false),
  ]);
  return {
    raw: products,
    ctx: {
      categories: categories.map,
      profiles,
      suppliers,
      images,
    },
  };
}

export async function fetchQuotationContext(): Promise<{
  ctx: QuotationContext & { itemRows: Row[]; quotationRows: Row[] };
  itemRows: Row[];
  quotationRows: Row[];
}> {
  const [quotations, items, profiles, suppliers] = await Promise.all([
    fetchRows("quotations", "*", "created_at", false),
    fetchRows("quotation_items", "*", "position", true),
    fetchProfilesMap(),
    fetchSuppliersMap(),
  ]);
  const { raw: products } = await fetchProductContext();
  return {
    ctx: {
      items: items,
      itemRows: items,
      quotationRows: quotations,
      profiles,
      suppliers,
      products: new Map(products.map((row) => [String(row.id), row])),
    },
    itemRows: items,
    quotationRows: quotations,
  };
}

export async function fetchOrderContext(): Promise<{ ctx: OrderContext; orderRows: Row[] }> {
  const [orders, items, events, profiles, suppliers, products, productImages] = await Promise.all([
    fetchRows("orders", "*", "placed_at", false),
    fetchRows("order_items", "*", "position", true),
    fetchRows("order_events", "*", "created_at", true),
    fetchProfilesMap(),
    fetchSuppliersMap(),
    fetchRows("products", "*"),
    fetchProductImagesMap(),
  ]);
  return {
    orderRows: orders,
    ctx: {
      items,
      events,
      profiles,
      suppliers,
      products: new Map(products.map((row) => [String(row.id), row])),
      productImages,
    },
  };
}

export async function fetchSupplierProfile(userId: string): Promise<{ profile: Row | null; supplier: Row | null }> {
  const [profile, supplier] = await Promise.all([fetchProfile(userId), fetchSupplierByUser(userId)]);
  return { profile, supplier };
}

export function supplierProfileFromRow(row: Row, profile?: Row | null) {
  return mapSupplierProfile(row, profile ?? undefined);
}
