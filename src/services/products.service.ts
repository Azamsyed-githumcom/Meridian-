import { requireSupabase } from "@/lib/supabase.js";
import { requireProfile, requireRole } from "@/services/auth.service.js";
import {
  buildProductContext,
  fetchProductContext,
  fetchRowsIn,
  fetchCategories,
  fetchProfilesMap,
  fetchSuppliersMap,
  fetchProductImagesMap,
} from "@/services/context.js";
import { ApiError, toApiError, validationError } from "@/services/errors.js";
import {
  b,
  compact,
  dbAvailability,
  mapCategory,
  mapProduct,
  n,
  s,
  splitList,
  type ProductContext,
  type Row,
} from "@/services/mappers.js";
import { uploadProductImage } from "@/services/storage.service.js";
import type { Category, Product } from "@/utils/types.js";

type Payload = Record<string, any>;
type ProductInput = { data: Payload; files: File[] };

function input(value: unknown): ProductInput {
  if (value && typeof value === "object" && "data" in (value as Row) && "files" in (value as Row)) {
    return value as ProductInput;
  }
  return { data: (value ?? {}) as Payload, files: [] };
}

function parseTextList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => s(item)).filter(Boolean);
  if (value instanceof File) return [];
  const raw = s(value);
  if (!raw) return [];
  if (raw.startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map((item) => s(item)).filter(Boolean) : [];
    } catch {
      return [];
    }
  }
  return raw.split(/[\r\n,]+/).map((item) => item.trim()).filter(Boolean);
}

function parseSpecs(data: Payload): { label: string; value: string }[] {
  const labels = Array.isArray(data.specLabel) ? data.specLabel : data.specLabel !== undefined ? [data.specLabel] : [];
  const values = Array.isArray(data.specValue) ? data.specValue : data.specValue !== undefined ? [data.specValue] : [];
  const pairs = labels.map((label: unknown, index: number) => ({ label: s(label), value: s(values[index]) })).filter((item: { label: string; value: string }) => item.label || item.value);
  if (pairs.length) return pairs;
  const raw = data.specifications;
  if (Array.isArray(raw)) return raw.map((item: Row) => ({ label: s(item.label), value: s(item.value) })).filter((item: { label: string; value: string }) => item.label || item.value);
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((item: Row) => ({ label: s(item.label), value: s(item.value) })).filter((item: { label: string; value: string }) => item.label || item.value);
    } catch {
      return raw.split(/[\r\n]+/).map((line) => {
        const [label, ...rest] = line.split(":");
        return { label: s(label), value: s(rest.join(":")) };
      }).filter((item) => item.label || item.value);
    }
  }
  return [];
}

function collectImageUrls(data: Payload): string[] {
  const raw = [
    ...parseTextList(data.existingImages),
    ...parseTextList(data.imageUrls),
    ...(Array.isArray(data.images) ? data.images.filter((item: unknown) => typeof item === "string") : []),
  ];
  return Array.from(new Set(raw.filter((url) => {
    if (!url || url.startsWith("data:") || url.startsWith("blob:")) return false;
    return /^https?:\/\//i.test(url) || url.startsWith("/");
  })));
}

function productFields(data: Payload, current?: Row): Record<string, unknown> {
  const price = n(data.price, n(current?.price));
  const moq = Math.max(1, Math.round(n(data.moq, n(current?.moq, 1))));
  return compact({
    name: s(data.name, s(current?.name)),
    summary: s(data.summary, s(current?.summary)),
    description: s(data.description, s(current?.description)),
    category_id: s(data.categoryId, s(current?.category_id)),
    price: Math.max(0, price),
    moq,
    lead_time: s(data.leadTime, s(current?.lead_time, "Contact for lead time")) || "Contact for lead time",
    origin: data.origin !== undefined ? s(data.origin) || null : (current?.origin ?? null),
    part_number: data.partNumber !== undefined ? s(data.partNumber) || null : (current?.part_number ?? null),
    manufacturer: data.manufacturer !== undefined ? s(data.manufacturer) || null : (current?.manufacturer ?? null),
    equipment_brand: data.equipmentBrand !== undefined ? s(data.equipmentBrand) || null : (current?.equipment_brand ?? null),
    equipment_model: data.equipmentModel !== undefined ? s(data.equipmentModel) || null : (current?.equipment_model ?? null),
    part_type: data.partType !== undefined ? s(data.partType) || null : (current?.part_type ?? null),
    availability: data.availability !== undefined ? dbAvailability(data.availability) : (current?.availability ?? "ON_REQUEST"),
  });
}

