import { productCategories } from "./siteData.js";
import type { Product } from "./types.js";

export function mergeDynamicCatalogueParts(
  staticParts: CataloguePart[],
  dynamicProducts: Product[],
): CataloguePart[] {
  const staticIds = new Set(staticParts.map((part) => part.id));
  const dynamicParts: CataloguePart[] = dynamicProducts
    .filter((product) => !staticIds.has(product.id) && !staticIds.has(`dynamic-${product.id}`))
    .map((product) => ({
      id: `dynamic-${product.id}`,
      slug: product.slug,
      partNumber: product.partNumber ?? "",
      name: product.name,
      description: product.description,
      alternateDescriptions: [],
      type: product.partType ?? null,
      manufacturer: product.manufacturer ?? product.equipmentBrand ?? "",
      models: product.equipmentModel ? [product.equipmentModel] : [],
      categorySlug: product.category?.slug ?? "others",
      subcategory: null,
      image: product.images?.[0] ?? null,
      availability: product.availability ?? null,
      specifications: Array.isArray(product.specifications) ? product.specifications : [],
      sourceRows: [],
    }));
  return [...dynamicParts, ...staticParts];
}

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
  specifications: { label: string; value: string }[];
  sourceRows: number[];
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

function isCataloguePart(value: unknown): value is CataloguePart {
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
    && productCategories.some((category) => category.slug === part.categorySlug)
    && (typeof part.subcategory === "string" || part.subcategory === null)
    && (typeof part.image === "string" || part.image === null)
    && (typeof part.availability === "string" || part.availability === null)
    && isSpecificationArray(part.specifications)
    && Array.isArray(part.sourceRows)
    && part.sourceRows.every((row) => Number.isInteger(row));
}

let catalogueRequest: Promise<CataloguePart[]> | undefined;

export function loadCatalogue(): Promise<CataloguePart[]> {
  if (!catalogueRequest) {
    catalogueRequest = fetch("/catalogue/products.json")
      .then((response) => {
        if (!response.ok) throw new Error(`Catalogue request failed (${response.status}).`);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!Array.isArray(data) || !data.every(isCataloguePart)) {
          throw new Error("Catalogue data has an invalid format.");
        }
        return data;
      })
      .catch((error: unknown) => {
        catalogueRequest = undefined;
        throw error;
      });
  }
  return catalogueRequest;
}

export const catalogueCategoryBySlug = (slug: string) =>
  productCategories.find((category) => category.slug === slug);

export const cataloguePartBySlug = async (slug: string) =>
  (await loadCatalogue()).find((part) => part.slug === slug);

export const isCataloguePartProduct = (
  product: Product | CataloguePart,
): product is CataloguePart => "categorySlug" in product;

export const partTypeLabel = (type: CataloguePart["type"]) =>
  Array.isArray(type) ? type.join(", ") : type || null;

export const partModelLabel = (models: string[]) =>
  models.length ? models.join(", ") : "Not provided";

export function catalogueBrandOptions(parts: CataloguePart[]): CatalogueBrandOption[] {
  const counts = new Map<string, number>();
  parts.forEach((part) => {
    if (part.manufacturer) counts.set(part.manufacturer, (counts.get(part.manufacturer) ?? 0) + 1);
  });
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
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
  ].map(normalizeCatalogueSearchText);

  return terms.every((term) => fields.some((field) => field.includes(term)));
}
