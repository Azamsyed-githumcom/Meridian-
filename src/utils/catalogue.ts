import { CogIcon } from "../components/Icons.js";
import { productCategories, type ProductCategory } from "./siteData.js";
import type { Product } from "./types.js";

export type PublishedCatalogueCategory = {
  slug: string;
  name: string;
  description: string;
  image: string | null;
  position: number;
  subcategories: string[];
  isActive: true;
  productCount: number;
};

export type CatalogueManifest = {
  schemaVersion: number;
  revision: string;
  generatedAt: string;
  snapshotFile: string;
  sha256: string;
  counts: {
    categories: number;
    parts: number;
    staticParts?: number;
    dynamicParts?: number;
    skippedDuplicates?: number;
    [key: string]: number | undefined;
  };
};

export type CatalogueSnapshotResult = {
  source: "snapshot" | "static";
  parts: CataloguePart[];
  categories: PublishedCatalogueCategory[];
  displayCategories: ProductCategory[];
  revision?: string;
  generatedAt?: string;
};

export type CataloguePart = {
  id: string;
  slug: string;
  partNumber: string;
  name: string;
  description: string;
  alternateDescriptions: string[];
  type: string | string[] | null;
  manufacturer: string;
  models: string[];
  categorySlug: string;
  subcategory: string | null;
  image: string | null;
  availability: string | null;
  condition?: string | null;
  fitment?: string | null;
  crossReferences?: string[];
  mechanicNotes?: string | null;
  specifications: { label: string; value: string }[];
  sourceRows: number[];
  price?: number | null;
  currency?: string;
  moq?: number;
  leadTime?: string | null;
  origin?: string | null;
  featured?: boolean;
  productId?: string;
  databaseId?: string;
};

export type CatalogueBrandOption = {
  name: string;
  count: number;
};

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const isSpecificationArray = (value: unknown): value is CataloguePart["specifications"] =>
  Array.isArray(value) && value.every((item: unknown) => {
    if (!item || typeof item !== "object") return false;
    const specification = item as Record<string, unknown>;
    return typeof specification.label === "string" && typeof specification.value === "string";
  });

const fallbackCategorySlugs = new Set(productCategories.map((category) => category.slug));

function isCataloguePart(value: unknown, allowedCategorySlugs = fallbackCategorySlugs): value is CataloguePart {
  if (!value || typeof value !== "object") return false;
  const part = value as Record<string, unknown>;
  return typeof part.id === "string"
    && typeof part.slug === "string"
    && typeof part.partNumber === "string"
    && typeof part.name === "string"
    && typeof part.description === "string"
    && isStringArray(part.alternateDescriptions)
    && (typeof part.type === "string" || isStringArray(part.type) || part.type === null)
    && typeof part.manufacturer === "string"
    && isStringArray(part.models)
    && typeof part.categorySlug === "string"
    && allowedCategorySlugs.has(part.categorySlug)
    && (typeof part.subcategory === "string" || part.subcategory === null)
    && (typeof part.image === "string" || part.image === null)
    && (typeof part.availability === "string" || part.availability === null)
    && (part.condition === undefined || typeof part.condition === "string" || part.condition === null)
    && (part.fitment === undefined || typeof part.fitment === "string" || part.fitment === null)
    && (part.crossReferences === undefined || isStringArray(part.crossReferences))
    && (part.mechanicNotes === undefined || typeof part.mechanicNotes === "string" || part.mechanicNotes === null)
    && isSpecificationArray(part.specifications)
    && Array.isArray(part.sourceRows)
    && part.sourceRows.every((row) => Number.isInteger(row))
    && (part.price === undefined || part.price === null || (typeof part.price === "number" && Number.isFinite(part.price) && part.price >= 0))
    && (part.currency === undefined || typeof part.currency === "string")
    && (part.moq === undefined || (Number.isInteger(part.moq) && (part.moq as number) >= 1))
    && (part.leadTime === undefined || typeof part.leadTime === "string" || part.leadTime === null)
    && (part.origin === undefined || typeof part.origin === "string" || part.origin === null)
    && (part.featured === undefined || typeof part.featured === "boolean")
    && (part.productId === undefined || typeof part.productId === "string")
    && (part.databaseId === undefined || typeof part.databaseId === "string");
}