function validateRequired(data: Payload, current?: Row) {
  const errors: Record<string, string[]> = {};
  const name = s(data.name, s(current?.name));
  const categoryId = s(data.categoryId, s(current?.category_id));
  if (!name) errors.name = ["Product name is required."];
  if (!categoryId) errors.categoryId = ["Category is required."];
  if (!s(data.summary, s(current?.summary))) errors.summary = ["Short summary is required."];
  if (!s(data.description, s(current?.description))) errors.description = ["Full description is required."];
  if (n(data.price, n(current?.price)) <= 0) errors.price = ["Enter a valid price."];
  if (Math.round(n(data.moq, n(current?.moq, 1))) < 1) errors.moq = ["Minimum order must be at least 1."];
  if (!s(data.leadTime, s(current?.lead_time))) errors.leadTime = ["Lead time is required."];
  if (Object.keys(errors).length) throw validationError(errors);
}

async function assertCategory(
  categoryId: string,
  options: { currentId?: string; allowInactiveUnchanged?: boolean } = {},
) {
  if (!categoryId) return;
  const categories = await fetchCategories(false);
  const category = categories.map.get(categoryId);
  if (!category) throw validationError({ categoryId: ["Select a valid category."] });
  if (category.isActive === false
    && !(options.allowInactiveUnchanged && options.currentId === categoryId)) {
    throw validationError({ categoryId: ["Select an active category."] });
  }
}

async function attachProductMedia(productId: string, data: Payload, files: File[]) {
  const client = requireSupabase();
  const existingRows = await fetchRowsIn("product_images", "*", "product_id", [productId]);
  const existingUrls = new Set(existingRows.map((row) => s(row.url)).filter(Boolean));
  const urls = collectImageUrls(data);
  const puts: Row[] = [];
  let position = existingRows.reduce((max, row) => Math.max(max, n(row.position)), 0);
  for (const url of urls) {
    if (existingUrls.has(url)) continue;
    position += 1;
    puts.push({ product_id: productId, url, alt: s(data.name), position });
  }
  for (const file of files) {
    position += 1;
    const uploaded = await uploadProductImage(file, productId);
    puts.push({ product_id: productId, storage_path: uploaded.storagePath, alt: s(data.name), position });
  }
  if (puts.length) {
    const { error } = await client.from("product_images").insert(puts);
    if (error) throw toApiError(error, "Could not save product images.");
  }
}

async function mappedProduct(productId: string): Promise<Product> {
  const { raw, ctx } = await fetchProductContext();
  const row = raw.find((item) => s(item.id) === productId);
  if (!row) throw new ApiError("Product not found.", 404);
  return mapProduct(row, ctx);
}

async function mappedSupplierProduct(productId: string, profile: Row): Promise<Product> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("products")
    .select("*")
    .eq("id", productId)
    .eq("supplier_id", profile.id)
    .maybeSingle();
  if (error) throw toApiError(error);
  if (!data) throw new ApiError("Product not found.", 404);
  const ctx = await buildProductContext([data as Row], { profile });
  return mapProduct(data as Row, ctx);
}

