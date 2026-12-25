import { requireSupabase } from "@/lib/supabase.js";
import { requireRole } from "@/services/auth.service.js";
import { clearServiceCaches, fetchCategories, fetchRows } from "@/services/context.js";
import { ApiError, toApiError, validationError } from "@/services/errors.js";
import { mapCategory, n, s, type Row } from "@/services/mappers.js";
import type { Category } from "@/utils/types.js";

type Payload = Record<string, unknown>;

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function normalizedSlug(value: unknown) {
  return slugify(s(value)).slice(0, 120).replace(/-+$/g, "");
}

function imageValue(value: unknown) {
  const image = s(value).trim();
  if (!image) return null;
  if (!/^(https?:\/\/|\/)/i.test(image)) {
    throw validationError({ imageUrl: ["Enter a valid image URL or site path."] });
  }
  return image;
}

function positionValue(value: unknown, fallback: number) {
  if (value === undefined || value === null || value === "") return fallback;
  const position = Number(value);
  if (!Number.isFinite(position)) throw validationError({ position: ["Enter a valid position."] });
  return Math.max(0, Math.round(position));
}

async function ensureUniqueSlug(slug: string, currentId?: string) {
  const rows = await fetchRows("categories", "id,slug");
  let candidate = slug;
  let suffix = 2;
  while (rows.some((row) => s(row.slug) === candidate && s(row.id) !== currentId)) {
    candidate = `${slug.slice(0, 112)}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

async function mappedCategory(id: string): Promise<Category> {
  const rows = await fetchRows("categories", "*", "position", true);
  const row = rows.find((item) => s(item.id) === id);
  if (!row) throw new ApiError("Category not found.", 404);
  const client = requireSupabase();
  const { count, error } = await client.from("products").select("id", { count: "exact", head: true }).eq("category_id", id);
  if (error) throw toApiError(error);
  return mapCategory(row, count ?? 0);
}

export async function getAdminCategories() {
  await requireRole("ADMIN");
  const { rows, map } = await fetchCategories();
  return { categories: rows.map((row) => map.get(s(row.id))).filter((category): category is Category => Boolean(category)) };
}

export async function createAdminCategory(data: Payload) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const name = s(data.name).trim();
  const description = s(data.description).trim();
  const errors: Record<string, string[]> = {};
  if (!name) errors.name = ["Category name is required."];
  if (name.length > 120) errors.name = ["Category name must be 120 characters or fewer."];
  if (!description) errors.description = ["Description is required."];
  if (Object.keys(errors).length) throw validationError(errors);

  const baseSlug = normalizedSlug(data.slug) || normalizedSlug(name);
  if (!baseSlug) throw validationError({ name: ["Enter a name that can produce a valid URL slug."] });
  const slug = await ensureUniqueSlug(baseSlug);
  const imageUrl = imageValue(data.imageUrl);
  const existing = await fetchRows("categories", "position");
  const fallbackPosition = existing.reduce((max, row) => Math.max(max, n(row.position)), 0) + 1;
  const position = positionValue(data.position, fallbackPosition);
  const now = new Date().toISOString();

  const { data: row, error } = await client
    .from("categories")
    .insert({
      name,
      slug,
      description,
      image: imageUrl,
      image_url: imageUrl,
      position,
      is_active: data.isActive !== undefined ? Boolean(data.isActive) : true,
      subcategories: Array.isArray(data.subcategories) ? data.subcategories : [],
      updated_at: now,
    })
    .select("*")
    .single();
  if (error) throw toApiError(error);
  clearServiceCaches();
  return { status: "ok", message: "Category created.", category: mapCategory(row as Row, 0) };
}

export async function updateAdminCategory(categoryId: string, data: Payload) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { data: current, error: fetchError } = await client.from("categories").select("*").eq("id", categoryId).maybeSingle();
  if (fetchError) throw toApiError(fetchError);
  if (!current) throw new ApiError("Category not found.", 404);
  const row = current as Row;

  const name = data.name !== undefined ? s(data.name).trim() : s(row.name);
  const description = data.description !== undefined ? s(data.description).trim() : s(row.description);
  const errors: Record<string, string[]> = {};
  if (!name) errors.name = ["Category name is required."];
  if (name.length > 120) errors.name = ["Category name must be 120 characters or fewer."];
  if (!description) errors.description = ["Description is required."];
  if (Object.keys(errors).length) throw validationError(errors);

  let slug = s(row.slug);
  if (data.slug !== undefined) {
    const requested = normalizedSlug(data.slug) || normalizedSlug(name);
    if (!requested) throw validationError({ slug: ["Enter a valid URL slug."] });
    const unique = await ensureUniqueSlug(requested, categoryId);
    if (unique !== requested) throw validationError({ slug: ["That URL slug is already in use."] });
    slug = unique;
  }

  const imageUrl = data.imageUrl !== undefined || data.image !== undefined ? imageValue(data.imageUrl ?? data.image) : s(row.image || row.image_url) || null;
  const patch: Record<string, unknown> = {
    name,
    slug,
    description,
    image: imageUrl,
    image_url: imageUrl,
    position: positionValue(data.position, n(row.position)),
    updated_at: new Date().toISOString(),
  };
  if (Array.isArray(data.subcategories)) patch.subcategories = data.subcategories;
  if (data.isActive !== undefined) patch.is_active = Boolean(data.isActive);

  const { data: updated, error } = await client.from("categories").update(patch).eq("id", categoryId).select("*").single();
  if (error) throw toApiError(error);
  clearServiceCaches();
  return { status: "ok", message: "Category updated.", category: await mappedCategory(s((updated as Row).id)) };
}

export async function deleteAdminCategory(categoryId: string) {
  await requireRole("ADMIN");
  const client = requireSupabase();
  const { data: current, error: fetchError } = await client.from("categories").select("id,name").eq("id", categoryId).maybeSingle();
  if (fetchError) throw toApiError(fetchError);
  if (!current) throw new ApiError("Category not found.", 404);
  const { count, error: countError } = await client.from("products").select("id", { count: "exact", head: true }).eq("category_id", categoryId);
  if (countError) throw toApiError(countError);
  if ((count ?? 0) > 0) {
    throw new ApiError(
      `Cannot delete ${s((current as Row).name)} because ${count} product${count === 1 ? " is" : "s are"} assigned to it. Move those products to another category first.`,
      422,
    );
  }
  const { error } = await client.from("categories").delete().eq("id", categoryId);
  if (error) throw toApiError(error);
  clearServiceCaches();
  return { status: "ok", message: "Category deleted." };
}
