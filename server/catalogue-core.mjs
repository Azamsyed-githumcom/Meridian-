import { createHash } from "node:crypto";

export const SNAPSHOT_SCHEMA_VERSION = 1;
export const DEFAULT_BUCKET = "product-images";

const CATEGORY_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const REVISION_RE = /^[a-f0-9]{32}$/;
const SHA256_RE = /^[a-f0-9]{64}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const AVAILABILITY_LABELS = {
  IN_STOCK: "In Stock",
  LOW_STOCK: "Low Stock",
  LIMITED: "Limited Stock",
  ON_REQUEST: "On Request",
  OUT_OF_STOCK: "Out of Stock",
};

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const asString = (value) => (typeof value === "string" ? value : value == null ? "" : String(value));
const isStringArray = (value) => Array.isArray(value) && value.every((item) => typeof item === "string");

export function normalizePartNumberKey(partNumber) {
  return asString(partNumber).toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^0+/, "");
}

function mergeUniqueStrings(primary, secondary) {
  const seen = new Set();
  const merged = [];
  for (const value of [...primary, ...secondary]) {
    const key = asString(value).trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(value);
  }
  return merged;
}

export function mergeStaticCatalogueSources(staticCatalogue, clientInventory) {
  const baseByKey = new Map();
  const merged = staticCatalogue.map((part, index) => {
    const key = normalizePartNumberKey(part.partNumber);
    if (key) baseByKey.set(`${part.categorySlug}::${key}`, index);
    return part;
  });
  const additions = [];

  for (const item of clientInventory) {
    const key = normalizePartNumberKey(item.partNumber);
    const existingIndex = key ? baseByKey.get(`${item.categorySlug}::${key}`) : undefined;
    if (existingIndex === undefined) {
      additions.push(item);
      continue;
    }

    const existing = merged[existingIndex];
    const alternateDescriptions = mergeUniqueStrings(existing.alternateDescriptions ?? [], [
      ...(item.description && item.description !== existing.name ? [item.description] : []),
      ...(item.alternateDescriptions ?? []),
    ]);
    merged[existingIndex] = {
      ...existing,
      name: item.name.length > existing.name.length ? item.name : existing.name,
      alternateDescriptions,
      models: mergeUniqueStrings(existing.models ?? [], item.models ?? []),
      subcategory: item.subcategory ?? existing.subcategory,
      condition: item.condition ?? existing.condition,
      fitment: item.fitment ?? existing.fitment,
      crossReferences: mergeUniqueStrings(existing.crossReferences ?? [], item.crossReferences ?? []),
      mechanicNotes: item.mechanicNotes ?? existing.mechanicNotes,
      specifications:
        Array.isArray(existing.specifications) && existing.specifications.length > 0
          ? existing.specifications
          : item.specifications ?? [],
      sourceRows: [...(existing.sourceRows ?? []), ...(item.sourceRows ?? [])],
    };
  }

  return [...merged, ...additions];
}

export function encodeMediaStoragePath(storagePath) {
  const value = asString(storagePath).trim();
  if (!value || value.includes("\\") || value.includes("\0") || value.startsWith("/")) return null;
  const segments = value.split("/");
  if (!segments.length || segments.some((segment) => !segment || segment === "." || segment === "..")) return null;
  return segments.map((segment) => encodeURIComponent(segment)).join("/");
}

export function mediaProxyUrl(storagePath) {
  const encoded = encodeMediaStoragePath(storagePath);
  return encoded ? `/media/product-images/${encoded}` : null;
}

export function decodeMediaStoragePath(rawPath) {
  const value = asString(rawPath);
  if (!value || value.includes("\\") || value.includes("\0") || /%(?:2f|5c)/i.test(value)) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }
  if (!decoded || decoded.includes("\\") || decoded.includes("\0") || decoded.startsWith("/")) return null;
  const segments = decoded.split("/");
  if (!segments.length || segments.some((segment) => !segment || segment === "." || segment === "..")) return null;
  return decoded;
}

