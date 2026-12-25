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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CACHE_TTL = 5 * 60 * 1000;
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7;
const SIGNED_URL_REFRESH_MARGIN = 24 * 60 * 60 * 1000;

type CacheEntry<T> = { value: T; expiresAt: number };

let generation = 0;
const categoryCache = new Map<string, CacheEntry<Row[]>>();
const categoryInflight = new Map<string, Promise<Row[]>>();
const publicSupplierCache = new Map<string, CacheEntry<Map<string, Row>>>();
const publicSupplierInflight = new Map<string, Promise<Map<string, Row>>>();
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();
let signedUrlInflight = new Map<string, Promise<Map<string, string>>>();

function cached<T>(
  store: Map<string, CacheEntry<T>>,
  inflight: Map<string, Promise<T>>,
  key: string,
  fn: () => Promise<T>,
): Promise<T> {
  const entry = store.get(key);
  if (entry && entry.expiresAt > Date.now()) return Promise.resolve(entry.value);
  const pending = inflight.get(key);
  if (pending) return pending;
  const currentGeneration = generation;
  const promise = fn()
    .then((value) => {
      if (currentGeneration === generation) {
        store.set(key, { value, expiresAt: Date.now() + CACHE_TTL });
      }
      return value;
    })
    .finally(() => {
      if (inflight.get(key) === promise) inflight.delete(key);
    });
  inflight.set(key, promise);
  return promise;
}

export function clearServiceCaches() {
  generation += 1;
  categoryCache.clear();
  categoryInflight.clear();
  publicSupplierCache.clear();
  publicSupplierInflight.clear();
  signedUrlCache.clear();
  signedUrlInflight = new Map();
}

function validUuids(values: unknown[]): string[] {
  return Array.from(new Set(values.map((value) => s(value)).filter((value) => UUID_RE.test(value))));
}

export async function fetchRows(table: string, select = "*", orderBy?: string, ascending = true, limit?: number): Promise<Row[]> {
  const client = requireSupabase();
  let query = client.from(table).select(select);
  if (orderBy) query = query.order(orderBy, { ascending });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw toApiError(error);
  return (data ?? []) as Row[];
}

export async function fetchRowsIn(
  table: string,
  select: string,
  column: string,
  values: unknown[],
  orderBy?: string,
  ascending = true,
): Promise<Row[]> {
  const ids = validUuids(values);
  if (!ids.length) return [];
  const client = requireSupabase();
  let query = client.from(table).select(select).in(column, ids);
  if (orderBy) query = query.order(orderBy, { ascending });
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

async function fetchCategoryRows(): Promise<Row[]> {
  return cached(categoryCache, categoryInflight, "all", async () => {
    return fetchRows("categories", "*", "position", true);
  });
}

async function fetchCategoryCounts(): Promise<Record<string, number>> {
  const client = requireSupabase();
  const { data, error } = await client.from("products").select("category_id");
  if (error) throw toApiError(error);
  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as Row[]) {
    const id = s(row.category_id);
    counts[id] = (counts[id] ?? 0) + 1;
  }
  return counts;
}