function isPublishedCategory(value: unknown): value is PublishedCatalogueCategory {
  if (!value || typeof value !== "object") return false;
  const category = value as Record<string, unknown>;
  return typeof category.slug === "string"
    && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category.slug)
    && typeof category.name === "string"
    && Boolean(category.name.trim())
    && typeof category.description === "string"
    && (typeof category.image === "string" || category.image === null)
    && Number.isInteger(category.position)
    && isStringArray(category.subcategories)
    && category.isActive === true
    && Number.isInteger(category.productCount);
}

function isPublishedSnapshot(value: unknown): value is { schemaVersion: number; categories: PublishedCatalogueCategory[]; parts: CataloguePart[] } {
  if (!value || typeof value !== "object") return false;
  const snapshot = value as Record<string, unknown>;
  if (snapshot.schemaVersion !== 1 || !Array.isArray(snapshot.categories) || !Array.isArray(snapshot.parts)) return false;
  if (!snapshot.categories.length || !snapshot.categories.every(isPublishedCategory)) return false;
  const slugs = new Set<string>();
  for (const category of snapshot.categories) {
    if (slugs.has(category.slug)) return false;
    slugs.add(category.slug);
  }
  const ids = new Set<string>();
  const partSlugs = new Set<string>();
  const counts = new Map<string, number>();
  for (const part of snapshot.parts) {
    if (!isCataloguePart(part, slugs) || ids.has(part.id) || partSlugs.has(part.slug)) return false;
    ids.add(part.id);
    partSlugs.add(part.slug);
    counts.set(part.categorySlug, (counts.get(part.categorySlug) ?? 0) + 1);
  }
  return snapshot.categories.every((category) => category.productCount === (counts.get(category.slug) ?? 0));
}

function isManifest(value: unknown): value is CatalogueManifest {
  if (!value || typeof value !== "object") return false;
  const manifest = value as Record<string, unknown>;
  const counts = manifest.counts as Record<string, unknown> | undefined;
  return manifest.schemaVersion === 1
    && typeof manifest.revision === "string"
    && /^[a-f0-9]{32}$/.test(manifest.revision)
    && typeof manifest.sha256 === "string"
    && /^[a-f0-9]{64}$/.test(manifest.sha256)
    && manifest.revision === manifest.sha256.slice(0, 32)
    && typeof manifest.snapshotFile === "string"
    && manifest.snapshotFile === `versions/${manifest.revision}.json`
    && typeof manifest.generatedAt === "string"
    && !Number.isNaN(Date.parse(manifest.generatedAt))
    && Boolean(counts)
    && Number.isInteger(counts?.categories)
    && Number.isInteger(counts?.parts);
}

function deriveShortName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).join(" ") || "Parts";
}

export function toDisplayCategories(categories: PublishedCatalogueCategory[]): ProductCategory[] {
  return categories.map((category) => {
    const fallback = productCategories.find((item) => item.slug === category.slug);
    const dbImage = category.image && !category.image.startsWith("/images/category-") ? category.image : null;
    return {
      slug: category.slug,
      name: category.name,
      short: fallback?.short ?? deriveShortName(category.name),
      description: category.description || fallback?.description || "",
      image: fallback?.image ?? dbImage ?? "/images/hero-desktop.webp",
      icon: fallback?.icon ?? CogIcon,
      tags: fallback?.tags ?? category.subcategories.slice(0, 3),
      subcategories: category.subcategories.length ? category.subcategories : fallback?.subcategories ?? [],
    };
  });
}