function isSafeImage(value) {
  if (value === null || value === undefined) return true;
  if (typeof value !== "string" || !value.trim()) return false;
  if (/[\u0000-\u001f\u007f]/.test(value)) return false;
  if (value.startsWith("/images/") || value.startsWith("/media/product-images/")) return true;
  return /^https?:\/\/[^\s]+$/i.test(value);
}

function nullableString(value) {
  if (value === null || value === undefined) return null;
  const text = asString(value).trim();
  return text ? text : null;
}

function toFiniteNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function normalizeSpecifications(value) {
  let source = value;
  if (typeof source === "string") {
    try {
      source = JSON.parse(source);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(source)) return [];
  return source
    .filter((item) => isObject(item) && typeof item.label === "string" && typeof item.value === "string")
    .map((item) => ({ label: item.label, value: item.value }));
}

function normalizeSubcategories(value) {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return [];
    }
  }
  return isStringArray(value) ? value : [];
}

function normalizeActiveCategories(categories) {
  return categories
    .filter((row) => row && row.is_active === true)
    .map((row) => ({
      id: asString(row.id),
      slug: asString(row.slug).trim(),
      name: asString(row.name).trim(),
      description: asString(row.description),
      image: nullableString(row.image) ?? nullableString(row.image_url),
      position: Number.isFinite(Number(row.position)) ? Math.max(0, Math.round(Number(row.position))) : 0,
      subcategories: normalizeSubcategories(row.subcategories),
      isActive: true,
    }))
    .sort((a, b) => a.position - b.position || a.slug.localeCompare(b.slug));
}

function buildImageMap(productImages) {
  const byProduct = new Map();
  const sorted = [...productImages]
    .filter((row) => row && row.product_id)
    .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0) || asString(a.id).localeCompare(asString(b.id)));
  for (const row of sorted) {
    const productId = asString(row.product_id);
    const proxy = mediaProxyUrl(row.storage_path);
    const fallback = nullableString(row.url);
    const image = proxy ?? (isSafeImage(fallback) ? fallback : null);
    if (!image) continue;
    const list = byProduct.get(productId) ?? [];
    list.push(image);
    byProduct.set(productId, list);
  }
  return byProduct;
}

function normalizeDynamicPart(row, categorySlug, images) {
  const id = asString(row.id);
  const partNumber = nullableString(row.part_number) ?? "";
  const description = asString(row.description) || asString(row.summary) || asString(row.name);
  const summary = nullableString(row.summary);
  const availabilityKey = asString(row.availability).trim().toUpperCase();
  const price = toFiniteNumber(row.price);
  return {
    id: `dynamic-${id}`,
    slug: asString(row.slug),
    partNumber,
    name: asString(row.name),
    description,
    alternateDescriptions: summary && summary !== description && summary !== asString(row.name) ? [summary] : [],
    type: nullableString(row.part_type),
    manufacturer: asString(row.manufacturer) || asString(row.equipment_brand),
    models: nullableString(row.equipment_model) ? [asString(row.equipment_model)] : [],
    categorySlug,
    subcategory: nullableString(row.subcategory),
    image: images[0] ?? null,
    availability: AVAILABILITY_LABELS[availabilityKey] ?? nullableString(row.availability),
    condition: null,
    fitment: null,
    crossReferences: [],
    mechanicNotes: null,
    specifications: normalizeSpecifications(row.specifications),
    sourceRows: [],
    price: price === null ? null : Math.max(0, price),
    currency: (nullableString(row.currency) ?? "CAD").toUpperCase(),
    moq: Math.max(1, Math.round(Number(row.moq) || 1)),
    leadTime: nullableString(row.lead_time),
    origin: nullableString(row.origin),
    featured: Boolean(row.featured),
    productId: id,
    databaseId: id,
  };
}

export function sha256Hex(value) {
  return createHash("sha256").update(value).digest("hex");
}