async function createProductRecord(profile: Row, data: Payload, files: File[], options: { status: "DRAFT" | "PENDING" | "APPROVED"; supplierId?: string }) {
  const client = requireSupabase();
  const status = options.status;
  if (status !== "DRAFT") validateRequired(data);
  const categoryId = s(data.categoryId);
  await assertCategory(categoryId);
  const supplierId = options.supplierId ?? s(profile.id);
  const actorId = s(profile.id);
  const now = new Date().toISOString();
  const fields = productFields(data);
  const row = {
    ...fields,
    supplier_id: supplierId,
    created_by: actorId,
    currency: "CAD",
    status,
    is_published: status === "APPROVED",
    specifications: parseSpecs(data),
    submitted_at: status === "PENDING" ? now : null,
    reviewed_at: status === "APPROVED" ? now : null,
    published_at: status === "APPROVED" ? now : null,
  };
  const { data: inserted, error } = await client.from("products").insert(row).select("*").single();
  if (error) throw toApiError(error);
  const productId = s((inserted as Row).id);
  await attachProductMedia(productId, data, files);
  const productRow = inserted as Row;
  const ctx = await buildProductContext([productRow], { profile });
  return mapProduct(productRow, ctx);
}

export async function getPublicProducts(params: URLSearchParams) {
  const { raw, ctx } = await fetchProductContext();
  const visibleRows = raw.filter((row) => {
    if (s(row.status).toUpperCase() !== "APPROVED" || !b(row.is_published)) return false;
    if (ctx.categories.get(s(row.category_id))?.isActive === false) return false;
    const supplierId = s(row.supplier_id);
    if (!supplierId) return true;
    const profile = ctx.profiles.get(supplierId);
    return profile ? b(profile.active, true) : false;
  });
  const all = visibleRows.map((row) => mapProduct(row, ctx));
  const q = s(params.get("q")).toLowerCase();
  const category = s(params.get("category"));
  const manufacturer = s(params.get("manufacturer")).toLowerCase();
  const brand = s(params.get("brand")).toLowerCase();
  const availability = s(params.get("availability")).toUpperCase();
  const sort = s(params.get("sort"), "featured");
  const page = Math.max(1, Math.round(n(params.get("page"), 1)));
  const limit = Math.min(100, Math.max(1, Math.round(n(params.get("limit"), 24))));

  let list = all;
  if (category) list = list.filter((product) => product.category.slug === category || product.categoryId === category);
  if (manufacturer) list = list.filter((product) => (product.manufacturer ?? "").toLowerCase() === manufacturer);
  if (brand) list = list.filter((product) => (product.equipmentBrand ?? "").toLowerCase() === brand);
  if (availability) list = list.filter((product) => (product.availability ?? "").toUpperCase() === availability);
  if (q) {
    list = list.filter((product) => [product.name, product.summary, product.description, product.partNumber, product.manufacturer, product.equipmentBrand, product.equipmentModel, product.partType, product.category?.name]
      .filter(Boolean).join(" ").toLowerCase().includes(q));
  }
  if (sort === "newest") list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  else if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === "price-low") list.sort((a, b) => a.price - b.price);
  else if (sort === "price-high") list.sort((a, b) => b.price - a.price);
  else list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.views - a.views || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const products = list.slice((safePage - 1) * limit, safePage * limit);
  const { rows: categoryRows, map: categoryMap } = await fetchCategories();
  const categories = categoryRows.map((row) => mapCategory(row, (categoryMap.get(s(row.id))?._count?.products) ?? 0));
  const manufacturers = Array.from(new Set(all.map((product) => product.manufacturer).filter(Boolean) as string[])).sort();
  const brands = Array.from(new Set(all.map((product) => product.equipmentBrand).filter(Boolean) as string[])).sort();
  return { products, total, page: safePage, totalPages, categories, manufacturers, brands };
}

export async function getHomeProducts() {
  const { raw, ctx } = await fetchProductContext();
  const visibleRows = raw.filter((row) => s(row.status).toUpperCase() === "APPROVED" && b(row.is_published)
    && ctx.categories.get(s(row.category_id))?.isActive !== false
    && (!s(row.supplier_id) || b(ctx.profiles.get(s(row.supplier_id))?.active, true)));
  const products = visibleRows.map((row) => mapProduct(row, ctx)).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 8);
  const { rows, map } = await fetchCategories();
  const categories = rows.map((row) => mapCategory(row, (map.get(s(row.id))?._count?.products) ?? 0));
  const supplierCount = Array.from(ctx.profiles.values()).filter((profile) => s(profile.role).toUpperCase() === "SUPPLIER" && b(profile.active, true)).length;
  return {
    products,
    categories,
    approvedCount: visibleRows.length,
    supplierCount,
    pendingCount: raw.filter((row) => s(row.status).toUpperCase() === "PENDING").length,
  };
}