async function loadCatalogueAsset(path: string): Promise<CataloguePart[]> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Catalogue request failed (${response.status}): ${path}`);
  const data: unknown = await response.json();
  if (!Array.isArray(data) || !data.every((part) => isCataloguePart(part))) {
    throw new Error(`Catalogue data has an invalid format: ${path}`);
  }
  return data;
}

function normalizePartNumberKey(partNumber: string): string {
  return partNumber.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^0+/, "");
}

function mergeUniqueStrings(primary: string[], secondary: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const value of [...primary, ...secondary]) {
    const key = value.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(value);
  }
  return merged;
}

function mergeCatalogueSources(base: CataloguePart[], additions: CataloguePart[]): CataloguePart[] {
  const baseByKey = new Map<string, number>();
  const merged = base.map((part, index) => {
    const key = normalizePartNumberKey(part.partNumber);
    if (key) baseByKey.set(`${part.categorySlug}::${key}`, index);
    return part;
  });

  const extra: CataloguePart[] = [];
  for (const item of additions) {
    const key = normalizePartNumberKey(item.partNumber);
    const existingIndex = key ? baseByKey.get(`${item.categorySlug}::${key}`) : undefined;
    if (existingIndex === undefined) {
      extra.push(item);
      continue;
    }

    const existing = merged[existingIndex];
    const altDescriptions = mergeUniqueStrings(
      existing.alternateDescriptions,
      [
        ...(item.description && item.description !== existing.name ? [item.description] : []),
        ...item.alternateDescriptions,
      ],
    );
    merged[existingIndex] = {
      ...existing,
      name: item.name.length > existing.name.length ? item.name : existing.name,
      alternateDescriptions: altDescriptions,
      models: mergeUniqueStrings(existing.models, item.models),
      subcategory: item.subcategory ?? existing.subcategory,
      condition: item.condition ?? existing.condition,
      fitment: item.fitment ?? existing.fitment,
      crossReferences: mergeUniqueStrings(existing.crossReferences ?? [], item.crossReferences ?? []),
      mechanicNotes: item.mechanicNotes ?? existing.mechanicNotes,
      specifications: existing.specifications.length > 0 ? existing.specifications : item.specifications,
      sourceRows: [...existing.sourceRows, ...item.sourceRows],
    };
  }

  return [...merged, ...extra];
}

async function sha256Matches(text: string, expected: string): Promise<boolean> {
  if (!globalThis.crypto?.subtle) return true;
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  const actual = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return actual === expected;
}

let cachedDisplayCategories: ProductCategory[] = productCategories;

function setDisplayCategories(categories: ProductCategory[]) {
  cachedDisplayCategories = categories;
}

async function loadPublishedSnapshot(): Promise<CatalogueSnapshotResult> {
  const manifestResponse = await fetch("/catalogue/manifest.json", { cache: "no-store" });
  if (!manifestResponse.ok) throw new Error(`Catalogue manifest unavailable (${manifestResponse.status}).`);
  const manifest: unknown = await manifestResponse.json();
  if (!isManifest(manifest)) throw new Error("Catalogue manifest has an invalid format.");

  const versionResponse = await fetch(`/catalogue/${manifest.snapshotFile}`);
  if (!versionResponse.ok) throw new Error(`Catalogue snapshot unavailable (${versionResponse.status}).`);
  const raw = await versionResponse.text();
  if (!(await sha256Matches(raw, manifest.sha256))) throw new Error("Catalogue snapshot checksum mismatch.");
  const snapshot: unknown = JSON.parse(raw);
  if (!isPublishedSnapshot(snapshot)) throw new Error("Catalogue snapshot has an invalid format.");
  if (snapshot.categories.length !== manifest.counts.categories || snapshot.parts.length !== manifest.counts.parts) {
    throw new Error("Catalogue snapshot counts do not match manifest.");
  }
  const displayCategories = toDisplayCategories(snapshot.categories);
  setDisplayCategories(displayCategories);
  return {
    source: "snapshot",
    parts: snapshot.parts,
    categories: snapshot.categories,
    displayCategories,
    revision: manifest.revision,
    generatedAt: manifest.generatedAt,
  };
}

async function loadStaticCatalogueFallback(): Promise<CatalogueSnapshotResult> {
  const [catalogue, clientInventory] = await Promise.all([
    loadCatalogueAsset("/catalogue/products.json"),
    loadCatalogueAsset("/catalogue/client-inventory.json"),
  ]);
  const displayCategories = productCategories;
  setDisplayCategories(displayCategories);
  return {
    source: "static",
    parts: mergeCatalogueSources(catalogue, clientInventory),
    categories: [],
    displayCategories,
  };
}

let snapshotCache: { result: CatalogueSnapshotResult; expiresAt: number } | undefined;
let snapshotRequest: Promise<CatalogueSnapshotResult> | undefined;

export function loadCatalogueSnapshot(): Promise<CatalogueSnapshotResult> {
  if (snapshotCache && snapshotCache.expiresAt > Date.now()) return Promise.resolve(snapshotCache.result);
  if (snapshotRequest) return snapshotRequest;
  snapshotRequest = (async () => {
    let result: CatalogueSnapshotResult;
    try {
      result = await loadPublishedSnapshot();
    } catch (error) {
      console.warn("Published catalogue unavailable; using the static fallback.", error);
      result = await loadStaticCatalogueFallback();
    }
    snapshotCache = {
      result,
      expiresAt: Date.now() + (result.source === "snapshot" ? 60_000 : 30_000),
    };
    return result;
  })().finally(() => {
    snapshotRequest = undefined;
  });
  return snapshotRequest;
}

export async function loadCatalogue(): Promise<CataloguePart[]> {
  return (await loadCatalogueSnapshot()).parts;
}

export const catalogueDisplayCategories = () => cachedDisplayCategories;

export const catalogueCategoryBySlug = (slug: string) =>
  cachedDisplayCategories.find((category) => category.slug === slug);

export const cataloguePartBySlug = async (slug: string) =>
  (await loadCatalogue()).find((part) => part.slug === slug);

export const isCataloguePartProduct = (
  product: Product | CataloguePart,
): product is CataloguePart => "categorySlug" in product;

export const partTypeLabel = (type: CataloguePart["type"]) =>
  Array.isArray(type) ? type.join(", ") : type || null;

export const partModelLabel = (models: string[]) =>
  models.length ? models.join(", ") : "Not provided";

function normalizeBrandKey(brand: string): string {
  return brand.trim().toLowerCase();
}

function isPreferredBrandLabel(candidate: string, current: string): boolean {
  const candidateAllUpper = candidate === candidate.toUpperCase();
  const currentAllUpper = current === current.toUpperCase();
  return !candidateAllUpper && currentAllUpper;
}

export function catalogueBrandMatches(part: CataloguePart, selectedBrand: string): boolean {
  if (!selectedBrand) return true;
  return normalizeBrandKey(part.manufacturer) === normalizeBrandKey(selectedBrand);
}

export function catalogueBrandOptions(parts: CataloguePart[]): CatalogueBrandOption[] {
  const byKey = new Map<string, CatalogueBrandOption>();
  parts.forEach((part) => {
    const raw = part.manufacturer.trim();
    if (!raw) return;
    const key = normalizeBrandKey(raw);
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { name: raw, count: 1 });
    } else {
      existing.count += 1;
      if (isPreferredBrandLabel(raw, existing.name)) existing.name = raw;
    }
  });
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function normalizeCatalogueSearchText(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

export function cataloguePartMatchesSearch(part: CataloguePart, query: string) {
  const terms = query
    .trim()
    .split(/\s+/)
    .map(normalizeCatalogueSearchText)
    .filter(Boolean);
  if (!terms.length) return true;

  const fields = [
    part.name,
    part.description,
    ...part.alternateDescriptions,
    part.partNumber,
    part.manufacturer,
    ...part.models,
    ...(Array.isArray(part.type) ? part.type : [part.type ?? ""]),
    part.subcategory ?? "",
    part.fitment ?? "",
    ...(part.crossReferences ?? []),
    part.mechanicNotes ?? "",
    ...part.specifications.flatMap(({ label, value }) => [label, value]),
  ].map(normalizeCatalogueSearchText);

  return terms.every((term) => fields.some((field) => field.includes(term)));
}