export function revisionForHash(hash) {
  return hash.slice(0, 32);
}

export function snapshotFileForRevision(revision) {
  return `versions/${revision}.json`;
}

export function buildCatalogueSnapshot({
  staticCatalogue,
  clientInventory,
  categories,
  products,
  profiles,
  productImages,
}) {
  const activeCategories = normalizeActiveCategories(categories);
  const activeSlugs = new Set(activeCategories.map((category) => category.slug));
  const categoryById = new Map(activeCategories.map((category) => [category.id, category]));

  const mergedStaticAll = mergeStaticCatalogueSources(staticCatalogue, clientInventory);
  const mergedStatic = mergedStaticAll.filter((part) => activeSlugs.has(part.categorySlug));
  const parts = [...mergedStatic];

  const seenKeys = new Map();
  const seenIds = new Set(parts.map((part) => part.id));
  const seenSlugs = new Set(parts.map((part) => part.slug));
  for (const part of parts) {
    const key = normalizePartNumberKey(part.partNumber);
    if (key) seenKeys.set(`${part.categorySlug}::${key}`, part);
  }

  const activeProfiles = new Map(profiles.map((profile) => [asString(profile.id), profile.active === true]));
  const images = buildImageMap(productImages ?? []);
  const eligibleProducts = [...products]
    .filter((row) => asString(row.status).toUpperCase() === "APPROVED" && row.is_published === true)
    .filter((row) => {
      const supplierId = nullableString(row.supplier_id);
      return !supplierId || activeProfiles.get(supplierId) === true;
    })
    .sort((a, b) => asString(a.created_at).localeCompare(asString(b.created_at)) || asString(a.id).localeCompare(asString(b.id)));

  let dynamicParts = 0;
  let skippedDuplicates = 0;
  for (const row of eligibleProducts) {
    const productId = asString(row.id);
    const category = categoryById.get(asString(row.category_id));
    if (!category) continue;
    const part = normalizeDynamicPart(row, category.slug, images.get(productId) ?? []);
    const key = normalizePartNumberKey(part.partNumber);
    if (seenIds.has(part.id) || seenSlugs.has(part.slug) || (key && seenKeys.has(`${part.categorySlug}::${key}`))) {
      skippedDuplicates += 1;
      continue;
    }
    seenIds.add(part.id);
    seenSlugs.add(part.slug);
    if (key) seenKeys.set(`${part.categorySlug}::${key}`, part);
    parts.push(part);
    dynamicParts += 1;
  }

  const countsBySlug = new Map();
  for (const part of parts) {
    countsBySlug.set(part.categorySlug, (countsBySlug.get(part.categorySlug) ?? 0) + 1);
  }

  const snapshot = {
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    categories: activeCategories.map((category) => ({
      slug: category.slug,
      name: category.name,
      description: category.description,
      image: category.image,
      position: category.position,
      subcategories: category.subcategories,
      isActive: true,
      productCount: countsBySlug.get(category.slug) ?? 0,
    })),
    parts,
  };

  validateSnapshot(snapshot);

  return {
    snapshot,
    stats: {
      categories: snapshot.categories.length,
      staticParts: mergedStatic.length,
      dynamicParts,
      skippedDuplicates,
      parts: parts.length,
    },
  };
}

function validateCategory(value, index) {
  if (!isObject(value)) throw new Error(`Category ${index} must be an object.`);
  if (typeof value.slug !== "string" || !CATEGORY_SLUG_RE.test(value.slug) || value.slug.length > 120) {
    throw new Error(`Category ${index} has an invalid slug.`);
  }
  if (typeof value.name !== "string" || !value.name.trim()) throw new Error(`Category ${value.slug} has no name.`);
  if (typeof value.description !== "string") throw new Error(`Category ${value.slug} has an invalid description.`);
  if (!isSafeImage(value.image)) throw new Error(`Category ${value.slug} has an invalid image.`);
  if (!Number.isInteger(value.position) || value.position < 0) throw new Error(`Category ${value.slug} has an invalid position.`);
  if (!isStringArray(value.subcategories)) throw new Error(`Category ${value.slug} has invalid subcategories.`);
  if (value.isActive !== true) throw new Error(`Category ${value.slug} must be active in a snapshot.`);
  if (!Number.isInteger(value.productCount) || value.productCount < 0) {
    throw new Error(`Category ${value.slug} has an invalid product count.`);
  }
}