export async function getAllPublicProducts() {
  const { raw, ctx } = await fetchProductContext();
  const products = raw
    .filter((row) => s(row.status).toUpperCase() === "APPROVED" && b(row.is_published)
      && ctx.categories.get(s(row.category_id))?.isActive !== false
      && (!s(row.supplier_id) || b(ctx.profiles.get(s(row.supplier_id))?.active, true)))
    .map((row) => mapProduct(row, ctx))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const { rows, map } = await fetchCategories();
  return { products, categories: rows.map((row) => mapCategory(row, (map.get(s(row.id))?._count?.products) ?? 0)) };
}

export async function getCategoryProducts(slug: string) {
  const { products, categories } = await getAllPublicProducts();
  return { products: products.filter((product) => product.category.slug === slug), categories };
}

export async function getProductDetail(token: string) {
  const { raw, ctx } = await fetchProductContext();
  const row = raw.find((item) => s(item.slug) === token || s(item.id) === token);
  if (!row) throw new ApiError("Product not found.", 404);
  const profile = await requireProfile().catch(() => null);
  const role = s(profile?.role).toUpperCase();
  const isOwner = Boolean(profile && s(row.supplier_id) === s(profile.id));
  const isAdmin = role === "ADMIN";
  const isPublic = s(row.status).toUpperCase() === "APPROVED" && b(row.is_published)
    && ctx.categories.get(s(row.category_id))?.isActive !== false
    && (!s(row.supplier_id) || b(ctx.profiles.get(s(row.supplier_id))?.active, true));
  if (!isPublic && !isOwner && !isAdmin) throw new ApiError("Product not found.", 404);
  const product = mapProduct(row, ctx);
  if (isPublic) {
    // Best-effort view increment; public RLS may not allow direct updates.
    void requireSupabase().from("products").update({ views: n(row.views) + 1 }).eq("id", row.id).then(
      () => undefined,
      () => undefined,
    );
  }
  const related = raw
    .filter((item) => s(item.id) !== s(row.id) && s(item.category_id) === s(row.category_id) && s(item.status).toUpperCase() === "APPROVED" && b(item.is_published))
    .slice(0, 8)
    .map((item) => mapProduct(item, ctx));
  const { data: orderItems } = await requireSupabase().from("order_items").select("id").eq("product_id", s(row.id));
  return {
    product: { ...product, reviews: [], _count: { reviews: 0, orderItems: (orderItems ?? []).length } },
    related,
    relatedInCategory: related,
  };
}

const SUPPLIER_PAGE_DEFAULT = 25;
const SUPPLIER_PAGE_MAX = 100;