export async function fetchCategories(includeCounts = true): Promise<{ rows: Row[]; map: Map<string, Category> }> {
  const rows = await fetchCategoryRows();
  const counts = includeCounts ? await fetchCategoryCounts() : undefined;
  return { rows, map: mapCategories(rows, counts) };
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

export async function fetchPublicSuppliersMap(): Promise<Map<string, Row>> {
  return cached(publicSupplierCache, publicSupplierInflight, "all", async () => {
    const rows = await fetchRows("public_suppliers", "*");
    return new Map(rows.map((row) => [s(row.user_id), row]));
  });
}

export function directoryProfiles(publicSuppliers: Map<string, Row>, current?: Row | null): Map<string, Row> {
  const profiles = new Map<string, Row>();
  if (current && s(current.id)) profiles.set(s(current.id), current);
  for (const [userId, supplier] of publicSuppliers) {
    if (!profiles.has(userId)) profiles.set(userId, profileFromPublicSupplier(supplier));
  }
  return profiles;
}

async function isAuthenticated(): Promise<boolean> {
  const client = requireSupabase();
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

export async function fetchProfilesMap(): Promise<Map<string, Row>> {
  const publicSuppliers = await fetchPublicSuppliersMap();
  const rows = (await isAuthenticated()) ? await fetchRows("profiles", "*") : [];
  const map = new Map(rows.map((row) => [s(row.id), row]));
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

async function signPaths(paths: string[]): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const now = Date.now();
  const missing: string[] = [];
  for (const path of paths) {
    const cached = signedUrlCache.get(path);
    if (cached && cached.expiresAt - SIGNED_URL_REFRESH_MARGIN > now) result.set(path, cached.url);
    else missing.push(path);
  }
  if (!missing.length) return result;

  const toSign = Array.from(new Set(missing)).sort();
  const signKey = toSign.join("|");
  let pending = signedUrlInflight.get(signKey);
  if (!pending) {
    const currentGeneration = generation;
    pending = (async () => {
      try {
        const client = requireSupabase();
        const { data } = await client.storage
          .from("product-images")
          .createSignedUrls(toSign, SIGNED_URL_TTL_SECONDS);
        const signed = new Map<string, string>();
        for (const item of data ?? []) {
          if (item.path && item.signedUrl) {
            signed.set(item.path, item.signedUrl);
            if (currentGeneration === generation) {
              signedUrlCache.set(item.path, {
                url: item.signedUrl,
                expiresAt: now + SIGNED_URL_TTL_SECONDS * 1000,
              });
            }
          }
        }
        return signed;
      } catch {
        return new Map<string, string>();
      }
    })().finally(() => {
      if (signedUrlInflight.get(signKey) === pending) signedUrlInflight.delete(signKey);
    });
    signedUrlInflight.set(signKey, pending);
  }
  const signed = await pending;
  for (const path of missing) {
    const url = signed.get(path);
    if (url) result.set(path, url);
  }
  return result;
}

export async function fetchProductImagesMap(productIds?: unknown[]): Promise<Map<string, string[]>> {
  const rows = productIds
    ? await fetchRowsIn("product_images", "*", "product_id", productIds, "position", true)
    : await fetchRows("product_images", "*", "position", true);
  const directPaths = new Set(
    rows
      .filter((row) => s(row.url))
      .map((row) => s(row.storage_path))
      .filter(Boolean),
  );
  const paths = rows
    .map((row) => s(row.storage_path))
    .filter((path) => path && !directPaths.has(path));
  const signed = paths.length ? await signPaths(Array.from(new Set(paths))) : new Map<string, string>();
  const map = new Map<string, string[]>();
  for (const row of rows) {
    const productId = s(row.product_id);
    const url = s(row.url) || signed.get(s(row.storage_path)) || "";
    if (!url) continue;
    const list = map.get(productId) ?? [];
    list.push(url);
    map.set(productId, list);
  }
  return map;
}

export async function buildProductContext(
  productRows: Row[],
  options: { profile?: Row | null } = {},
): Promise<ProductContext> {
  const productIds = productRows.map((row) => s(row.id));
  const [categories, publicSuppliers, images] = await Promise.all([
    fetchCategories(false),
    fetchPublicSuppliersMap(),
    fetchProductImagesMap(productIds),
  ]);
  return {
    categories: categories.map,
    profiles: directoryProfiles(publicSuppliers, options.profile),
    suppliers: publicSuppliers,
    images,
  };
}

export async function fetchProductContext(): Promise<{ ctx: ProductContext; raw: Row[] }> {
  const [categories, profiles, suppliers, images, products] = await Promise.all([
    fetchCategories(false),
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

export async function buildQuotationContext(
  quotationRows: Row[],
  options: { profile?: Row | null } = {},
): Promise<QuotationContext & { itemRows: Row[]; quotationRows: Row[] }> {
  const quotationIds = quotationRows.map((row) => s(row.id));
  const productIds = quotationRows.map((row) => s(row.product_id));
  const [items, products, publicSuppliers] = await Promise.all([
    fetchRowsIn("quotation_items", "*", "quotation_id", quotationIds, "position", true),
    fetchRowsIn("products", "id,slug,name,part_number", "id", productIds),
    fetchPublicSuppliersMap(),
  ]);
  return {
    items,
    itemRows: items,
    quotationRows,
    profiles: directoryProfiles(publicSuppliers, options.profile),
    suppliers: publicSuppliers,
    products: new Map(products.map((row) => [s(row.id), row])),
  };
}

export async function fetchQuotationContext(): Promise<{
  ctx: QuotationContext & { itemRows: Row[]; quotationRows: Row[] };
  itemRows: Row[];
  quotationRows: Row[];
}> {
  const [quotations, items, profiles, suppliers, products] = await Promise.all([
    fetchRows("quotations", "*", "created_at", false),
    fetchRows("quotation_items", "*", "position", true),
    fetchProfilesMap(),
    fetchSuppliersMap(),
    fetchRows("products", "id,slug,name,part_number"),
  ]);
  return {
    ctx: {
      items,
      itemRows: items,
      quotationRows: quotations,
      profiles,
      suppliers,
      products: new Map(products.map((row) => [s(row.id), row])),
    },
    itemRows: items,
    quotationRows: quotations,
  };
}

export async function buildOrderContext(
  orderRows: Row[],
  options: { profile?: Row | null; includeEvents?: boolean; includeImages?: boolean } = {},
): Promise<OrderContext> {
  const orderIds = orderRows.map((row) => s(row.id));
  const items = orderIds.length
    ? await fetchRowsIn("order_items", "*", "order_id", orderIds, "position", true)
    : [];
  const productIds = [
    ...orderRows.map((row) => s(row.product_id)),
    ...items.map((row) => s(row.product_id)),
  ];
  const includeEvents = options.includeEvents !== false;
  const includeImages = options.includeImages !== false;
  const [events, publicSuppliers, productImages] = await Promise.all([
    includeEvents ? fetchRowsIn("order_events", "*", "order_id", orderIds, "created_at", true) : Promise.resolve([]),
    fetchPublicSuppliersMap(),
    includeImages ? fetchProductImagesMap(productIds) : Promise.resolve(new Map<string, string[]>()),
  ]);
  return {
    items,
    events,
    profiles: directoryProfiles(publicSuppliers, options.profile),
    suppliers: publicSuppliers,
    products: new Map(),
    productImages,
  };
}

export async function fetchOrderContext(): Promise<{ ctx: OrderContext; orderRows: Row[] }> {
  const [orders, items, events, profiles, suppliers, products, productImages] = await Promise.all([
    fetchRows("orders", "*", "placed_at", false),
    fetchRows("order_items", "*", "position", true),
    fetchRows("order_events", "*", "created_at", true),
    fetchProfilesMap(),
    fetchSuppliersMap(),
    fetchRows("products", "id,slug,name,part_number"),
    fetchProductImagesMap(),
  ]);
  return {
    orderRows: orders,
    ctx: {
      items,
      events,
      profiles,
      suppliers,
      products: new Map(products.map((row) => [s(row.id), row])),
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