function validatePart(value, index, categorySlugs) {
  if (!isObject(value)) throw new Error(`Part ${index} must be an object.`);
  const where = typeof value.id === "string" ? value.id : `#${index}`;
  const requiredStrings = ["id", "slug", "partNumber", "name", "description", "manufacturer", "categorySlug"];
  for (const key of requiredStrings) {
    if (typeof value[key] !== "string") throw new Error(`Part ${where} has an invalid ${key}.`);
  }
  if (!value.id || !value.slug || !value.name.trim()) throw new Error(`Part ${where} is missing required identity fields.`);
  if (!CATEGORY_SLUG_RE.test(value.categorySlug) || !categorySlugs.has(value.categorySlug)) {
    throw new Error(`Part ${where} references an unknown category.`);
  }
  if (!isStringArray(value.alternateDescriptions) || !isStringArray(value.models)) {
    throw new Error(`Part ${where} has invalid list fields.`);
  }
  if (!value.sourceRows.every((row) => Number.isInteger(row))) throw new Error(`Part ${where} has invalid sourceRows.`);
  if (!(typeof value.type === "string" || isStringArray(value.type) || value.type === null)) {
    throw new Error(`Part ${where} has an invalid type.`);
  }
  if (!(typeof value.subcategory === "string" || value.subcategory === null)) {
    throw new Error(`Part ${where} has an invalid subcategory.`);
  }
  if (!isSafeImage(value.image)) throw new Error(`Part ${where} has an invalid image.`);
  if (!(typeof value.availability === "string" || value.availability === null)) {
    throw new Error(`Part ${where} has an invalid availability.`);
  }
  if (!Array.isArray(value.specifications) || !value.specifications.every((item) =>
    isObject(item) && typeof item.label === "string" && typeof item.value === "string")) {
    throw new Error(`Part ${where} has invalid specifications.`);
  }
  if (value.condition !== undefined && !(typeof value.condition === "string" || value.condition === null)) {
    throw new Error(`Part ${where} has an invalid condition.`);
  }
  if (value.fitment !== undefined && !(typeof value.fitment === "string" || value.fitment === null)) {
    throw new Error(`Part ${where} has an invalid fitment.`);
  }
  if (value.crossReferences !== undefined && !isStringArray(value.crossReferences)) {
    throw new Error(`Part ${where} has invalid crossReferences.`);
  }
  if (value.mechanicNotes !== undefined && !(typeof value.mechanicNotes === "string" || value.mechanicNotes === null)) {
    throw new Error(`Part ${where} has invalid mechanicNotes.`);
  }
  if (value.price !== undefined && value.price !== null && (!Number.isFinite(value.price) || value.price < 0)) {
    throw new Error(`Part ${where} has an invalid price.`);
  }
  if (value.currency !== undefined && (typeof value.currency !== "string" || !/^[A-Z]{3}$/.test(value.currency))) {
    throw new Error(`Part ${where} has an invalid currency.`);
  }
  if (value.moq !== undefined && (!Number.isInteger(value.moq) || value.moq < 1)) {
    throw new Error(`Part ${where} has an invalid MOQ.`);
  }
  if (value.leadTime !== undefined && !(typeof value.leadTime === "string" || value.leadTime === null)) {
    throw new Error(`Part ${where} has an invalid lead time.`);
  }
  if (value.origin !== undefined && !(typeof value.origin === "string" || value.origin === null)) {
    throw new Error(`Part ${where} has an invalid origin.`);
  }
  if (value.featured !== undefined && typeof value.featured !== "boolean") {
    throw new Error(`Part ${where} has an invalid featured flag.`);
  }
  for (const key of ["productId", "databaseId"]) {
    if (value[key] !== undefined && (typeof value[key] !== "string" || !UUID_RE.test(value[key]))) {
      throw new Error(`Part ${where} has an invalid ${key}.`);
    }
  }
}