export async function getSupplierProducts(params: URLSearchParams) {
  const profile = await requireRole("SUPPLIER");
  const supplierId = s(profile.id);
  const client = requireSupabase();
  const status = s(params.get("status")).toUpperCase();
  const q = s(params.get("q"));
  const page = Math.max(1, Math.round(n(params.get("page"), 1)));
  const limit = Math.min(SUPPLIER_PAGE_MAX, Math.max(1, Math.round(n(params.get("limit"), SUPPLIER_PAGE_DEFAULT))));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  const statsRes = await client.from("products").select("status").eq("supplier_id", supplierId);
  if (statsRes.error) throw toApiError(statsRes.error);
  const stats = (statsRes.data ?? []) as Row[];
  const counts = { ALL: stats.length, APPROVED: 0, PENDING: 0, REJECTED: 0, DRAFT: 0 };
  for (const row of stats) {
    const key = s(row.status).toUpperCase() as keyof typeof counts;
    if (key in counts && key !== "ALL") counts[key] += 1;
  }

  let query = client
    .from("products")
    .select("*", { count: "exact" })
    .eq("supplier_id", supplierId);
  if (status && status !== "ALL") query = query.eq("status", status);
  if (q) {
    const pattern = JSON.stringify(`%${q}%`);
    const terms = [
      `name.ilike.${pattern}`,
      `summary.ilike.${pattern}`,
      `part_number.ilike.${pattern}`,
      `manufacturer.ilike.${pattern}`,
      `part_type.ilike.${pattern}`,
      `equipment_brand.ilike.${pattern}`,
      `equipment_model.ilike.${pattern}`,
    ];
    const { rows: categoryRows } = await fetchCategories(false);
    const categoryIds = categoryRows
      .filter((row) => `${s(row.name)} ${s(row.slug)}`.toLowerCase().includes(q.toLowerCase()))
      .map((row) => s(row.id))
      .filter(Boolean);
    if (categoryIds.length) terms.push(`category_id.in.(${categoryIds.join(",")})`);
    query = query.or(terms.join(","));
  }
  const listRes = await query.order("updated_at", { ascending: false }).range(from, to);
  if (listRes.error) throw toApiError(listRes.error);
  const rows = (listRes.data ?? []) as Row[];
  const ctx = await buildProductContext(rows, { profile });
  const products = rows.map((row) => mapProduct(row, ctx));
  const total = listRes.count ?? from + rows.length;
  return {
    products,
    counts,
    page,
    limit,
    total,
    hasMore: from + rows.length < total,
  };
}

export async function getSupplierProduct(productId: string) {
  const profile = await requireRole("SUPPLIER");
  const client = requireSupabase();
  const { data, error } = await client
    .from("products")
    .select("*")
    .eq("id", productId)
    .eq("supplier_id", profile.id)
    .maybeSingle();
  if (error) throw toApiError(error);
  if (!data) throw new ApiError("Product not found.", 404);
  const { rows } = await fetchCategories(false);
  const ctx = await buildProductContext([data as Row], { profile });
  return { product: mapProduct(data as Row, ctx), categories: rows.map((category) => mapCategory(category)) };
}

export async function createSupplierProduct(value: unknown) {
  const profile = await requireRole("SUPPLIER");
  const { data, files } = input(value);
  const action = s(data.action).toLowerCase();
  const product = await createProductRecord(profile, data, files, { status: action === "draft" ? "DRAFT" : "PENDING" });
  return { status: "ok", product };
}

export async function updateSupplierProduct(productId: string, value: unknown) {
  const profile = await requireRole("SUPPLIER");
  const { data, files } = input(value);
  const client = requireSupabase();
  const { data: current, error: fetchError } = await client.from("products").select("*").eq("id", productId).eq("supplier_id", profile.id).maybeSingle();
  if (fetchError) throw toApiError(fetchError);
  if (!current) throw new ApiError("Product not found.", 404);

  const action = s(data.action).toLowerCase();
  const currentStatus = s((current as Row).status).toUpperCase();
  const contentChanged = ["name", "summary", "description", "categoryId", "price", "moq", "leadTime", "origin", "partNumber", "manufacturer", "equipmentBrand", "equipmentModel", "partType", "availability", "specLabel", "specValue", "specifications", "existingImages", "imageUrls", "images"].some((key) => data[key] !== undefined);
  let nextStatus: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED" = currentStatus as "DRAFT" | "PENDING" | "APPROVED" | "REJECTED";
  if (action === "draft") nextStatus = "DRAFT";
  else if (action === "submit") nextStatus = "PENDING";
  else if (currentStatus === "APPROVED" && contentChanged) nextStatus = "PENDING";
  if (nextStatus === "APPROVED" && currentStatus !== "APPROVED") nextStatus = "DRAFT";

  const fields = productFields(data, current as Row);
  if (!s(fields.name as string)) throw validationError({ name: ["Product name is required."] });
  await assertCategory(s(fields.category_id), {
    currentId: s((current as Row).category_id),
    allowInactiveUnchanged: true,
  });
  if (nextStatus === "PENDING") validateRequired(data, current as Row);

  const hasSpecs = data.specLabel !== undefined || data.specValue !== undefined || data.specifications !== undefined;
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = {
    ...fields,
    status: nextStatus,
    updated_at: now,
    ...(nextStatus === "PENDING" ? { is_published: false, submitted_at: now, reviewed_at: null, rejection_reason: null, published_at: null } : {}),
    ...(nextStatus === "DRAFT" ? { is_published: false, published_at: null } : {}),
    ...(hasSpecs ? { specifications: parseSpecs(data) } : {}),
  };
  const { error } = await client.from("products").update(patch).eq("id", productId).eq("supplier_id", profile.id);
  if (error) throw toApiError(error);
  if (files.length || data.existingImages !== undefined || data.imageUrls !== undefined || data.images !== undefined) {
    await attachProductMedia(productId, data, files);
  }
  return { status: "ok", product: await mappedSupplierProduct(productId, profile) };
}