export function validateSnapshot(snapshot) {
  if (!isObject(snapshot)) throw new Error("Snapshot must be an object.");
  if (snapshot.schemaVersion !== SNAPSHOT_SCHEMA_VERSION) throw new Error("Unsupported snapshot schema version.");
  if (!Array.isArray(snapshot.categories) || !snapshot.categories.length || snapshot.categories.length > 500) {
    throw new Error("Snapshot categories must be a non-empty array.");
  }
  if (!Array.isArray(snapshot.parts) || snapshot.parts.length > 100000) {
    throw new Error("Snapshot parts must be an array.");
  }

  const categorySlugs = new Set();
  for (const [index, category] of snapshot.categories.entries()) {
    validateCategory(category, index);
    if (categorySlugs.has(category.slug)) throw new Error(`Duplicate category slug: ${category.slug}`);
    categorySlugs.add(category.slug);
  }

  const ids = new Set();
  const slugs = new Set();
  const counts = new Map();
  for (const [index, part] of snapshot.parts.entries()) {
    validatePart(part, index, categorySlugs);
    if (ids.has(part.id)) throw new Error(`Duplicate part id: ${part.id}`);
    if (slugs.has(part.slug)) throw new Error(`Duplicate part slug: ${part.slug}`);
    ids.add(part.id);
    slugs.add(part.slug);
    counts.set(part.categorySlug, (counts.get(part.categorySlug) ?? 0) + 1);
  }

  for (const category of snapshot.categories) {
    const actual = counts.get(category.slug) ?? 0;
    if (category.productCount !== actual) {
      throw new Error(`Category ${category.slug} productCount ${category.productCount} does not match ${actual}.`);
    }
  }
  return true;
}

export function validateManifest(manifest) {
  if (!isObject(manifest)) throw new Error("Manifest must be an object.");
  if (manifest.schemaVersion !== SNAPSHOT_SCHEMA_VERSION) throw new Error("Unsupported manifest schema version.");
  if (typeof manifest.revision !== "string" || !REVISION_RE.test(manifest.revision)) {
    throw new Error("Manifest has an invalid revision.");
  }
  if (typeof manifest.sha256 !== "string" || !SHA256_RE.test(manifest.sha256)) {
    throw new Error("Manifest has an invalid sha256.");
  }
  if (revisionForHash(manifest.sha256) !== manifest.revision) {
    throw new Error("Manifest revision does not match sha256.");
  }
  if (manifest.snapshotFile !== snapshotFileForRevision(manifest.revision)) {
    throw new Error("Manifest has an invalid snapshot path.");
  }
  if (typeof manifest.generatedAt !== "string" || Number.isNaN(Date.parse(manifest.generatedAt))) {
    throw new Error("Manifest has an invalid generatedAt timestamp.");
  }
  if (!isObject(manifest.counts) || !Number.isInteger(manifest.counts.parts) || !Number.isInteger(manifest.counts.categories)) {
    throw new Error("Manifest has invalid counts.");
  }
  return true;
}

export function createSnapshotPayload(snapshot, { generatedAt = new Date().toISOString(), stats } = {}) {
  validateSnapshot(snapshot);
  const raw = JSON.stringify(snapshot);
  const hash = sha256Hex(raw);
  const revision = revisionForHash(hash);
  const manifest = {
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    revision,
    generatedAt,
    snapshotFile: snapshotFileForRevision(revision),
    sha256: hash,
    counts: {
      categories: snapshot.categories.length,
      parts: snapshot.parts.length,
      ...(stats ?? {}),
    },
  };
  validateManifest(manifest);
  return { manifest, raw };
}