export async function submitSupplierProduct(productId: string) {
  const client = requireSupabase();
  const profile = await requireRole("SUPPLIER");
  const { error } = await client.rpc("supplier_submit_product", { p_product_id: productId });
  if (error) throw toApiError(error);
  return { status: "ok", product: await mappedSupplierProduct(productId, profile) };
}

export async function deleteSupplierProduct(productId: string) {
  const profile = await requireRole("SUPPLIER");
  const client = requireSupabase();
  const { error } = await client.from("products").delete().eq("id", productId).eq("supplier_id", profile.id);
  if (error) throw toApiError(error);
  return { status: "ok" };
}

export async function getAdminProducts(params: URLSearchParams) {
  await requireRole("ADMIN");
  const { raw, ctx } = await fetchProductContext();
  const all = raw.map((row) => mapProduct(row, ctx)).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  const counts: Record<string, number> = { ALL: all.length, APPROVED: 0, PENDING: 0, REJECTED: 0, DRAFT: 0 };
  for (const product of all) counts[product.status] = (counts[product.status] ?? 0) + 1;
  const status = s(params.get("status"), "ALL").toUpperCase();
  const q = s(params.get("q")).toLowerCase();
  let list = all;
  if (status !== "ALL") list = list.filter((product) => product.status === status);
  if (q) list = list.filter((product) => [product.name, product.partNumber, product.summary, product.supplier?.supplierProfile?.companyName, product.supplier?.company, product.category?.name].filter(Boolean).join(" ").toLowerCase().includes(q));
  return { products: list, counts };
}

export async function createAdminProduct(value: unknown) {
  const profile = await requireRole("ADMIN");
  const { data, files } = input(value);
  const supplierId = s(data.supplierId);
  if (!supplierId) throw validationError({ supplierId: ["Select a valid supplier."] });
  const supplier = await requireSupabase().from("profiles").select("*").eq("id", supplierId).eq("role", "SUPPLIER").maybeSingle();
  if (supplier.error) throw toApiError(supplier.error);
  if (!supplier.data) throw validationError({ supplierId: ["Select a valid supplier."] });
  if (!b((supplier.data as Row).active, true)) throw validationError({ supplierId: ["Select an active supplier."] });
  const action = s(data.action).toLowerCase();
  const product = await createProductRecord(profile, data, files, { status: action === "draft" ? "DRAFT" : "APPROVED", supplierId });
  return { status: "ok", product };
}

export async function updateAdminProduct(productId: string, data: Payload) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { data: current, error: fetchError } = await client.from("products").select("*").eq("id", productId).maybeSingle();
  if (fetchError) throw toApiError(fetchError);
  if (!current) throw new ApiError("Product not found.", 404);
  const fields = productFields(data, current as Row);
  if (!s(fields.name as string)) throw validationError({ name: ["Product name is required."] });
  const requestedStatus = s(data.status, s((current as Row).status)).toUpperCase();
  if (!["DRAFT", "PENDING", "APPROVED", "REJECTED"].includes(requestedStatus)) throw validationError({ status: ["Select a valid status."] });
  await assertCategory(s(fields.category_id), {
    currentId: s((current as Row).category_id),
    allowInactiveUnchanged: requestedStatus !== "APPROVED",
  });
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = {
    ...fields,
    status: requestedStatus,
    updated_at: now,
    featured: data.featured !== undefined ? b(data.featured) : b((current as Row).featured),
    ...(requestedStatus === "APPROVED" ? { is_published: b((current as Row).is_published, true), reviewed_at: (current as Row).reviewed_at ?? now, published_at: (current as Row).published_at ?? now, rejection_reason: null } : { is_published: false, published_at: null }),
  };
  const { error } = await client.from("products").update(patch).eq("id", productId);
  if (error) throw toApiError(error);
  return { status: "ok", product: await mappedProduct(productId) };
}

export async function toggleFeaturedProduct(productId: string) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { data: current, error: fetchError } = await client.from("products").select("featured").eq("id", productId).maybeSingle();
  if (fetchError) throw toApiError(fetchError);
  if (!current) throw new ApiError("Product not found.", 404);
  const { error } = await client.from("products").update({ featured: !b((current as Row).featured), updated_at: new Date().toISOString() }).eq("id", productId);
  if (error) throw toApiError(error);
  return { status: "ok", product: await mappedProduct(productId) };
}

export async function setProductPublication(productId: string, published: boolean) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { error } = await client.rpc("admin_set_product_publication", { p_product_id: productId, p_published: published });
  if (error) throw toApiError(error);
  return { status: "ok", product: await mappedProduct(productId) };
}

export async function deleteAdminProduct(productId: string) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { error } = await client.from("products").delete().eq("id", productId);
  if (error) throw toApiError(error);
  return { status: "ok", message: "Product deleted." };
}

export async function getAdminReviews() {
  await requireRole("ADMIN");
  const { raw, ctx } = await fetchProductContext();
  const products = raw.filter((row) => s(row.status).toUpperCase() === "PENDING").map((row) => mapProduct(row, ctx)).sort((a, b) => new Date(b.submittedAt ?? b.updatedAt).getTime() - new Date(a.submittedAt ?? a.updatedAt).getTime());
  return { products };
}

export async function getAdminReviewProduct(productId: string) {
  await requireRole("ADMIN");
  const { raw, ctx } = await fetchProductContext();
  const row = raw.find((item) => s(item.id) === productId);
  if (!row) throw new ApiError("Submission not found.", 404);
  const product = mapProduct(row, ctx);
  const supplierProducts = raw.filter((item) => s(item.supplier_id) === s(row.supplier_id)).map((item) => ({ id: s(item.id) }));
  return { product: { ...product, supplier: { ...product.supplier, products: supplierProducts } } };
}

export async function decideProduct(productId: string, data: Payload) {
  const admin = await requireRole("ADMIN");
  const client = requireSupabase();
  const decisionRaw = s(data.decision, s(data.action, s(data.status))).toUpperCase();
  const decision = decisionRaw === "APPROVE" || decisionRaw === "APPROVED" ? "APPROVED" : decisionRaw === "REJECT" || decisionRaw === "REJECTED" ? "REJECTED" : "";
  if (!decision) throw validationError({ decision: ["Choose approve or reject."] });
  const reason = s(data.rejectionReason ?? data.reason);
  if (decision === "REJECTED" && reason.length < 10) throw validationError({ rejectionReason: ["Explain what needs to change (minimum 10 characters)."] });
  if (data.categoryId) {
    await assertCategory(s(data.categoryId));
    await client.from("products").update({ category_id: s(data.categoryId) }).eq("id", productId);
  }
  const { data: updated, error } = await client.rpc("admin_review_product", {
    p_product_id: productId,
    p_decision: decision,
    p_reason: decision === "REJECTED" ? reason : null,
  });
  if (error) throw toApiError(error);
  let product = await mappedProduct(productId);
  if (decision === "APPROVED" && (updated as Row | null)?.is_published) product = await mappedProduct(productId);
  return { status: "ok", decision: decision.toLowerCase(), product, adminId: admin.id };
}
