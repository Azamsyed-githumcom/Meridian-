import type {
  ActivityLog,
  AdminBuyerRecord,
  AdminLeadUser,
  AdminNavCounts,
  AdminOrder,
  AdminOverview,
  AdminQuotation,
  AdminSupplierRecord,
  BuyerNavCounts,
  BuyerOrder,
  BuyerOverview,
  BuyerQuotation,
  BuyerSupplierRef,
  Category,
  Inquiry,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductStatus,
  QuotationItem,
  QuotationLeadStatus,
  QuotationPricing,
  QuotationStatus,
  SupplierConversation,
  SupplierMessage,
  SupplierNotification,
  SupplierOrder,
  SupplierOverview,
  SupplierPayout,
  SupplierProfile,
  SupplierQuotation,
  SupplierSettings,
  User,
} from "./types.js";
import { products as demoProducts, suppliers as demoSuppliers } from "./mockData.js";

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
type RequestInitLike = { method?: Method; body?: unknown; headers?: Record<string, string> };
type Json = Record<string, unknown> | unknown[] | string | number | boolean | null;
type UserRow = User & { passwordHash: string; passwordSalt: string };
type SessionRow = { userId: string; createdAt: string };
type RawProduct = Omit<Product, "category" | "supplier"> & { images: string; specifications: string };
type QuotationRow = SupplierQuotation & { quotedDelivery?: string | null; quotedBy?: "ADMIN" | "SUPPLIER" | null; orderId?: string | null; supplierId?: string; buyerId?: string | null; inquiryId?: string | null; productSlug?: string | null };
type PayoutRow = SupplierPayout & { userId: string };
type SettingsRow = SupplierSettings & { userId: string };

const KEYS = {
  users: "hi-v2-users",
  session: "hi-v2-session",
  categories: "hi-v2-categories",
  products: "hi-v2-products",
  inquiries: "hi-v2-inquiries",
  quotations: "hi-v2-quotations",
  orders: "hi-v2-orders",
  conversations: "hi-v2-conversations",
  payouts: "hi-v2-payouts",
  notifications: "hi-v2-notifications",
  settings: "hi-v2-settings",
  activities: "hi-v2-activities",
  demoSeeded: "hi-v2-demo-seeded",
} as const;

const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const nowIso = () => new Date().toISOString();
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const isoDaysFrom = (days: number, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d.toISOString();
};
const asObj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const asArr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const text = (v: unknown, fallback = "") => (typeof v === "string" ? v : typeof v === "number" ? String(v) : fallback).trim();
const optional = (v: unknown) => {
  const s = text(v);
  return s ? s : null;
};
const numberValue = (v: unknown, fallback = 0) => {
  if (v === undefined || v === null || v === "") return fallback;
  if (typeof v === "number") return Number.isFinite(v) ? v : fallback;
  const cleaned = String(v).replace(/[^0-9.-]/g, "");
  if (!cleaned || cleaned === "-" || cleaned === "." || cleaned === "-.") return fallback;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
};
const intValue = (v: unknown, fallback = 0) => Math.round(numberValue(v, fallback));
const boolValue = (v: unknown, fallback = false) => {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  const s = text(v).toLowerCase();
  if (["true", "1", "yes", "on"].includes(s)) return true;
  if (["false", "0", "no", "off"].includes(s)) return false;
  return fallback;
};
const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "item";
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
const parseJson = <T>(value: unknown, fallback: T): T => {
  if (typeof value !== "string") return (value as T) ?? fallback;
  try { return JSON.parse(value) as T; } catch { return fallback; }
};
const jsonString = (value: unknown, fallback: unknown) => {
  if (typeof value === "string") {
    try { JSON.parse(value); return value; } catch { return JSON.stringify(fallback); }
  }
  if (value == null) return JSON.stringify(fallback);
  return JSON.stringify(value);
};
const toArrayFromUnknown = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map((v) => text(v)).filter(Boolean);
  const raw = text(value);
  if (!raw) return [];
  if (raw.startsWith("[")) return parseJson<string[]>(raw, []).map((v) => text(v)).filter(Boolean);
  return raw.split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean);
};
const cleanObject = <T extends Record<string, unknown>>(obj: T): T => {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[k] = v;
  return out as T;
};
const compareDateDesc = (a?: string | null, b?: string | null) => new Date(b || 0).getTime() - new Date(a || 0).getTime();

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;
  constructor(message: string, status = 400, errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

function hasWindow() { return typeof window !== "undefined" && typeof window.localStorage !== "undefined"; }
function readStore<T>(key: string, fallback: T): T {
  if (!hasWindow()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch { return fallback; }
}
function writeStore(key: string, value: unknown) {
  if (!hasWindow()) return;
  window.localStorage.setItem(key, JSON.stringify(value));
}
function removeLegacyKeys() {
  if (!hasWindow()) return;
  const toDelete: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (k && k.startsWith("hammer-industrial-")) toDelete.push(k);
  }
  toDelete.forEach((k) => window.localStorage.removeItem(k));
}

function randomSalt() {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function fallbackHash(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) { h ^= input.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `fnv1a-${(h >>> 0).toString(16).padStart(8, "0")}`;
}
async function hashPassword(password: string, salt: string) {
  const value = `${salt}:${password}`;
  try {
    if (typeof crypto !== "undefined" && crypto.subtle?.digest) {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
  } catch { /* fallback */ }
  return fallbackHash(value);
}
async function verifyPassword(password: string, salt: string, hash: string) {
  return (await hashPassword(password, salt)) === hash;
}

const GENERAL_SUPPLIER_REF: BuyerSupplierRef = {
  id: "general",
  companyName: "Hammer Industrial Sourcing",
  slug: "hammer-industrial-sourcing",
  location: "Edmonton",
  country: "Canada",
  verified: true,
  logoUrl: null,
};

function defaultSettings(): SupplierSettings {
  return {
    emailNotifications: true, orderAlerts: true, quoteAlerts: true, messageAlerts: true, productAlerts: true,
    marketing: false, currency: "CAD", timezone: "America/Edmonton", language: "en-CA", minOrderValue: null, autoReply: false,
  };
}

function seedCategories(): Category[] {
  const seeds = [
    ["ground-engaging", "Ground Engaging Tools", "Bucket teeth, adapters, cutting edges and wear parts that stay productive in the ground.", "/images/ground-engaging.webp", ["Bucket teeth", "Adapters", "Cutting edges", "Buckets"]],
    ["hydraulics", "Hydraulic Components", "Pumps, motors, valves and cylinders built for demanding duty cycles.", "/images/hydraulics.webp", ["Pumps", "Motors", "Valves", "Cylinders"]],
    ["undercarriage", "Undercarriage Parts", "Track chains, rollers, idlers and sprockets engineered to carry the load.", "/images/undercarriage.webp", ["Track chains", "Rollers", "Idlers", "Sprockets"]],
    ["engine", "Engine Parts", "Overhaul kits, fuel systems and turbochargers for off-highway fleets.", "/images/engine.webp", ["Overhaul kits", "Fuel systems", "Turbochargers", "Filters"]],
    ["drivetrain", "Drivetrain & Final Drive", "Final drives, travel motors, transmissions and axles for heavy haul fleets.", "/images/drivetrain.webp", ["Final drives", "Travel motors", "Transmission", "Axles"]],
    ["service-tools", "Service & Repair", "Specialty tools, seal kits and field-service equipment to keep fleets operational.", "/images/service-tools.webp", ["Seal kits", "Line boring", "Diagnostic tools", "Repair kits"]],
  ] as const;
  return seeds.map(([slug, name, description, imageUrl, subcategories], i) => ({ id: `cat-${slug}`, name, slug, description, imageUrl, position: i + 1, subcategories: [...subcategories] }));
}

async function seedAdmin(): Promise<UserRow> {
  const createdAt = nowIso();
  const salt = randomSalt();
  return {
    id: "admin-1",
    email: "admin@hammerindustrial.com",
    name: "Hammer Administrator",
    role: "ADMIN",
    company: "Hammer Industrial",
    phone: null,
    country: "Canada",
    city: "Edmonton",
    bio: "Marketplace administrator.",
    avatarUrl: null,
    active: true,
    createdAt,
    updatedAt: createdAt,
    passwordSalt: salt,
    passwordHash: await hashPassword("Admin@123", salt),
  };
}

async function seedDemoCatalogue() {
  if (!hasWindow()) return;
  if (window.localStorage.getItem(KEYS.demoSeeded)) return;
  const userRows = users();
  const supplierIdMap = new Map<string, string>();
  let usersChanged = false;
  for (const sup of demoSuppliers) {
    const existing = userRows.find((u) => u.id === sup.userId || u.email.toLowerCase() === sup.email.toLowerCase());
    if (existing) { supplierIdMap.set(sup.userId, existing.id); continue; }
    const salt = randomSalt();
    const profile: SupplierProfile = {
      id: sup.id, userId: sup.userId, companyName: sup.companyName, slug: sup.slug, tagline: sup.tagline,
      description: sup.description, location: sup.location, country: sup.country, website: sup.website,
      foundedYear: sup.foundedYear, specialties: sup.specialties, logoUrl: sup.logoUrl, heroImageUrl: sup.heroImageUrl,
      verified: sup.verified, address: null, phone: null, contactName: sup.name, businessType: null, employees: null,
      certifications: null, createdAt: sup.createdAt, updatedAt: sup.updatedAt,
    };
    userRows.push({
      id: sup.userId, email: sup.email, name: sup.name, role: "SUPPLIER", company: sup.companyName,
      phone: null, country: sup.country, city: sup.location, bio: sup.description, avatarUrl: null,
      active: true, createdAt: sup.createdAt, updatedAt: sup.updatedAt,
      passwordSalt: salt, passwordHash: await hashPassword("Demo@123", salt), supplierProfile: profile,
    });
    supplierIdMap.set(sup.userId, sup.userId);
    usersChanged = true;
  }
  if (usersChanged) saveUsers(userRows);
  const existing = productsRaw();
  const existingIds = new Set(existing.map((p) => p.id));
  const existingSlugs = new Set(existing.map((p) => p.slug));
  const demoRows: RawProduct[] = [];
  for (const product of demoProducts) {
    if (existingIds.has(product.id) || existingSlugs.has(product.slug)) continue;
    const { category: _category, supplier: _supplier, ...raw } = product;
    demoRows.push({ ...raw, supplierId: supplierIdMap.get(raw.supplierId) ?? raw.supplierId });
  }
  if (demoRows.length) saveProducts([...demoRows, ...existing]);
  window.localStorage.setItem(KEYS.demoSeeded, "1");
}

let bootPromise: Promise<void> | null = null;
async function ensureBoot() {
  if (!bootPromise) bootPromise = bootstrap();
  return bootPromise;
}
async function bootstrap() {
  removeLegacyKeys();
  const categories = readStore<Category[]>(KEYS.categories, []);
  if (!categories.length) writeStore(KEYS.categories, seedCategories());
  const users = readStore<UserRow[]>(KEYS.users, []);
  const adminEmail = "admin@hammerindustrial.com";
  const existingAdmin = users.find((u) => u.email.toLowerCase() === adminEmail);
  if (!existingAdmin) {
    writeStore(KEYS.users, [await seedAdmin(), ...users]);
  } else if (!existingAdmin.passwordHash || !existingAdmin.passwordSalt) {
    const salt = randomSalt();
    existingAdmin.passwordSalt = salt;
    existingAdmin.passwordHash = await hashPassword("Admin@123", salt);
    existingAdmin.role = "ADMIN";
    existingAdmin.active = true;
    existingAdmin.name = existingAdmin.name || "Hammer Administrator";
    saveUsers(users);
  }
  for (const [key, fallback] of [
    [KEYS.products, []], [KEYS.inquiries, []], [KEYS.quotations, []], [KEYS.orders, []],
    [KEYS.conversations, []], [KEYS.payouts, []], [KEYS.notifications, []], [KEYS.settings, []], [KEYS.activities, []],
  ] as const) {
    if (!hasWindow()) break;
    const raw = window.localStorage.getItem(key);
    if (!raw) writeStore(key, fallback);
  }
  await seedDemoCatalogue();
}
function users(): UserRow[] { return readStore<UserRow[]>(KEYS.users, []); }
function saveUsers(next: UserRow[]) { writeStore(KEYS.users, next); }
function findUser(id: string) { return users().find((u) => u.id === id) ?? null; }
function findUserByEmail(email: string) { return users().find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null; }
function publicUser(u: UserRow): User {
  const { passwordHash: _ph, passwordSalt: _ps, ...rest } = u;
  return { ...rest, supplierProfile: rest.supplierProfile ?? null };
}
function ensureSupplierProfile(u: UserRow): SupplierProfile {
  const base = u.supplierProfile;
  const companyName = text(base?.companyName || u.company || u.name || "Supplier", "Supplier");
  const createdAt = base?.createdAt || u.createdAt || nowIso();
  const slug = base?.slug || slugify(companyName) || `supplier-${u.id.slice(-6)}`;
  const profile: SupplierProfile = {
    id: base?.id || `sp-${u.id}`,
    userId: u.id,
    companyName,
    slug,
    tagline: text(base?.tagline, ""),
    description: text(base?.description, ""),
    location: text(base?.location || u.city, ""),
    country: text(base?.country || u.country, "Canada") || "Canada",
    website: optional(base?.website),
    foundedYear: typeof base?.foundedYear === "number" ? base.foundedYear : null,
    specialties: optional(base?.specialties),
    logoUrl: optional(base?.logoUrl),
    heroImageUrl: optional(base?.heroImageUrl),
    verified: Boolean(base?.verified),
    address: optional(base?.address),
    phone: optional(base?.phone || u.phone),
    contactName: optional(base?.contactName || u.name),
    businessType: optional(base?.businessType),
    employees: optional(base?.employees),
    certifications: optional(base?.certifications),
    createdAt,
    updatedAt: nowIso(),
  };
  u.supplierProfile = profile;
  if (!u.company) u.company = companyName;
  return profile;
}
function buyerSupplierRefFromUser(u: UserRow | null): BuyerSupplierRef {
  if (!u) return GENERAL_SUPPLIER_REF;
  const p = ensureSupplierProfile(u);
  return { id: u.id, companyName: p.companyName || u.company || u.name, slug: p.slug, location: p.location || u.city || "Edmonton", country: p.country || u.country || "Canada", verified: Boolean(p.verified), logoUrl: p.logoUrl ?? null };
}

function categories(): Category[] { return readStore<Category[]>(KEYS.categories, []); }
function saveCategories(next: Category[]) { writeStore(KEYS.categories, next); }
function productsRaw(): RawProduct[] { return readStore<RawProduct[]>(KEYS.products, []); }
function saveProducts(next: RawProduct[]) { writeStore(KEYS.products, next); }
function inquiries(): Inquiry[] { return readStore<Inquiry[]>(KEYS.inquiries, []); }
function saveInquiries(next: Inquiry[]) { writeStore(KEYS.inquiries, next); }
function quotations(): QuotationRow[] { return readStore<QuotationRow[]>(KEYS.quotations, []); }
function saveQuotations(next: QuotationRow[]) { writeStore(KEYS.quotations, next); }
function orders(): SupplierOrder[] { return readStore<SupplierOrder[]>(KEYS.orders, []); }
function saveOrders(next: SupplierOrder[]) { writeStore(KEYS.orders, next); }
function conversations(): SupplierConversation[] { return readStore<SupplierConversation[]>(KEYS.conversations, []); }
function saveConversations(next: SupplierConversation[]) { writeStore(KEYS.conversations, next); }
function payouts(): PayoutRow[] { return readStore<PayoutRow[]>(KEYS.payouts, []); }
function savePayouts(next: PayoutRow[]) { writeStore(KEYS.payouts, next); }
function notifications(): (SupplierNotification & { userId: string })[] { return readStore<(SupplierNotification & { userId: string })[]>(KEYS.notifications, []); }
function saveNotifications(next: (SupplierNotification & { userId: string })[]) { writeStore(KEYS.notifications, next); }
function settingsRows(): SettingsRow[] { return readStore<SettingsRow[]>(KEYS.settings, []); }
function saveSettingsRows(next: SettingsRow[]) { writeStore(KEYS.settings, next); }
function activities(): ActivityLog[] { return readStore<ActivityLog[]>(KEYS.activities, []); }
function saveActivities(next: ActivityLog[]) { writeStore(KEYS.activities, next.slice(0, 500)); }

function getSession(): SessionRow | null { return readStore<SessionRow | null>(KEYS.session, null); }
function setSession(userId: string) { writeStore(KEYS.session, { userId, createdAt: nowIso() } satisfies SessionRow); }
function clearSession() { if (hasWindow()) window.localStorage.removeItem(KEYS.session); }
function currentUser(): UserRow | null {
  const s = getSession();
  if (!s?.userId) return null;
  const u = findUser(s.userId);
  if (!u || !u.active) { clearSession(); return null; }
  return u;
}
function requireUser() { const u = currentUser(); if (!u) throw new ApiError("Authentication required.", 401); return u; }
function requireRole(role: "ADMIN" | "SUPPLIER" | "BUYER") { const u = requireUser(); if (u.role !== role) throw new ApiError("You do not have access to this resource.", 403); return u; }
function optionalUser() { return currentUser(); }

function logActivity(type: string, message: string, actorId: string | null = null, productId: string | null = null) {
  const list = activities();
  list.unshift({ id: uid("act"), type, message, actorId, productId, createdAt: nowIso(), actor: actorId ? (() => { const u = findUser(actorId); return u ? { id: u.id, name: u.name } : null; })() : null });
  saveActivities(list);
}
function addNotification(userId: string, notification: Omit<SupplierNotification, "id" | "createdAt" | "read"> & { read?: boolean }) {
  const list = notifications();
  list.unshift({ id: uid("ntf"), createdAt: nowIso(), read: Boolean(notification.read), ...notification, userId });
  saveNotifications(list);
}
function notifyAdmins(notification: Omit<SupplierNotification, "id" | "createdAt" | "read">) {
  users().filter((u) => u.role === "ADMIN" && u.active).forEach((u) => addNotification(u.id, notification));
}

function ensureUserShape(u: UserRow): UserRow {
  u.name = text(u.name, u.email);
  u.role = (text(u.role, "BUYER").toUpperCase() as UserRow["role"]);
  u.active = u.active !== false;
  u.createdAt = u.createdAt || nowIso();
  u.updatedAt = u.updatedAt || u.createdAt;
  if (u.role === "SUPPLIER") ensureSupplierProfile(u);
  return u;
}
function countProductsForUser(userId: string) { return productsRaw().filter((p) => p.supplierId === userId).length; }
function countInquiriesForUser(userId: string) { return inquiries().filter((i) => i.buyerId === userId || i.supplierId === userId).length; }
function publicUserWithCounts(u: UserRow): User {
  const base = publicUser(ensureUserShape({ ...u }));
  base._count = { products: countProductsForUser(u.id), inquiries: countInquiriesForUser(u.id) };
  return base;
}

function supplierDisplay(u: UserRow | null) {
  if (!u) return { id: "", name: "Supplier", email: "", company: null as string | null, country: null as string | null, createdAt: nowIso(), active: false, supplierProfile: null as SupplierProfile | null };
  const profile = u.role === "SUPPLIER" ? ensureSupplierProfile(u) : (u.supplierProfile ?? null);
  return { id: u.id, name: u.name, email: u.email, company: u.company ?? profile?.companyName ?? null, country: u.country ?? profile?.country ?? null, createdAt: u.createdAt, active: u.active !== false, supplierProfile: profile };
}

function hydrateProduct(p: RawProduct, cats = categories(), userRows = users()): Product {
  const category = cats.find((c) => c.id === p.categoryId) || {
    id: p.categoryId || "uncategorized", name: "Uncategorized", slug: "uncategorized", description: "", imageUrl: "", position: 999,
  };
  const owner = userRows.find((u) => u.id === p.supplierId) ?? null;
  return { ...p, category, supplier: supplierDisplay(owner) };
}
function getRawProductById(id: string) { return productsRaw().find((p) => p.id === id) ?? null; }
function getRawProductBySlug(slug: string) { return productsRaw().find((p) => p.slug === slug) ?? null; }
function getHydratedProductById(id: string) { const p = getRawProductById(id); return p ? hydrateProduct(p) : null; }
function getHydratedProductBySlug(slug: string) { const p = getRawProductBySlug(slug); return p ? hydrateProduct(p) : null; }

function categoriesWithCounts() {
  const ps = productsRaw();
  return categories().sort((a, b) => a.position - b.position || a.name.localeCompare(b.name)).map((c) => ({
    ...c, _count: { products: ps.filter((p) => p.categoryId === c.id).length },
  }));
}

function uniqueSlug(base: string, existing: Set<string>) {
  let s = slugify(base); if (!s) s = "item";
  let out = s; let n = 2;
  while (existing.has(out)) { out = `${s}-${n++}`; }
  existing.add(out);
  return out;
}
function canSeeProduct(p: RawProduct, viewer: UserRow | null) {
  if (p.status === "APPROVED") {
    const owner = findUser(p.supplierId);
    return Boolean(owner && owner.active);
  }
  if (!viewer) return false;
  if (viewer.role === "ADMIN") return true;
  if (viewer.role === "SUPPLIER") return viewer.id === p.supplierId;
  return false;
}

function makeProductRecord(input: Record<string, unknown>, supplierId: string, existing?: RawProduct): RawProduct {
  const now = nowIso();
  const name = text(input.name, existing?.name || "Untitled product");
  const existingSlugs = new Set(productsRaw().filter((p) => p.id !== existing?.id).map((p) => p.slug));
  const slug = existing?.slug || uniqueSlug(name, existingSlugs);
  const status = (text(input.status, existing?.status || "PENDING").toUpperCase() as ProductStatus);
  const submittedAt = status === "PENDING" ? (existing?.submittedAt || now) : (existing?.submittedAt ?? null);
  return {
    id: existing?.id || uid("prd"),
    slug,
    name,
    summary: text(input.summary, existing?.summary || ""),
    description: text(input.description, existing?.description || ""),
    price: round2(Math.max(0, numberValue(input.price, existing?.price ?? 0))),
    currency: text(input.currency, existing?.currency || "CAD") || "CAD",
    moq: Math.max(1, intValue(input.moq, existing?.moq ?? 1)),
    leadTime: text(input.leadTime, existing?.leadTime || "Contact for lead time") || "Contact for lead time",
    origin: optional(input.origin) ?? existing?.origin ?? "Canada",
    status,
    images: jsonString(input.images ?? existing?.images ?? [], []),
    specifications: jsonString(input.specifications ?? existing?.specifications ?? [], []),
    rejectionReason: input.rejectionReason === null ? null : optional(input.rejectionReason) ?? existing?.rejectionReason ?? null,
    views: Math.max(0, intValue(input.views, existing?.views ?? 0)),
    featured: boolValue(input.featured, existing?.featured ?? false),
    partNumber: optional(input.partNumber) ?? existing?.partNumber,
    manufacturer: optional(input.manufacturer) ?? existing?.manufacturer,
    equipmentBrand: optional(input.equipmentBrand) ?? existing?.equipmentBrand,
    equipmentModel: optional(input.equipmentModel) ?? existing?.equipmentModel,
    partType: optional(input.partType) ?? existing?.partType,
    availability: (text(input.availability, existing?.availability || "ON_REQUEST").toUpperCase() as RawProduct["availability"]),
    submittedAt,
    reviewedAt: existing?.reviewedAt ?? null,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    supplierId,
    categoryId: text(input.categoryId, existing?.categoryId || ""),
  };
}

function orderNumber(nextIndex: number) { return `HI-${new Date().getFullYear()}-${String(1000 + nextIndex)}`; }

function ensureSettingsForUser(userId: string): SupplierSettings {
  const rows = settingsRows();
  let row = rows.find((r) => r.userId === userId);
  if (!row) { row = { userId, ...defaultSettings() }; rows.push(row); saveSettingsRows(rows); }
  const { userId: _uid, ...settings } = row;
  return settings;
}
function saveSettingsForUser(userId: string, patch: Partial<SupplierSettings>) {
  const rows = settingsRows();
  const idx = rows.findIndex((r) => r.userId === userId);
  const current = idx >= 0 ? rows[idx] : { userId, ...defaultSettings() };
  const next: SettingsRow = {
    userId,
    emailNotifications: boolValue(patch.emailNotifications, current.emailNotifications),
    orderAlerts: boolValue(patch.orderAlerts, current.orderAlerts),
    quoteAlerts: boolValue(patch.quoteAlerts, current.quoteAlerts),
    messageAlerts: boolValue(patch.messageAlerts, current.messageAlerts),
    productAlerts: boolValue(patch.productAlerts, current.productAlerts),
    marketing: boolValue(patch.marketing, current.marketing),
    currency: text(patch.currency, current.currency) || "CAD",
    timezone: text(patch.timezone, current.timezone) || "America/Edmonton",
    language: text(patch.language, current.language) || "en-CA",
    minOrderValue: patch.minOrderValue === null || patch.minOrderValue === undefined || patch.minOrderValue === ("" as any)
      ? (patch.minOrderValue === null ? null : current.minOrderValue)
      : Math.max(0, numberValue(patch.minOrderValue, current.minOrderValue ?? 0)),
    autoReply: boolValue(patch.autoReply, current.autoReply),
  };
  if (idx >= 0) rows[idx] = next; else rows.push(next);
  saveSettingsRows(rows);
  const { userId: _u, ...settings } = next;
  return settings;
}

function quotationForInquiry(row: Inquiry, all: QuotationRow[] = quotations()) {
  return all.find((q) => (row.id && q.inquiryId === row.id) || (row.quoteRef && q.reference === row.quoteRef));
}

function deriveInquiryStatus(row: Inquiry, quote?: QuotationRow | null): string {
  if (quote) {
    if (quote.adminDecision === "REJECTED") return "CLOSED";
    if (quote.adminDecision === "APPROVED") return "REPLIED";
    if (quote.status === "DECLINED" || quote.status === "EXPIRED") return "CLOSED";
    if (quote.status === "ACCEPTED") return "REPLIED";
  }
  if (row.status === "CLOSED") return "CLOSED";
  if (row.status === "REPLIED") return "REPLIED";
  return "NEW";
}

function syncInquiryStatusForQuotation(quote: QuotationRow, status: string) {
  const list = inquiries();
  const idx = list.findIndex((i) => (quote.inquiryId && i.id === quote.inquiryId) || (quote.reference && i.quoteRef === quote.reference));
  if (idx < 0 || list[idx].status === status) return;
  list[idx] = { ...list[idx], status };
  saveInquiries(list);
}

function enrichInquiry(row: Inquiry): Inquiry {
  const product = getHydratedProductById(row.productId);
  const buyer = row.buyerId ? findUser(row.buyerId) : null;
  const supplier = row.supplierId ? findUser(row.supplierId) : null;
  const quote = quotationForInquiry(row);
  return {
    ...row,
    status: deriveInquiryStatus(row, quote),
    partNumber: row.partNumber ?? product?.partNumber ?? null,
    product: product ? { id: product.id, name: product.name, slug: product.slug, image: parseJson<string[]>(product.images, [])[0] ?? null } : row.product,
    buyer: buyer ? { id: buyer.id, name: buyer.name, email: buyer.email, company: buyer.company ?? null } : row.buyer,
    supplier: supplier ? { id: supplier.id, name: supplier.name, company: supplier.company ?? supplier.supplierProfile?.companyName ?? null, supplierProfile: supplier.supplierProfile ?? null } : row.supplier,
    quotation: quote ? {
      id: quote.id,
      reference: quote.reference,
      status: quote.status,
      adminDecision: quote.adminDecision ?? null,
      quotedPrice: quote.quotedPrice ?? null,
      quotedLeadTime: quote.quotedLeadTime ?? null,
      rejectionReason: quote.rejectionReason ?? null,
      respondedAt: quote.respondedAt ?? null,
    } : null,
  };
}

function quotationProductMeta(row: QuotationRow) {
  const product = row.productId ? getRawProductById(row.productId) : null;
  const image = product ? parseJson<string[]>(product.images, [])[0] ?? null : null;
  return {
    productSlug: product?.slug ?? row.productSlug ?? null,
    productImage: image ?? row.productImage ?? null,
  };
}

const QUOTATION_LEAD_STATUS_VALUES: QuotationLeadStatus[] = [
  "NEW_REQUEST",
  "UNDER_REVIEW",
  "PRICING_PREPARED",
  "SENT_TO_CUSTOMER",
  "FOLLOW_UP_REQUIRED",
  "CLOSED",
];

function quotationLeadStatusOf(row: QuotationRow): QuotationLeadStatus {
  if (row.status === "ACCEPTED" || row.status === "DECLINED" || row.status === "EXPIRED") return "CLOSED";
  if (row.leadStatus && QUOTATION_LEAD_STATUS_VALUES.includes(row.leadStatus)) return row.leadStatus;
  if (row.status === "RESPONDED") return "PRICING_PREPARED";
  return "NEW_REQUEST";
}

function quotationItemsOf(row: QuotationRow): QuotationItem[] {
  if (Array.isArray(row.items) && row.items.length) {
    return row.items.map((item, index) => {
      const rawItemProduct = item.productId ? getRawProductById(item.productId) : null;
      const rawItemImage = rawItemProduct ? parseJson<string[]>(rawItemProduct.images, [])[0] ?? null : null;
      return {
        ...item,
        id: item.id || `${row.id}-item-${index + 1}`,
        quantity: Math.max(1, intValue(item.quantity, 1)),
        specifications: Array.isArray(item.specifications) ? item.specifications : [],
        image: item.image ?? rawItemImage ?? null,
      };
    });
  }
  const raw = row.productId ? getRawProductById(row.productId) : null;
  const product = raw ? hydrateProduct(raw) : null;
  const image = product ? parseJson<string[]>(product.images, [])[0] ?? null : null;
  const specs = product ? parseJson<{ label: string; value: string }[]>(product.specifications, []) : [];
  return [{
    id: `${row.id}-item`,
    productId: row.productId ?? null,
    name: row.productName || "Quotation request",
    slug: product?.slug ?? row.productSlug ?? null,
    partNumber: row.partNumber ?? product?.partNumber ?? null,
    manufacturer: product?.manufacturer ?? null,
    model: product?.equipmentModel || product?.equipmentBrand || null,
    quantity: Math.max(1, row.quantity || 1),
    specifications: Array.isArray(specs) ? specs : [],
    image: image ?? row.productImage ?? null,
    note: row.message || null,
  }];
}

function quotationItemSubtotal(row: QuotationRow) {
  return quotationItemsOf(row).reduce((sum, item) => sum + Math.max(1, item.quantity), 0);
}

function buyerQuotationView(row: QuotationRow): BuyerQuotation {
  const supplier = row.supplierId ? findUser(row.supplierId) : null;
  const { internalNotes: _internalNotes, linkedBy: _linkedBy, submissionId: _submissionId, ...safe } = row;
  return {
    ...safe,
    ...quotationProductMeta(row),
    items: quotationItemsOf(row),
    pricing: row.pricing && !row.pricing.isDraft ? row.pricing : null,
    leadStatus: quotationLeadStatusOf(row),
    isGuest: row.isGuest ?? !row.buyerId,
    supplierId: row.supplierId || "",
    supplier: supplier ? buyerSupplierRefFromUser(supplier) : GENERAL_SUPPLIER_REF,
  };
}
function adminQuotationView(row: QuotationRow): AdminQuotation {
  const supplier = row.supplierId ? findUser(row.supplierId) : null;
  return {
    ...row,
    ...quotationProductMeta(row),
    items: quotationItemsOf(row),
    leadStatus: quotationLeadStatusOf(row),
    isGuest: row.isGuest ?? !row.buyerId,
    supplierId: row.supplierId || "",
    supplier: supplier ? buyerSupplierRefFromUser(supplier) : null,
  };
}

function buildPricingUpdate(q: QuotationRow, data: Record<string, unknown>, forceReady = false) {
  const items = quotationItemsOf(q);
  const source = data.pricing !== undefined ? asObj(data.pricing) : data;
  const pricesInput = Array.isArray(source.items) ? source.items : Array.isArray(data.prices) ? data.prices : [];
  const isDraft = forceReady ? false : boolValue(source.isDraft ?? data.isDraft, false);
  const priceMap = new Map<string, number>();
  const errors: Record<string, string[]> = {};
  for (const rawLine of pricesInput) {
    const line = asObj(rawLine);
    const lineId = text(line.itemId || line.id);
    if (!lineId) continue;
    const unit = numberValue(line.unitPrice ?? line.price, 0);
    if (unit < 0) errors.prices = ["Unit prices cannot be negative."];
    priceMap.set(lineId, round2(Math.max(0, unit)));
  }
  if (!pricesInput.length) errors.prices = ["Provide pricing for the requested items."];
  if (!isDraft) {
    const missing = items.filter((item) => (priceMap.get(item.id) ?? 0) <= 0);
    if (missing.length) errors.prices = [`Enter a unit price greater than zero for all ${items.length} item${items.length === 1 ? "" : "s"}.`];
  }
  if (Object.keys(errors).length) throw new ApiError("Please correct the pricing fields.", 422, errors);
  const lines = items.map((item) => {
    const unitPrice = priceMap.get(item.id) ?? 0;
    return { itemId: item.id, unitPrice, total: round2(unitPrice * Math.max(1, item.quantity)) };
  });
  const subtotal = round2(lines.reduce((sum, line) => sum + line.total, 0));
  const shipping = round2(Math.max(0, numberValue(source.shipping ?? data.shipping, 0)));
  const taxRate = Math.max(0, Math.min(100, numberValue(source.taxRate ?? data.taxRate, 0)));
  const taxAmount = round2(subtotal * (taxRate / 100));
  const total = round2(subtotal + shipping + taxAmount);
  const currency = (text(source.currency ?? data.currency, "CAD") || "CAD").toUpperCase();
  const now = nowIso();
  const pricing: QuotationPricing = {
    items: lines,
    subtotal,
    shipping,
    taxRate,
    taxAmount,
    total,
    currency,
    deliveryTime: optional(source.deliveryTime ?? data.deliveryTime),
    paymentTerms: optional(source.paymentTerms ?? data.paymentTerms),
    notes: optional(source.notes ?? data.notes),
    isDraft,
    preparedAt: isDraft ? (q.pricing?.preparedAt ?? null) : now,
    updatedAt: now,
  };
  return { pricing, lines, isDraft, items, now };
}

function applyReadyPricing(q: QuotationRow, pricing: QuotationPricing, lines: QuotationPricing["items"], items: QuotationItem[], now: string) {
  q.pricing = pricing;
  q.items = items;
  q.leadStatus = "PRICING_PREPARED";
  q.status = "RESPONDED";
  q.quotedPrice = lines.length === 1 ? lines[0].unitPrice : round2(pricing.subtotal / Math.max(1, quotationItemSubtotal(q)));
  q.quotedLeadTime = pricing.deliveryTime ?? q.quotedLeadTime ?? null;
  q.quotedAvailability = q.quotedAvailability || "Available on request";
  q.quotedDelivery = pricing.deliveryTime ?? q.quotedDelivery ?? null;
  q.responseMessage = pricing.notes ?? q.responseMessage ?? null;
  q.respondedAt = q.respondedAt || now;
  q.quotedBy = "ADMIN";
  q.adminDecision = "APPROVED";
  q.adminDecisionAt = q.adminDecisionAt || now;
  q.rejectionReason = null;
  if (pricing.notes) q.notes = pricing.notes;
}

function normalizeLeadName(value: unknown) {
  return text(value).replace(/\s+/g, " ").toLowerCase();
}
function normalizeLeadEmail(value: unknown) {
  return text(value).toLowerCase();
}
function normalizeLeadPhone(value: unknown) {
  const digits = text(value).replace(/\D/g, "");
  return digits.startsWith("00") ? digits.slice(2) : digits;
}
function leadCustomerKey(row: QuotationRow) {
  return JSON.stringify([
    normalizeLeadName(row.buyerName),
    normalizeLeadEmail(row.buyerEmail),
    normalizeLeadPhone(row.buyerPhone),
  ]);
}
function buildAdminLeadUser(id: string, inputRows: QuotationRow[]): AdminLeadUser {
  const rows = [...inputRows].sort((a, b) => compareDateDesc(a.createdAt, b.createdAt));
  const latest = rows[0];
  const first = rows[rows.length - 1];
  const email = normalizeLeadEmail(rows.map((row) => row.buyerEmail).find(Boolean));
  const company = rows.map((row) => text(row.buyerCompany)).find((value) => value && value !== "Individual buyer")
    ?? rows.map((row) => text(row.buyerCompany)).find(Boolean)
    ?? null;
  return {
    id,
    name: rows.map((row) => text(row.buyerName)).find(Boolean) || email.split("@")[0],
    email,
    phone: rows.map((row) => row.buyerPhone).find(Boolean) ?? null,
    company,
    country: rows.map((row) => text(row.country || row.deliveryLocation)).find(Boolean) ?? null,
    requestCount: rows.length,
    totalQuantity: rows.reduce((sum, row) => sum + Math.max(1, row.quantity || 1), 0),
    openRequests: rows.filter((row) => !["SENT_TO_CUSTOMER", "CLOSED"].includes(quotationLeadStatusOf(row))).length,
    latestRequestId: latest.id,
    latestReference: latest.reference,
    latestRequestProduct: latest.productName || quotationItemsOf(latest)[0]?.name || "Quotation request",
    latestRequestAt: latest.createdAt,
    latestLeadStatus: quotationLeadStatusOf(latest),
    firstRequestAt: first.createdAt,
  };
}

function buildQuotationItems(input: unknown): QuotationItem[] {
  if (!Array.isArray(input)) return [];
  const out: QuotationItem[] = [];
  for (const rawItem of input) {
    const item = asObj(rawItem);
    const productId = optional(item.productId);
    const rawProduct = productId ? getRawProductById(productId) : null;
    const product = rawProduct ? hydrateProduct(rawProduct) : null;
    const name = text(item.name, product?.name || "");
    if (!name) continue;
    const specs = parseSpecs(item.specifications);
    const image = optional(item.image) ?? (product ? parseJson<string[]>(product.images, [])[0] ?? null : null);
    out.push({
      id: uid("qitem"),
      productId: product?.id ?? productId,
      name,
      slug: optional(item.slug) ?? product?.slug ?? null,
      partNumber: optional(item.partNumber) ?? product?.partNumber ?? null,
      manufacturer: optional(item.manufacturer) ?? product?.manufacturer ?? null,
      model: optional(item.model) ?? (product ? [product.equipmentBrand, product.equipmentModel].filter(Boolean).join(" · ") || null : null),
      quantity: Math.max(1, Math.min(9999, intValue(item.quantity, 1))),
      specifications: specs,
      image,
      note: optional(item.note),
    });
  }
  return out;
}

function linkQuotationsToBuyer(buyer: UserRow, actorId: string | null = null) {  const email = buyer.email.toLowerCase();
  const list = quotations();
  let changed = false;
  const now = nowIso();
  for (const q of list) {
    if ((q.buyerEmail || "").toLowerCase() !== email) continue;
    if (q.buyerId === buyer.id && q.isGuest === false) continue;
    q.buyerId = buyer.id;
    q.isGuest = false;
    q.linkedBuyerAt = q.linkedBuyerAt || now;
    q.linkedBy = q.linkedBy || actorId;
    changed = true;
  }
  if (changed) saveQuotations(list);
  const inquiryList = inquiries();
  let inquiriesChanged = false;
  for (const i of inquiryList) {
    if ((i.email || "").toLowerCase() !== email || i.buyerId) continue;
    i.buyerId = buyer.id;
    inquiriesChanged = true;
  }
  if (inquiriesChanged) saveInquiries(inquiryList);
  return changed;
}

function orderSupplierRef(row: SupplierOrder) {
  const supplier = row.supplierId ? findUser(row.supplierId) : null;
  if (supplier) return buyerSupplierRefFromUser(supplier);
  return { ...GENERAL_SUPPLIER_REF, id: row.supplierId || GENERAL_SUPPLIER_REF.id, companyName: row.supplierCompany || GENERAL_SUPPLIER_REF.companyName, slug: row.supplierSlug || GENERAL_SUPPLIER_REF.slug };
}
function hydrateOrder(row: SupplierOrder): SupplierOrder {
  const ref = orderSupplierRef(row);
  const product = row.productId ? getRawProductById(row.productId) : null;
  const productImage = row.productImage || (product ? parseJson<string[]>(product.images, [])[0] ?? null : null);
  return { ...row, productImage, supplierName: ref.companyName, supplierCompany: ref.companyName, supplierSlug: ref.slug };
}
function adminOrder(row: SupplierOrder): AdminOrder { const h = hydrateOrder(row); return { ...h, supplierId: h.supplierId || refSafe(h).id, supplier: orderSupplierRef(h) }; }
function buyerOrder(row: SupplierOrder): BuyerOrder { const h = hydrateOrder(row); const ref = orderSupplierRef(h); return { ...h, supplierId: h.supplierId || ref.id, supplier: ref }; }
function refSafe(h: SupplierOrder) { return orderSupplierRef(h); }

function conversationFor(userId: string, conversationId: string) {
  const row = conversations().find((c) => c.id === conversationId && c.supplierId === userId);
  if (!row) throw new ApiError("Conversation not found.", 404);
  return row;
}

function buildOrderFromQuotation(q: QuotationRow, actorId: string | null): SupplierOrder {
  const all = orders();
  const existing = q.orderId ? all.find((o) => o.id === q.orderId) : all.find((o) => o.quotationId === q.id);
  if (existing) return existing;
  const supplier = q.supplierId ? findUser(q.supplierId) : null;
  const supplierRef = supplier ? buyerSupplierRefFromUser(supplier) : (q.supplierId ? { ...GENERAL_SUPPLIER_REF, id: q.supplierId } : GENERAL_SUPPLIER_REF);
  const quoteItems = quotationItemsOf(q);
  const pricing = q.pricing && !q.pricing.isDraft ? q.pricing : null;
  const singleItem = quoteItems.length === 1 ? quoteItems[0] : null;
  const singleLine = singleItem && pricing ? pricing.items.find((line) => line.itemId === singleItem.id) : null;
  const quantity = Math.max(1, quoteItems.length ? quoteItems.reduce((sum, item) => sum + Math.max(1, item.quantity), 0) : q.quantity || 1);
  const unitPrice = round2(Math.max(0, singleLine?.unitPrice ?? q.quotedPrice ?? (pricing ? pricing.total / quantity : 0)));
  const total = round2(Math.max(0, pricing ? pricing.total : quantity * unitPrice));
  const currency = pricing?.currency || "CAD";
  const createdAt = nowIso();
  const order: SupplierOrder = {
    id: uid("ord"),
    orderNumber: orderNumber(all.length + 1),
    buyerName: q.buyerName,
    buyerCompany: q.buyerCompany,
    buyerEmail: q.buyerEmail,
    buyerPhone: q.buyerPhone ?? null,
    productId: singleItem?.productId || q.productId || "",
    productName: singleItem?.name || q.productName,
    productImage: singleItem?.image ?? quotationProductMeta(q).productImage,
    partNumber: singleItem?.partNumber ?? q.partNumber ?? null,
    quantity,
    unitPrice,
    total,
    currency,
    status: "PENDING",
    paymentStatus: "UNPAID",
    placedAt: createdAt,
    expectedDelivery: pricing?.deliveryTime || q.quotedDelivery || q.validUntil || isoDaysFrom(7),
    deliveredAt: null,
    trackingNumber: null,
    carrier: null,
    shippingAddress: q.deliveryLocation || "To be confirmed",
    notes: pricing?.notes ?? q.responseMessage ?? q.message ?? null,
    events: [{ id: uid("evt"), label: "Order created", at: createdAt, note: `Created from quotation ${q.reference}.` }],
    supplierId: supplierRef.id,
    buyerId: q.buyerId ?? null,
    quotationId: q.id,
    supplierName: supplierRef.companyName,
    supplierCompany: supplierRef.companyName,
    supplierSlug: supplierRef.slug,
  };
  all.unshift(order);
  saveOrders(all);
  q.orderId = order.id;
  q.status = "ACCEPTED";
  q.leadStatus = "CLOSED";
  const qAll = quotations();
  const idx = qAll.findIndex((x) => x.id === q.id);
  if (idx >= 0) qAll[idx] = q; else qAll.unshift(q);
  saveQuotations(qAll);
  if (order.supplierId && order.supplierId !== "general") addNotification(order.supplierId, { type: "ORDER", title: "New order received", body: `${order.orderNumber} was created from ${q.reference}.`, href: "/dashboard/orders" });
  if (order.buyerId) addNotification(order.buyerId, { type: "ORDER", title: "Order confirmed", body: `${order.orderNumber} is now being prepared.`, href: "/account/orders" });
  notifyAdmins({ type: "ORDER", title: "Order created", body: `${order.orderNumber} was created for ${order.buyerCompany || order.buyerName}.`, href: "/admin/orders" });
  logActivity("ORDER", `Order ${order.orderNumber} created from quotation ${q.reference}.`, actorId, order.productId || null);
  return order;
}

function upsertConversationForQuotation(q: QuotationRow, supplierId: string, buyerMessage?: string | null, supplierMessage?: string | null) {
  const list = conversations();
  let row = list.find((c) => c.quotationId === q.id && c.supplierId === supplierId);
  const stamp = nowIso();
  if (!row) {
    row = {
      id: uid("conv"),
      subject: q.productName ? `Quote: ${q.productName}` : `Quote ${q.reference}`,
      orderId: q.orderId ?? null,
      quotationId: q.id,
      buyerName: q.buyerName,
      buyerCompany: q.buyerCompany,
      buyerEmail: q.buyerEmail,
      productName: q.productName || null,
      lastMessageAt: stamp,
      unread: false,
      messages: [],
      supplierId,
      buyerId: q.buyerId ?? null,
    } as SupplierConversation & { supplierId: string; buyerId?: string | null };
    list.unshift(row as any);
  }
  const messages = row.messages || [];
  if (buyerMessage && !messages.some((m) => m.sender === "BUYER" && m.body === buyerMessage)) {
    messages.push({ id: uid("msg"), sender: "BUYER", body: buyerMessage, at: q.createdAt || stamp, read: false });
  }
  if (supplierMessage) {
    messages.push({ id: uid("msg"), sender: "SUPPLIER", body: supplierMessage, at: stamp, read: true });
  }
  row.messages = messages.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  row.lastMessageAt = row.messages[row.messages.length - 1]?.at || stamp;
  row.unread = row.messages.some((m) => m.sender === "BUYER" && !m.read);
  row.orderId = q.orderId ?? row.orderId ?? null;
  saveConversations(list);
  return row;
}
function requireAdmin() { return requireRole("ADMIN"); }
function requireSupplier() { return requireRole("SUPPLIER"); }
function requireBuyer() { return requireRole("BUYER"); }

function paginate<T>(items: T[], page: number, limit: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * limit;
  return { items: items.slice(start, start + limit), total, page: safePage, totalPages };
}

function productMatchesQuery(p: Product, q: string) {
  const hay = [p.name, p.summary, p.description, p.partNumber, p.manufacturer, p.equipmentBrand, p.equipmentModel, p.partType, p.category?.name, p.supplier?.company, p.supplier?.name]
    .filter(Boolean).join(" ").toLowerCase();
  return hay.includes(q.toLowerCase());
}

function buildSupplierOverview(user: UserRow): SupplierOverview {
  const own = productsRaw().filter((p) => p.supplierId === user.id).map((p) => hydrateProduct(p));
  const ownOrders = orders().filter((o) => o.supplierId === user.id).sort((a, b) => compareDateDesc(a.placedAt, b.placedAt)).map(hydrateOrder);
  const ownQuotes = quotations().filter((q) => q.supplierId === user.id).sort((a, b) => compareDateDesc(a.createdAt, b.createdAt));
  const ownMessages = conversations().filter((c: any) => c.supplierId === user.id) as (SupplierConversation & { supplierId: string })[];
  const notes = notifications().filter((n) => n.userId === user.id).sort((a, b) => compareDateDesc(a.createdAt, b.createdAt));
  const delivered = ownOrders.filter((o) => o.status === "DELIVERED");
  const totalRevenue = round2(delivered.reduce((s, o) => s + (o.total || 0), 0));
  const totalOrders = ownOrders.length;
  const pendingQuotations = ownQuotes.filter((q) => q.status === "NEW").length;
  const unreadMessages = ownMessages.reduce((s, c) => s + (c.messages || []).filter((m) => m.sender === "BUYER" && !m.read).length, 0);
  const productPerformance = own
    .map((p) => {
      const pOrders = ownOrders.filter((o) => o.productId === p.id && o.status !== "CANCELLED");
      return { id: p.id, name: p.name, image: parseJson<string[]>(p.images, [])[0] ?? null, status: p.status, views: p.views || 0, orders: pOrders.length, revenue: round2(pOrders.reduce((s, o) => s + (o.total || 0), 0)) };
    })
    .sort((a, b) => b.revenue - a.revenue || b.views - a.views)
    .slice(0, 6);
  const months: { label: string; revenue: number; orders: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
    const label = d.toLocaleString("en-US", { month: "short" });
    const month = d.getMonth(); const year = d.getFullYear();
    const inMonth = ownOrders.filter((o) => { const dt = new Date(o.placedAt); return dt.getMonth() === month && dt.getFullYear() === year && o.status !== "CANCELLED"; });
    months.push({ label, revenue: round2(inMonth.filter((o) => o.status === "DELIVERED").reduce((s, o) => s + o.total, 0)), orders: inMonth.length });
  }
  const statusOrder: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
  const orderStatus = statusOrder.map((status) => ({ status, count: ownOrders.filter((o) => o.status === status).length }));
  const recentActivity: ActivityLog[] = activities().filter((a) => a.actorId === user.id || own.some((p) => p.id === a.productId)).slice(0, 8);
  return {
    metrics: {
      totalProducts: own.length,
      published: own.filter((p) => p.status === "APPROVED").length,
      pending: own.filter((p) => p.status === "PENDING").length,
      rejected: own.filter((p) => p.status === "REJECTED").length,
      drafts: own.filter((p) => p.status === "DRAFT").length,
      totalOrders,
      totalRevenue,
      pendingQuotations,
      unreadMessages,
      productsSold: ownOrders.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.quantity, 0),
      conversionRate: totalOrders > 0 && ownQuotes.length > 0 ? round2((totalOrders / ownQuotes.length) * 100) : 0,
    },
    revenueSeries: months,
    orderStatus,
    productPerformance,
    recentOrders: ownOrders.slice(0, 8),
    activities: recentActivity,
    notifications: notes.slice(0, 20).map(({ userId: _u, ...n }) => n),
  };
}

function buildBuyerOverview(user: UserRow): BuyerOverview {
  const email = user.email.toLowerCase();
  const buyerInquiries = inquiries().filter((i) => i.buyerId === user.id || (i.email || "").toLowerCase() === email).sort((a, b) => compareDateDesc(a.createdAt, b.createdAt)).map(enrichInquiry);
  const buyerQuotes = quotations().filter((q) => q.buyerId === user.id || (q.buyerEmail || "").toLowerCase() === email).sort((a, b) => compareDateDesc(a.createdAt, b.createdAt)).map(buyerQuotationView);
  const buyerOrders = orders().filter((o) => o.buyerId === user.id || (o.buyerEmail || "").toLowerCase() === email).sort((a, b) => compareDateDesc(a.placedAt, b.placedAt)).map(buyerOrder);
  const allProducts = productsRaw().filter((p) => p.status === "APPROVED").map((p) => hydrateProduct(p));
  const recommendedProducts = allProducts.sort((a, b) => b.views - a.views).slice(0, 6);
  return {
    metrics: {
      openInquiries: buyerInquiries.filter((i) => i.status === "NEW").length,
      respondedQuotes: buyerQuotes.filter((q) => q.pricing && !q.pricing.isDraft && ["PRICING_PREPARED", "SENT_TO_CUSTOMER", "FOLLOW_UP_REQUIRED"].includes(q.leadStatus || "")).length,
      activeOrders: buyerOrders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status)).length,
      totalOrders: buyerOrders.length,
      totalSpend: round2(buyerOrders.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.total, 0)),
      inTransit: buyerOrders.filter((o) => o.status === "SHIPPED").length,
    },
    recentInquiries: buyerInquiries.slice(0, 6),
    recentQuotations: buyerQuotes.slice(0, 6),
    recentOrders: buyerOrders.slice(0, 6),
    recommendedProducts,
  };
}

function buildAdminOverview(): AdminOverview {
  const allUsers = users().map(ensureUserShape);
  const cats = categories();
  const prods = productsRaw().map((p) => hydrateProduct(p, cats, allUsers));
  const quotes = quotations().sort((a, b) => compareDateDesc(a.createdAt, b.createdAt));
  const isGuestQuote = (q: QuotationRow) => q.isGuest ?? !q.buyerId;
  const pendingQuote = (q: QuotationRow) => ["NEW_REQUEST", "UNDER_REVIEW"].includes(quotationLeadStatusOf(q));
  const guestQuotes = quotes.filter(isGuestQuote);
  const registeredBuyerQuotes = quotes.filter((q) => !isGuestQuote(q));
  const pendingGuestQuoteCount = guestQuotes.filter(pendingQuote).length;
  const pendingRegisteredBuyerQuoteCount = registeredBuyerQuotes.filter(pendingQuote).length;
  const ords = orders().sort((a, b) => compareDateDesc(a.placedAt, b.placedAt));
  const inquiriesList = inquiries();
  const suppliers = allUsers.filter((u) => u.role === "SUPPLIER");
  const buyers = allUsers.filter((u) => u.role === "BUYER");
  const pending = prods.filter((p) => p.status === "PENDING").sort((a, b) => compareDateDesc(a.submittedAt, b.submittedAt));
  const pendingBuyerQuotations = quotes.filter((q) => ["NEW_REQUEST", "UNDER_REVIEW"].includes(quotationLeadStatusOf(q))).map(buyerQuotationView).slice(0, 8);
  const recentOrders = ords.slice(0, 8).map(hydrateOrder);
  const adminNotes = notifications().filter((n) => allUsers.find((u) => u.id === n.userId)?.role === "ADMIN").slice(0, 12).map(({ userId: _u, ...n }) => n);
  const statusMix = [
    { label: "Approved", value: prods.filter((p) => p.status === "APPROVED").length },
    { label: "Pending", value: prods.filter((p) => p.status === "PENDING").length },
    { label: "Rejected", value: prods.filter((p) => p.status === "REJECTED").length },
    { label: "Draft", value: prods.filter((p) => p.status === "DRAFT").length },
  ];
  const availabilityMix = [
    { label: "In stock", value: prods.filter((p) => p.availability === "IN_STOCK").length },
    { label: "Limited", value: prods.filter((p) => p.availability === "LIMITED").length },
    { label: "On request", value: prods.filter((p) => p.availability === "ON_REQUEST" || !p.availability).length },
  ];
  const monthlyActivity: { label: string; orders: number; revenue: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
    const label = d.toLocaleString("en-US", { month: "short" });
    const month = d.getMonth(); const year = d.getFullYear();
    const inMonth = ords.filter((o) => { const dt = new Date(o.placedAt); return dt.getMonth() === month && dt.getFullYear() === year; });
    monthlyActivity.push({ label, orders: inMonth.length, revenue: round2(inMonth.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.total, 0)) });
  }
  const categoryMix = cats.map((c) => {
    const cProds = prods.filter((p) => p.categoryId === c.id);
    return { id: c.id, name: c.name, slug: c.slug, total: cProds.length, approved: cProds.filter((p) => p.status === "APPROVED").length, pending: cProds.filter((p) => p.status === "PENDING").length, views: cProds.reduce((s, p) => s + (p.views || 0), 0), share: prods.length ? round2((cProds.length / prods.length) * 100) : 0 };
  }).sort((a, b) => b.total - a.total);
  const topSuppliers = suppliers.map((s) => {
    const sProducts = prods.filter((p) => p.supplierId === s.id);
    const sOrders = ords.filter((o) => o.supplierId === s.id);
    const sQuotes = quotes.filter((q) => q.supplierId === s.id);
    const profile = ensureSupplierProfile(s);
    return { id: s.id, slug: profile.slug, name: profile.companyName || s.name, contact: s.name, location: profile.location || s.city || "", country: profile.country || s.country || "", verified: Boolean(profile.verified), products: sProducts.length, approved: sProducts.filter((p) => p.status === "APPROVED").length, pending: sProducts.filter((p) => p.status === "PENDING").length, views: sProducts.reduce((sum, p) => sum + (p.views || 0), 0), orders: sOrders.length, orderValue: round2(sOrders.filter((o) => o.status !== "CANCELLED").reduce((sum, o) => sum + o.total, 0)), openQuotes: sQuotes.filter((q) => q.status === "NEW" || q.status === "RESPONDED").length };
  }).sort((a, b) => b.orderValue - a.orderValue || b.products - a.products).slice(0, 8);

  return {
    metrics: {
      pending: pending.length,
      approved: prods.filter((p) => p.status === "APPROVED").length,
      rejected: prods.filter((p) => p.status === "REJECTED").length,
      drafts: prods.filter((p) => p.status === "DRAFT").length,
      totalProducts: prods.length,
      suppliers: suppliers.length,
      verifiedSuppliers: suppliers.filter((s) => s.supplierProfile?.verified).length,
      buyers: buyers.length,
      openInquiries: inquiriesList.filter((i) => ["NEW", "OPEN"].includes(String(i.status).toUpperCase())).length,
      totalInquiries: inquiriesList.length,
      totalViews: prods.reduce((s, p) => s + (p.views || 0), 0),
      featured: prods.filter((p) => p.featured).length,
      orderCount: ords.length,
      orderValue: round2(ords.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.total, 0)),
      pendingBuyerQuotes: pendingGuestQuoteCount + pendingRegisteredBuyerQuoteCount,
      pendingGuestQuotes: pendingGuestQuoteCount,
      pendingRegisteredBuyerQuotes: pendingRegisteredBuyerQuoteCount,
      totalGuestQuotes: guestQuotes.length,
      totalRegisteredBuyerQuotes: registeredBuyerQuotes.length,
      respondedBuyerQuotes: quotes.filter((q) => q.pricing && !q.pricing.isDraft).length,
      acceptedBuyerQuotes: quotes.filter((q) => q.status === "ACCEPTED" || Boolean(q.orderId)).length,
      totalQuotations: quotes.length,
      totalOrders: ords.length,
      activeOrders: ords.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status)).length,
      activeSuppliers: suppliers.filter((s) => s.active).length,
      activeBuyers: buyers.filter((s) => s.active).length,
    },
    pending,
    pendingBuyerQuotations,
    recentOrders,
    notifications: adminNotes,
    statusMix,
    availabilityMix,
    monthlyActivity,
    categoryMix,
    topSuppliers,
    activity: activities().slice(0, 12),
  };
}
function normalizePath(path: string) {
  const raw = path.trim();
  const u = raw.startsWith("http") ? new URL(raw) : new URL(raw.startsWith("/") ? raw : `/${raw}`, "http://local");
  return { pathname: u.pathname.replace(/\/+$/, "") || "/", search: u.searchParams };
}

function bodyToObject(body: unknown): Record<string, unknown> {
  if (body == null) return {};
  if (typeof FormData !== "undefined" && body instanceof FormData) {
    const out: Record<string, unknown> = {};
    body.forEach((value, key) => {
      if (key in out) {
        const prev = out[key];
        out[key] = Array.isArray(prev) ? [...prev, String(value)] : [prev, String(value)];
      } else {
        out[key] = String(value);
      }
    });
    return out;
  }
  if (typeof body === "string") {
    try { return asObj(JSON.parse(body)); } catch { return { value: body }; }
  }
  if (typeof body === "object") return asObj(body);
  return {};
}

function parseSpecs(input: unknown): { label: string; value: string }[] {
  if (Array.isArray(input)) return input.map((x) => { const o = asObj(x); return { label: text(o.label), value: text(o.value) }; }).filter((x) => x.label || x.value);
  return parseJson<{ label: string; value: string }[]>(input, []).map((x) => ({ label: text((x as any).label), value: text((x as any).value) })).filter((x) => x.label || x.value);
}
const PLACEHOLDER_FILE = /^\[object File\]$/i;
function cleanImageList(list: unknown[]): string[] {
  return list.map((v) => text(v)).filter((v) => v && !PLACEHOLDER_FILE.test(v));
}
function parseImages(input: unknown): string[] {
  if (Array.isArray(input)) return cleanImageList(input);
  const raw = text(input);
  if (!raw) return [];
  if (raw.startsWith("[")) return cleanImageList(parseJson<unknown[]>(raw, []));
  if (/^(data:image\/|https?:\/\/|blob:|\/)/i.test(raw) && !/[\r\n]/.test(raw)) return [raw];
  return cleanImageList(raw.split(/\r?\n|,/));
}

function makePublicUserFromAuth(u: UserRow) {
  const out = publicUserWithCounts(u);
  if (out.role === "SUPPLIER" && out.supplierProfile == null) out.supplierProfile = ensureSupplierProfile(u);
  return out;
}

async function handle(pathname: string, method: Method, search: URLSearchParams, body: unknown): Promise<unknown> {
  await ensureBoot();
  const data = bodyToObject(body);
  const parts = pathname.split("/").filter(Boolean);
  const searchParams = search;
  const is = (...p: string[]) => p.length === parts.length && p.every((seg, i) => seg.startsWith(":") ? true : seg === parts[i]);
  const id = (n: number) => parts[n];

  // Auth
  if (is("auth", "login") && method === "POST") {
    const email = text(data.email).toLowerCase();
    const password = String((data as any).password ?? "");
    const role = text(data.role).toUpperCase();
    if (!email || !password) throw new ApiError("Email and password are required.", 422, { email: !email ? ["Email is required."] : [], password: !password ? ["Password is required."] : [] });
    const u = findUserByEmail(email);
    if (!u || !(await verifyPassword(password, u.passwordSalt || "", u.passwordHash || ""))) throw new ApiError("Invalid email or password.", 401);
    if (!u.active) throw new ApiError("This account is inactive.", 403);
    if (role && u.role !== role && !(role === "BUYER" && u.role === "ADMIN")) {
      // allow but prefer selected role; block only obvious mismatch for supplier workspace
      if (role === "SUPPLIER" && u.role !== "SUPPLIER") throw new ApiError("This account is not a supplier account.", 403);
      if (role === "BUYER" && u.role === "SUPPLIER") throw new ApiError("This account is a supplier account. Sign in as supplier.", 403);
    }
    ensureUserShape(u); saveUsers(users().map((x) => x.id === u.id ? u : x));
    setSession(u.id);
    const redirect = u.role === "ADMIN" ? "/admin" : u.role === "SUPPLIER" ? "/dashboard" : "/account";
    return { status: "ok", redirect, user: makePublicUserFromAuth(u) };
  }
  if (is("auth", "register") && method === "POST") {
    const role = text(data.role).toUpperCase() === "SUPPLIER" ? "SUPPLIER" : "BUYER";
    const name = text(data.name);
    const email = text(data.email).toLowerCase();
    const password = String((data as any).password ?? "");
    const company = optional(data.company);
    const country = optional(data.country) || "Canada";
    const errors: Record<string, string[]> = {};
    if (!name) errors.name = ["Full name is required."];
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = ["A valid email is required."];
    if (password.length < 8) errors.password = ["Password must be at least 8 characters."];
    if (role === "SUPPLIER" && !company) errors.company = ["Company name is required for suppliers."];
    if (findUserByEmail(email)) errors.email = ["An account with this email already exists."];
    if (Object.keys(errors).length) throw new ApiError("Please correct the highlighted fields.", 422, errors);
    const salt = randomSalt();
    const createdAt = nowIso();
    const user: UserRow = {
      id: uid(role === "SUPPLIER" ? "sup" : "buy"),
      email, name, role, company, phone: optional(data.phone), country, city: optional(data.city), bio: null, avatarUrl: null,
      active: true, createdAt, updatedAt: createdAt, passwordSalt: salt, passwordHash: await hashPassword(password, salt),
      supplierProfile: null,
    };
    if (role === "SUPPLIER") {
      ensureSupplierProfile(user);
      user.supplierProfile = { ...user.supplierProfile!, companyName: company || user.name, slug: uniqueSlug(company || user.name, new Set(users().filter((u) => u.supplierProfile?.slug).map((u) => u.supplierProfile!.slug))) };
    }
    const list = users(); list.push(user); saveUsers(list);
    if (role === "BUYER") linkQuotationsToBuyer(user, null);
    setSession(user.id);
    logActivity("USER", `${user.name} registered as ${role.toLowerCase()}.`, user.id, null);
    addNotification(user.id, { type: "SYSTEM", title: "Welcome to Hammer Industrial", body: role === "SUPPLIER" ? "Your supplier workspace is ready." : "Your buyer workspace is ready.", href: role === "SUPPLIER" ? "/dashboard" : "/account" });
    const redirect = role === "SUPPLIER" ? "/dashboard" : "/account";
    return { status: "ok", redirect, user: makePublicUserFromAuth(user) };
  }
  if (is("auth", "google") && method === "POST") throw new ApiError("Google sign-in is not configured in this local workspace. Use email and password.", 400);
  if (is("auth", "logout") && method === "POST") { clearSession(); return { status: "ok" }; }
  if (is("auth", "me") && method === "GET") { const u = currentUser(); return { user: u ? makePublicUserFromAuth(u) : null }; }

  // Public products
  if (is("products", "home") && method === "GET") {
    const cats = categories();
    const all = productsRaw();
    const visible = all.filter((p) => p.status === "APPROVED" && (findUser(p.supplierId)?.active ?? false));
    const products = visible.map((p) => hydrateProduct(p, cats)).sort((a,b)=>compareDateDesc(a.createdAt,b.createdAt)).slice(0, 8);
    return { products, categories: categoriesWithCounts().filter((c) => (c._count?.products ?? 0) > 0 || true), approvedCount: visible.length, supplierCount: users().filter((u)=>u.role==="SUPPLIER" && u.active).length, pendingCount: all.filter((p)=>p.status==="PENDING").length };
  }
  if (is("products") && method === "GET") {
    const cats = categories();
    const q = text(searchParams.get("q"));
    const category = text(searchParams.get("category"));
    const manufacturer = text(searchParams.get("manufacturer"));
    const brand = text(searchParams.get("brand"));
    const availability = text(searchParams.get("availability")).toUpperCase();
    const sort = text(searchParams.get("sort"), "featured");
    const page = Math.max(1, intValue(searchParams.get("page"), 1));
    const limit = Math.min(100, Math.max(1, intValue(searchParams.get("limit"), 24)));
    let list = productsRaw().filter((p) => p.status === "APPROVED" && (findUser(p.supplierId)?.active ?? false)).map((p) => hydrateProduct(p, cats));
    if (category) list = list.filter((p) => p.category.slug === category || p.categoryId === category);
    if (manufacturer) list = list.filter((p) => (p.manufacturer || "").toLowerCase() === manufacturer.toLowerCase());
    if (brand) list = list.filter((p) => (p.equipmentBrand || "").toLowerCase() === brand.toLowerCase());
    if (availability) list = list.filter((p) => (p.availability || "").toUpperCase() === availability);
    if (q) list = list.filter((p) => productMatchesQuery(p, q));
    if (sort === "newest") list.sort((a,b)=>compareDateDesc(a.createdAt,b.createdAt));
    else if (sort === "name") list.sort((a,b)=>a.name.localeCompare(b.name));
    else if (sort === "price-low") list.sort((a,b)=> (a.price||0)-(b.price||0));
    else if (sort === "price-high") list.sort((a,b)=> (b.price||0)-(a.price||0));
    else list.sort((a,b)=> Number(b.featured) - Number(a.featured) || b.views - a.views || compareDateDesc(a.createdAt,b.createdAt));
    const paged = paginate(list, page, limit);
    const allVisible = productsRaw().filter((p) => p.status === "APPROVED" && (findUser(p.supplierId)?.active ?? false)).map((p) => hydrateProduct(p, cats));
    const manufacturers = Array.from(new Set(allVisible.map((p) => p.manufacturer).filter(Boolean) as string[])).sort();
    const brands = Array.from(new Set(allVisible.map((p) => p.equipmentBrand).filter(Boolean) as string[])).sort();
    return { products: paged.items, total: paged.total, page: paged.page, totalPages: paged.totalPages, categories: categoriesWithCounts(), manufacturers, brands };
  }
  if (is("products", "all") && method === "GET") {
    const list = productsRaw().filter((p) => p.status === "APPROVED" && (findUser(p.supplierId)?.active ?? false)).map((p) => hydrateProduct(p)).sort((a,b)=>compareDateDesc(a.createdAt,b.createdAt));
    return { products: list, categories: categoriesWithCounts() };
  }
  if (is("products", "category", ":slug") && method === "GET") {
    const slug = id(2);
    const list = productsRaw().filter((p) => p.status === "APPROVED" && (findUser(p.supplierId)?.active ?? false)).map((p) => hydrateProduct(p)).filter((p) => p.category.slug === slug);
    return { products: list, categories: categoriesWithCounts() };
  }
  if (is("products", "supplier", "list") && method === "GET") {
    const u = requireSupplier();
    const statusFilter = text(searchParams.get("status")).toUpperCase();
    const q = text(searchParams.get("q"));
    const own = productsRaw().filter((p) => p.supplierId === u.id).map((p) => hydrateProduct(p));
    const counts = { total: own.length, approved: own.filter((p) => p.status === "APPROVED").length, pending: own.filter((p) => p.status === "PENDING").length, rejected: own.filter((p) => p.status === "REJECTED").length, drafts: own.filter((p) => p.status === "DRAFT").length };
    let list = own;
    if (statusFilter && statusFilter !== "ALL") list = list.filter((p) => p.status === statusFilter);
    if (q) list = list.filter((p) => productMatchesQuery(p, q));
    list = list.sort((a, b) => compareDateDesc(a.updatedAt, b.updatedAt));
    return {
      products: list,
      counts: { ALL: counts.total, APPROVED: counts.approved, PENDING: counts.pending, REJECTED: counts.rejected, DRAFT: counts.drafts },
    };
  }
  if (is("products", "supplier") && method === "POST") {
    const u = requireSupplier();
    const action = text(data.action).toLowerCase();
    const status: ProductStatus = action === "draft" ? "DRAFT" : "PENDING";
    const existingSlugs = new Set(productsRaw().map((p) => p.slug));
    const name = text(data.name);
    if (!name) throw new ApiError("Product name is required.", 422, { name: ["Product name is required."] });
    const categoryId = text(data.categoryId);
    if (!categoryId || !categories().some((c)=>c.id===categoryId)) throw new ApiError("Select a valid category.", 422, { categoryId: ["Category is required."] });
    const images = parseImages(data.images ?? data.existingImages);
    const specs = parseSpecs(data.specifications);
    // handle specLabel/specValue pairs from ProductForm
    const specLabels = Array.isArray(data.specLabel) ? data.specLabel : data.specLabel != null ? [data.specLabel] : [];
    const specValues = Array.isArray(data.specValue) ? data.specValue : data.specValue != null ? [data.specValue] : [];
    const pairSpecs = specLabels.map((l, i) => ({ label: text(l), value: text(specValues[i]) })).filter((s) => s.label || s.value);
    const finalSpecs = specs.length ? specs : pairSpecs;
    // ProductForm sends imageUrls and existingImages separately; also uploads are not real files
    const imageUrls = toArrayFromUnknown(data.imageUrls);
    const existingImages = parseImages(data.existingImages);
    const mergedImages = [...existingImages, ...images, ...imageUrls].filter(Boolean);
    const rec: RawProduct = {
      id: uid("prd"),
      slug: uniqueSlug(name, existingSlugs),
      name,
      summary: text(data.summary),
      description: text(data.description),
      price: round2(Math.max(0, numberValue(data.price, 0))),
      currency: "CAD",
      moq: Math.max(1, intValue(data.moq, 1)),
      leadTime: text(data.leadTime, "Contact for lead time") || "Contact for lead time",
      origin: optional(data.origin) || "Canada",
      status,
      images: JSON.stringify(mergedImages),
      specifications: JSON.stringify(finalSpecs),
      rejectionReason: null,
      views: 0,
      featured: false,
      partNumber: optional(data.partNumber) ?? undefined,
      manufacturer: optional(data.manufacturer) ?? undefined,
      equipmentBrand: optional(data.equipmentBrand) ?? undefined,
      equipmentModel: optional(data.equipmentModel) ?? undefined,
      partType: optional(data.partType) ?? undefined,
      availability: (text(data.availability, "ON_REQUEST").toUpperCase() as RawProduct["availability"]),
      submittedAt: status === "PENDING" ? nowIso() : null,
      reviewedAt: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      supplierId: u.id,
      categoryId,
    };
    const list = productsRaw(); list.unshift(rec); saveProducts(list);
    logActivity("PRODUCT", `${u.name} ${status === "PENDING" ? "submitted" : "saved"} product "${rec.name}".`, u.id, rec.id);
    if (status === "PENDING") notifyAdmins({ type: "PRODUCT", title: "Product submitted for review", body: `${rec.name} was submitted by ${u.company || u.name}.`, href: "/admin/reviews" });
    return { status: "ok", product: hydrateProduct(rec) };
  }
  if (parts.length === 3 && parts[0] === "products" && parts[1] === "supplier" && method === "GET") {
    const u = requireSupplier();
    const p = getRawProductById(id(2));
    if (!p || p.supplierId !== u.id) throw new ApiError("Product not found.", 404);
    return { product: hydrateProduct(p), categories: categories() };
  }
  if (parts.length === 3 && parts[0] === "products" && parts[1] === "supplier" && (method === "PATCH" || method === "PUT")) {
    const u = requireSupplier();
    const list = productsRaw();
    const idx = list.findIndex((p) => p.id === id(2) && p.supplierId === u.id);
    if (idx < 0) throw new ApiError("Product not found.", 404);
    const current = list[idx];
    const action = text(data.action).toLowerCase();
    const nextStatus: ProductStatus = action === "draft" ? "DRAFT" : action === "submit" ? "PENDING" : (current.status as ProductStatus);
    const specLabels = Array.isArray(data.specLabel) ? data.specLabel : data.specLabel != null ? [data.specLabel] : [];
    const specValues = Array.isArray(data.specValue) ? data.specValue : data.specValue != null ? [data.specValue] : [];
    const pairSpecs = specLabels.map((l, i) => ({ label: text(l), value: text(specValues[i]) })).filter((s) => s.label || s.value);
    const specs = parseSpecs(data.specifications);
    const imageUrls = toArrayFromUnknown(data.imageUrls);
    const existingImages = parseImages(data.existingImages);
    const images = parseImages(data.images);
    const mergedImages = [...existingImages, ...images, ...imageUrls].filter(Boolean);
    const updated: RawProduct = {
      ...current,
      name: text(data.name, current.name) || current.name,
      summary: text(data.summary, current.summary),
      description: text(data.description, current.description),
      categoryId: text(data.categoryId, current.categoryId) || current.categoryId,
      price: round2(Math.max(0, numberValue(data.price, current.price))),
      moq: Math.max(1, intValue(data.moq, current.moq)),
      leadTime: text(data.leadTime, current.leadTime) || current.leadTime,
      origin: optional(data.origin) ?? current.origin ?? null,
      images: JSON.stringify(mergedImages.length ? mergedImages : parseJson<string[]>(current.images, [])),
      specifications: JSON.stringify((pairSpecs.length ? pairSpecs : specs.length ? specs : parseJson(current.specifications, []))),
      partNumber: optional(data.partNumber) ?? undefined,
      manufacturer: optional(data.manufacturer) ?? undefined,
      equipmentBrand: optional(data.equipmentBrand) ?? undefined,
      equipmentModel: optional(data.equipmentModel) ?? undefined,
      partType: optional(data.partType) ?? undefined,
      availability: (text(data.availability, current.availability || "ON_REQUEST").toUpperCase() as RawProduct["availability"]),
      status: nextStatus,
      submittedAt: nextStatus === "PENDING" ? nowIso() : current.submittedAt,
      reviewedAt: nextStatus === "PENDING" ? null : current.reviewedAt,
      rejectionReason: nextStatus === "PENDING" ? null : current.rejectionReason,
      updatedAt: nowIso(),
    };
    if (!categories().some((c)=>c.id===updated.categoryId)) throw new ApiError("Select a valid category.", 422, { categoryId: ["Category is required."] });
    list[idx] = updated; saveProducts(list);
    if (nextStatus === "PENDING") notifyAdmins({ type: "PRODUCT", title: "Product update submitted", body: `${updated.name} was submitted for review.`, href: "/admin/reviews" });
    return { status: "ok", product: hydrateProduct(updated) };
  }
  if (parts.length === 4 && parts[0] === "products" && parts[1] === "supplier" && parts[3] === "submit" && method === "POST") {
    const u = requireSupplier();
    const list = productsRaw();
    const idx = list.findIndex((p) => p.id === id(2) && p.supplierId === u.id);
    if (idx < 0) throw new ApiError("Product not found.", 404);
    list[idx] = { ...list[idx], status: "PENDING", submittedAt: nowIso(), reviewedAt: null, rejectionReason: null, updatedAt: nowIso() };
    saveProducts(list);
    notifyAdmins({ type: "PRODUCT", title: "Product submitted for review", body: `${list[idx].name} is awaiting review.`, href: "/admin/reviews" });
    return { status: "ok", product: hydrateProduct(list[idx]) };
  }
  if (parts.length === 3 && parts[0] === "products" && parts[1] === "supplier" && method === "DELETE") {
    const u = requireSupplier();
    const list = productsRaw();
    const idx = list.findIndex((p) => p.id === id(2) && p.supplierId === u.id);
    if (idx < 0) throw new ApiError("Product not found.", 404);
    const [removed] = list.splice(idx, 1);
    saveProducts(list);
    logActivity("PRODUCT", `${u.name} deleted product "${removed.name}".`, u.id, removed.id);
    return { status: "ok" };
  }

  // Generic product fetch by slug/id (public/authorized)
  if (parts.length === 2 && parts[0] === "products" && method === "GET") {
    const token = id(1);
    const p = getRawProductBySlug(token) || getRawProductById(token);
    if (!p) throw new ApiError("Product not found.", 404);
    const viewer = optionalUser();
    if (!canSeeProduct(p, viewer)) throw new ApiError("Product not found.", 404);
    // increment views only for public approved product views
    if (p.status === "APPROVED") { const list = productsRaw(); const idx = list.findIndex((x)=>x.id===p.id); if (idx>=0) { list[idx] = { ...list[idx], views: (list[idx].views || 0) + 1 }; saveProducts(list); p.views = list[idx].views; } }
    const cats = categories();
    const hydrated = hydrateProduct(p, cats);
    const related = productsRaw().filter((x) => x.id !== p.id && x.categoryId === p.categoryId && x.status === "APPROVED" && (findUser(x.supplierId)?.active ?? false)).slice(0, 8).map((x) => hydrateProduct(x, cats));
    const productDetail = { ...hydrated, reviews: [], _count: { reviews: 0, orderItems: orders().filter((o) => o.productId === p.id).length } };
    return { product: productDetail, related, relatedInCategory: related };
  }
  // Suppliers
  if (is("suppliers") && method === "GET") {
    const list = users().filter((u) => u.role === "SUPPLIER" && u.active).map((u) => { ensureSupplierProfile(u); return u; }).map((u) => {
      const profile = u.supplierProfile!;
      const sProducts = productsRaw().filter((p) => p.supplierId === u.id && p.status === "APPROVED").map((p) => ({ id: p.id }));
      return { ...profile, user: { products: sProducts } };
    }).sort((a,b)=>a.companyName.localeCompare(b.companyName));
    return { suppliers: list };
  }
  if (parts.length === 2 && parts[0] === "suppliers" && method === "GET") {
    const slug = id(1);
    const u = users().find((x) => x.role === "SUPPLIER" && (x.supplierProfile?.slug === slug || slugify(x.company || x.name) === slug));
    if (!u) throw new ApiError("Supplier not found.", 404);
    ensureSupplierProfile(u);
    const visible = productsRaw().filter((p) => p.supplierId === u.id && p.status === "APPROVED").map((p) => hydrateProduct(p)).sort((a,b)=>compareDateDesc(a.createdAt,b.createdAt));
    return { supplier: { ...u.supplierProfile!, user: { products: visible } } };
  }

  // Quotation requests (guest or signed-in buyer)
  if (is("quotations") && method === "POST") {
    const actor = optionalUser();
    const name = text(data.name);
    const email = text(data.email).toLowerCase();
    const phone = text(data.phone);
    const company = optional(data.company);
    const country = text(data.country);
    const message = text(data.message);
    const submissionId = text(data.submissionId);
    const errors: Record<string, string[]> = {};
    if (!name) errors.name = ["Full name is required."];
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = ["Enter a valid email address."];
    const phoneDigits = phone.replace(/[^\d]/g, "");
    if (!phone || phoneDigits.length < 7 || phoneDigits.length > 15) errors.phone = ["Enter a valid WhatsApp / contact number with country code."];
    if (!country || country.length < 2) errors.country = ["Enter your country or location."];
    const items = buildQuotationItems(data.items);
    if (!items.length && !message) errors.items = ["Add at least one product or describe what you need."];
    if (Object.keys(errors).length) throw new ApiError("Please correct the highlighted fields.", 422, errors);

    const finalItems: QuotationItem[] = items.length ? items : [{
      id: uid("qitem"),
      productId: optional(data.productId),
      name: text(data.productName, text(data.partNumber) ? `Sourcing request: ${text(data.partNumber)}` : "General sourcing request") || "General sourcing request",
      slug: null,
      partNumber: optional(data.partNumber),
      manufacturer: null,
      model: null,
      quantity: 1,
      specifications: [],
      image: null,
      note: message || null,
    }];

    const existingQuotes = quotations();
    if (submissionId) {
      const dup = existingQuotes.find((q) => q.submissionId === submissionId);
      if (dup) {
        return {
          status: "ok",
          reference: dup.reference,
          duplicate: true,
          quotation: { id: dup.id, reference: dup.reference, createdAt: dup.createdAt, itemCount: quotationItemsOf(dup).length, totalQuantity: quotationItemSubtotal(dup) },
        };
      }
    }
    const signature = finalItems.map((item) => `${item.productId || item.partNumber || item.name}:${item.quantity}`).sort().join("|");
    const recentDuplicate = existingQuotes.find((q) => {
      if ((q.buyerEmail || "").toLowerCase() !== email) return false;
      const age = Date.now() - new Date(q.createdAt).getTime();
      if (age < 0 || age > 20000) return false;
      const other = quotationItemsOf(q).map((item) => `${item.productId || item.partNumber || item.name}:${item.quantity}`).sort().join("|");
      return other === signature;
    });
    if (recentDuplicate) {
      return {
        status: "ok",
        reference: recentDuplicate.reference,
        duplicate: true,
        quotation: { id: recentDuplicate.id, reference: recentDuplicate.reference, createdAt: recentDuplicate.createdAt, itemCount: quotationItemsOf(recentDuplicate).length, totalQuantity: quotationItemSubtotal(recentDuplicate) },
      };
    }

    const buyer = actor?.role === "BUYER" ? actor : null;
    const now = nowIso();
    const totalQuantity = finalItems.reduce((sum, item) => sum + Math.max(1, item.quantity), 0);
    const q: QuotationRow = {
      id: uid("qt"),
      reference: `Q-${new Date().getFullYear()}-${String(quotations().length + 101).padStart(4, "0")}`,
      productId: finalItems.length === 1 ? finalItems[0].productId ?? null : null,
      productName: finalItems.length === 1 ? finalItems[0].name : `${finalItems[0].name} + ${finalItems.length - 1} more`,
      partNumber: finalItems[0]?.partNumber ?? null,
      buyerName: name,
      buyerCompany: company || "",
      buyerEmail: email,
      buyerPhone: phone,
      quantity: totalQuantity,
      message: message || "Quotation request",
      deliveryLocation: country,
      country,
      requiredBy: optional(data.timeline),
      status: "NEW",
      leadStatus: "NEW_REQUEST",
      isGuest: !buyer,
      createdAt: now,
      respondedAt: null,
      quotedPrice: null,
      quotedLeadTime: null,
      quotedAvailability: null,
      validUntil: null,
      responseMessage: null,
      notes: message || null,
      internalNotes: null,
      supplierId: "",
      buyerId: buyer?.id ?? null,
      inquiryId: null,
      quotedDelivery: null,
      quotedBy: null,
      adminDecision: null,
      adminDecisionAt: null,
      rejectionReason: null,
      orderId: null,
      productSlug: finalItems[0]?.slug ?? null,
      items: finalItems,
      pricing: null,
      followUpAt: null,
      expiresAt: null,
      whatsAppOpenedAt: null,
      whatsAppSentAt: null,
      emailPreparedAt: null,
      emailSentAt: null,
      sentAt: null,
      sentVia: null,
      submissionId: submissionId || null,
      linkedBuyerAt: null,
      linkedBy: null,
    };
    existingQuotes.unshift(q);
    saveQuotations(existingQuotes);
    notifyAdmins({
      type: "QUOTATION",
      title: buyer ? "New buyer quotation request" : "New guest quotation request",
      body: `${name}${company ? ` (${company})` : ""} requested ${finalItems.length} item${finalItems.length === 1 ? "" : "s"} — ${q.reference}.`,
      href: buyer ? "/admin/registered-buyers-quotations" : "/admin/lead-quotation",
    });
    if (buyer) {
      addNotification(buyer.id, { type: "QUOTATION", title: "Quotation request received", body: `${q.reference} for ${q.productName} is now with our team.`, href: "/account/quotations" });
    }
    logActivity("QUOTATION", `Quotation request ${q.reference} submitted by ${name}${buyer ? "" : " (guest)"}.`, buyer?.id ?? null, finalItems[0]?.productId ?? null);
    return {
      status: "ok",
      reference: q.reference,
      quotation: { id: q.id, reference: q.reference, createdAt: q.createdAt, itemCount: finalItems.length, totalQuantity },
    };
  }

  // Inquiries / quote requests
  if (is("inquiries") && method === "POST") {
    const actor = optionalUser();
    const productIdRaw = text(data.productId);
    const isGeneralQuote = productIdRaw === "general-quote";
    const isContact = productIdRaw === "general-contact";
    const isCareers = productIdRaw === "careers";
    const product = productIdRaw && !isGeneralQuote && !isContact && !isCareers ? getRawProductById(productIdRaw) : null;
    const name = text(data.name);
    const email = text(data.email).toLowerCase();
    const message = text(data.message || data.productNote || data.notes);
    const errors: Record<string,string[]> = {};
    if (!name) errors.name = ["Name is required."];
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = ["Valid email is required."];
    if (!message && !isCareers) errors.message = ["Message is required."];
    if (Object.keys(errors).length) throw new ApiError("Please correct the highlighted fields.", 422, errors);

    const now = nowIso();
    const supplierId = product?.supplierId || (text(data.supplierId) && findUser(text(data.supplierId))?.role === "SUPPLIER" ? text(data.supplierId) : "");
    const inquiry: Inquiry = {
      id: uid("inq"),
      productId: product?.id || productIdRaw || "general-quote",
      buyerId: actor?.role === "BUYER" ? actor.id : "",
      supplierId,
      name,
      email,
      company: optional(data.company),
      quantity: Math.max(1, intValue(data.quantity, 1)),
      message: message || (isCareers ? "Career application" : "Quote request"),
      attachmentName: optional(data.attachmentName) || optional((data as any).attachment?.name),
      partNumber: optional(data.partNumber) ?? product?.partNumber ?? null,
      phone: optional(data.phone),
      deliveryLocation: optional(data.deliveryLocation),
      timeline: optional(data.timeline),
      partPreference: optional(data.partPreference),
      shippingMethod: optional(data.shippingMethod),
      productNote: optional(data.productNote),
      requestNotes: optional(data.requestNotes),
      quoteRef: optional(data.quoteRef),
      status: "NEW",
      createdAt: now,
    };
    const all = inquiries(); all.unshift(inquiry); saveInquiries(all);

    // Store as quotation too for admin/buyer/supplier quote workflows, except contact/careers.
    let quotation: QuotationRow | null = null;
    if (!isContact && !isCareers) {
      const q: QuotationRow = {
        id: uid("qt"),
        reference: `Q-${new Date().getFullYear()}-${String(quotations().length + 101).padStart(4, "0")}`,
        productId: product?.id || (isGeneralQuote ? "general-quote" : null),
        productName: product?.name || text(data.productName, isGeneralQuote ? "General sourcing request" : "Product inquiry"),
        partNumber: optional(data.partNumber) ?? product?.partNumber ?? null,
        buyerName: name,
        buyerCompany: text(data.company, "Individual buyer") || "Individual buyer",
        buyerEmail: email,
        buyerPhone: optional(data.phone),
        quantity: Math.max(1, intValue(data.quantity, 1)),
        message: message || "Quote request",
        deliveryLocation: optional(data.deliveryLocation),
        requiredBy: optional(data.timeline),
        status: "NEW",
        createdAt: now,
        respondedAt: null,
        quotedPrice: null,
        quotedLeadTime: null,
        quotedAvailability: null,
        validUntil: null,
        responseMessage: null,
        notes: optional(data.requestNotes),
        supplierId,
        buyerId: actor?.role === "BUYER" ? actor.id : null,
        inquiryId: inquiry.id,
        quotedDelivery: null,
        quotedBy: null,
        adminDecision: null,
        adminDecisionAt: null,
        rejectionReason: null,
        orderId: null,
        productSlug: product?.slug ?? null,
      };
      const qs = quotations(); qs.unshift(q); saveQuotations(qs);
      quotation = q;
      if (supplierId) {
        addNotification(supplierId, { type: "QUOTATION", title: "New quotation request", body: `${q.buyerCompany} requested a quote for ${q.productName}.`, href: "/dashboard/quotations" });
        upsertConversationForQuotation(q, supplierId, q.message, null);
      }
      notifyAdmins({ type: "QUOTATION", title: "New buyer quotation", body: `${q.buyerCompany} requested ${q.productName}.`, href: actor?.role === "BUYER" ? "/admin/registered-buyers-quotations" : "/admin/lead-quotation" });
      logActivity("QUOTATION", `Quotation ${q.reference} created for ${q.productName}.`, actor?.id ?? null, product?.id ?? null);
    } else {
      notifyAdmins({ type: "MESSAGE", title: isCareers ? "Career application received" : "Contact message received", body: `${name} sent a ${isCareers ? "career application" : "contact message"}.`, href: "/admin" });
      logActivity("MESSAGE", `${name} submitted a ${isCareers ? "career application" : "contact message"}.`, actor?.id ?? null, null);
    }

    return { status: "ok", message: isContact ? "Message received. We will get back to you soon." : isCareers ? "Application received." : "Your quote request has been sent.", inquiry: enrichInquiry(inquiry), quotation: quotation ? buyerQuotationView(quotation) : null };
  }
  if (is("inquiries", "buyer") && method === "GET") {
    const u = requireBuyer();
    const email = u.email.toLowerCase();
    return { inquiries: inquiries().filter((i) => i.buyerId === u.id || (i.email || "").toLowerCase() === email).map(enrichInquiry).sort((a,b)=>compareDateDesc(a.createdAt,b.createdAt)) };
  }
  if (is("inquiries", "supplier") && method === "GET") {
    const u = requireSupplier();
    return { inquiries: inquiries().filter((i) => i.supplierId === u.id).map(enrichInquiry).sort((a,b)=>compareDateDesc(a.createdAt,b.createdAt)) };
  }
  if (parts.length === 3 && parts[0] === "inquiries" && method === "PATCH") {
    const u = requireUser();
    const list = inquiries();
    const idx = list.findIndex((i) => i.id === id(1));
    if (idx < 0) throw new ApiError("Inquiry not found.", 404);
    const row = list[idx];
    const allowed = u.role === "ADMIN" || (u.role === "SUPPLIER" && row.supplierId === u.id) || (u.role === "BUYER" && (row.buyerId === u.id || (row.email || "").toLowerCase() === u.email.toLowerCase()));
    if (!allowed) throw new ApiError("Forbidden.", 403);
    const status = text(data.status).toUpperCase();
    list[idx] = { ...row, status: status || row.status };
    saveInquiries(list);
    return { status: "ok", inquiry: enrichInquiry(list[idx]) };
  }
  // Buyer workspace
  if (is("buyer", "overview") && method === "GET") return buildBuyerOverview(requireBuyer());
  if (is("buyer", "nav") && method === "GET") {
    const u = requireBuyer();
    const o = buildBuyerOverview(u);
    return { openInquiries: o.metrics.openInquiries, quotesReady: o.metrics.respondedQuotes, activeOrders: o.metrics.activeOrders } satisfies BuyerNavCounts;
  }
  if (is("buyer", "quotations") && method === "GET") {
    const u = requireBuyer();
    const email = u.email.toLowerCase();
    const rows = quotations().filter((q) => q.buyerId === u.id || (q.buyerEmail || "").toLowerCase() === email).sort((a,b)=>compareDateDesc(a.createdAt,b.createdAt)).map(buyerQuotationView);
    return { quotations: rows };
  }
  if (parts.length === 4 && parts[0] === "buyer" && parts[1] === "quotations" && parts[3] === "status" && method === "PATCH") {
    const u = requireBuyer();
    const email = u.email.toLowerCase();
    const list = quotations();
    const idx = list.findIndex((q) => q.id === id(2) && (q.buyerId === u.id || (q.buyerEmail || "").toLowerCase() === email));
    if (idx < 0) throw new ApiError("Quotation not found.", 404);
    const q = list[idx];
    const status = text(data.status).toUpperCase();
    if (!["ACCEPTED", "DECLINED"].includes(status)) throw new ApiError("Choose accepted or declined.", 422, { status: ["Select a valid response."] });
    if (q.status === "ACCEPTED") {
      const existingOrder = (q.orderId ? orders().find((o) => o.id === q.orderId) : null) ?? orders().find((o) => o.quotationId === q.id) ?? null;
      return {
        quotation: buyerQuotationView(q),
        order: existingOrder ? buyerOrder(existingOrder) : null,
        message: existingOrder ? `Order ${existingOrder.orderNumber} has already been created from this quotation.` : "This quotation has already been accepted.",
      };
    }
    if (q.status === "EXPIRED") throw new ApiError("This quotation has expired.", 400);
    if (q.status !== "RESPONDED" || !q.pricing || q.pricing.isDraft) {
      throw new ApiError("Only quotations with pricing prepared by our team can be accepted or declined.", 400);
    }
    const now = nowIso();
    if (!q.buyerId) q.buyerId = u.id;
    if (q.isGuest !== false) q.isGuest = false;
    q.status = status as QuotationStatus;
    q.respondedAt = q.respondedAt || now;
    if (status === "ACCEPTED") {
      const order = buildOrderFromQuotation(q, u.id);
      q.leadStatus = "CLOSED";
      saveQuotations(quotations().map((row) => (row.id === q.id ? q : row)));
      syncInquiryStatusForQuotation(q, "REPLIED");
      return { quotation: buyerQuotationView(q), order: buyerOrder(order), message: `Order ${order.orderNumber} has been created from this quotation.` };
    }
    q.leadStatus = "CLOSED";
    list[idx] = q;
    saveQuotations(list);
    syncInquiryStatusForQuotation(q, "CLOSED");
    if (q.supplierId) addNotification(q.supplierId, { type: "QUOTATION", title: "Quotation declined", body: `${q.buyerCompany || q.buyerName} declined quotation ${q.reference}.`, href: "/dashboard/quotations" });
    notifyAdmins({ type: "QUOTATION", title: "Quotation declined", body: `${q.reference} was declined by the buyer.`, href: q.isGuest ? "/admin/lead-quotation" : "/admin/registered-buyers-quotations" });
    logActivity("QUOTATION", `Quotation ${q.reference} was declined by ${u.name}.`, u.id, q.productId || null);
    return { quotation: buyerQuotationView(q), message: "Quotation declined. Our team has been notified." };
  }
  if (is("buyer", "orders") && method === "GET") {
    const u = requireBuyer();
    const email = u.email.toLowerCase();
    return { orders: orders().filter((o) => o.buyerId === u.id || (o.buyerEmail || "").toLowerCase() === email).sort((a,b)=>compareDateDesc(a.placedAt,b.placedAt)).map(buyerOrder) };
  }
  if (parts.length === 3 && parts[0] === "buyer" && parts[1] === "orders" && method === "GET") {
    const u = requireBuyer();
    const email = u.email.toLowerCase();
    const row = orders().find((o) => o.id === id(2) && (o.buyerId === u.id || (o.buyerEmail || "").toLowerCase() === email));
    if (!row) throw new ApiError("Order not found.", 404);
    return { order: buyerOrder(row) };
  }
  if (is("account", "profile") && (method === "PATCH" || method === "PUT")) {
    const u = requireUser();
    const list = users();
    const idx = list.findIndex((x) => x.id === u.id);
    if (idx < 0) throw new ApiError("User not found.", 404);
    const row = list[idx];
    row.name = text(data.name, row.name) || row.name;
    row.company = optional(data.company);
    row.phone = optional(data.phone);
    row.country = optional(data.country);
    row.city = optional(data.city);
    row.bio = optional(data.bio);
    row.avatarUrl = optional(data.avatarUrl);
    if (row.role === "SUPPLIER") {
      ensureSupplierProfile(row);
      const p = row.supplierProfile!;
      p.companyName = text(data.companyName, row.company || p.companyName) || p.companyName;
      p.tagline = text(data.tagline, p.tagline);
      p.description = text(data.description, p.description);
      p.location = text(data.location, p.location);
      p.country = text(data.country, p.country) || p.country;
      p.website = optional(data.website);
      p.phone = optional(data.phone) ?? p.phone ?? null;
      p.contactName = optional(data.contactName) ?? row.name;
      p.address = optional(data.address);
      p.businessType = optional(data.businessType);
      p.employees = optional(data.employees);
      p.certifications = optional(data.certifications);
      p.logoUrl = optional(data.logoUrl);
      p.heroImageUrl = optional(data.heroImageUrl);
      p.updatedAt = nowIso();
      row.company = p.companyName;
    }
    row.updatedAt = nowIso();
    list[idx] = row; saveUsers(list);
    return { status: "ok", message: "Profile updated.", user: makePublicUserFromAuth(row) };
  }
  if (is("account", "password") && (method === "POST" || method === "PUT")) {
    const u = requireUser();
    const currentPassword = String((data as any).currentPassword ?? "");
    const newPassword = String((data as any).newPassword ?? "");
    if (newPassword.length < 8) throw new ApiError("New password must be at least 8 characters.", 422, { newPassword: ["New password must be at least 8 characters."] });
    if (!(await verifyPassword(currentPassword, u.passwordSalt, u.passwordHash))) throw new ApiError("Current password is incorrect.", 422, { currentPassword: ["Current password is incorrect."] });
    const list = users(); const idx = list.findIndex((x)=>x.id===u.id);
    const salt = randomSalt();
    list[idx].passwordSalt = salt; list[idx].passwordHash = await hashPassword(newPassword, salt); list[idx].updatedAt = nowIso();
    saveUsers(list);
    return { status: "ok", message: "Password updated." };
  }
  if (is("account", "supplier-profile") && (method === "PUT" || method === "PATCH")) {
    const u = requireSupplier();
    const list = users();
    const idx = list.findIndex((x) => x.id === u.id);
    if (idx < 0) throw new ApiError("User not found.", 404);
    const row = list[idx];
    const profile = ensureSupplierProfile(row);
    const errors: Record<string, string[]> = {};
    const companyName = text(data.companyName, profile.companyName) || profile.companyName;
    const tagline = text(data.tagline, profile.tagline);
    const description = text(data.description, profile.description);
    const location = text(data.location, profile.location);
    const country = text(data.country, profile.country) || "Canada";
    if (!companyName) errors.companyName = ["Company name is required."];
    if (!tagline) errors.tagline = ["Tagline is required."];
    if (!description) errors.description = ["Description is required."];
    if (!location) errors.location = ["Location is required."];
    const foundedRaw = text(data.foundedYear);
    let foundedYear = profile.foundedYear;
    if (foundedRaw) {
      const year = intValue(foundedRaw, 0);
      if (year < 1800 || year > 2100) errors.foundedYear = ["Enter a year between 1800 and 2100."];
      else foundedYear = year;
    } else if (data.foundedYear !== undefined) {
      foundedYear = null;
    }
    if (Object.keys(errors).length) throw new ApiError("Please correct the highlighted fields.", 422, errors);
    profile.companyName = companyName;
    profile.tagline = tagline;
    profile.description = description;
    profile.location = location;
    profile.country = country;
    profile.businessType = optional(data.businessType);
    profile.employees = optional(data.employees);
    profile.foundedYear = foundedYear;
    profile.specialties = optional(data.specialties);
    profile.certifications = optional(data.certifications);
    profile.contactName = optional(data.contactName) ?? row.name;
    profile.phone = optional(data.phone);
    profile.address = optional(data.address);
    profile.website = optional(data.website);
    profile.logoUrl = optional(data.logoUrl);
    profile.heroImageUrl = optional(data.heroImageUrl);
    profile.updatedAt = nowIso();
    row.supplierProfile = profile;
    row.company = companyName;
    row.phone = profile.phone ?? row.phone;
    row.country = country;
    row.city = optional(data.city) ?? row.city;
    row.updatedAt = nowIso();
    list[idx] = row;
    saveUsers(list);
    logActivity("USER", `${row.name} updated the store profile for ${companyName}.`, row.id, null);
    return { status: "ok", message: "Store profile saved.", profile };
  }

  // Supplier product create/update/delete/submit via canonical product routes
  if (is("products") && method === "POST") {
    const u = requireSupplier();
    const rec = createSupplierProduct(u, data);
    return { status: "ok", product: hydrateProduct(rec) };
  }
  if (parts.length === 3 && parts[0] === "products" && parts[2] === "submit" && method === "POST") {
    const u = requireSupplier();
    const list = productsRaw();
    const idx = list.findIndex((p) => p.id === id(1) && p.supplierId === u.id);
    if (idx < 0) throw new ApiError("Product not found.", 404);
    const current = list[idx];
    if (current.status === "APPROVED") throw new ApiError("Approved products are already published.", 400);
    const errors: Record<string, string[]> = {};
    if (!current.name) errors.name = ["Product name is required."];
    if (!current.categoryId || !categories().some((c) => c.id === current.categoryId)) errors.categoryId = ["Select a valid category."];
    if (!current.summary) errors.summary = ["Short summary is required."];
    if (!current.description) errors.description = ["Full description is required."];
    if (!current.price || current.price <= 0) errors.price = ["Enter a valid price."];
    if (Object.keys(errors).length) throw new ApiError("Please complete the listing before submitting.", 422, errors);
    const updated: RawProduct = { ...current, status: "PENDING", submittedAt: nowIso(), reviewedAt: null, rejectionReason: null, updatedAt: nowIso() };
    list[idx] = updated;
    saveProducts(list);
    notifyAdmins({ type: "PRODUCT", title: "Product submitted for review", body: `${updated.name} is awaiting review.`, href: "/admin/supplier-quotations" });
    logActivity("PRODUCT", `${u.name} submitted product "${updated.name}" for review.`, u.id, updated.id);
    return { status: "ok", product: hydrateProduct(updated) };
  }
  if (parts.length === 2 && parts[0] === "products" && (method === "PUT" || method === "PATCH")) {
    const u = requireSupplier();
    const updated = updateSupplierProduct(u, id(1), data);
    return { status: "ok", product: hydrateProduct(updated) };
  }
  if (parts.length === 2 && parts[0] === "products" && method === "DELETE") {
    const u = requireSupplier();
    const list = productsRaw();
    const idx = list.findIndex((p) => p.id === id(1) && p.supplierId === u.id);
    if (idx < 0) throw new ApiError("Product not found.", 404);
    const [removed] = list.splice(idx, 1);
    saveProducts(list);
    logActivity("PRODUCT", `${u.name} deleted product "${removed.name}".`, u.id, removed.id);
    return { status: "ok" };
  }

  // Supplier workspace
  if (is("dashboard", "overview") && method === "GET") {
    return buildSupplierOverview(requireSupplier());
  }
  if (is("dashboard", "nav") && method === "GET") {
    const u = requireSupplier();
    const own = productsRaw().filter((p) => p.supplierId === u.id);
    const ownOrders = orders().filter((o) => o.supplierId === u.id);
    const ownQuotes = quotations().filter((q) => q.supplierId === u.id);
    const ownChats = conversations().filter((c: any) => c.supplierId === u.id) as (SupplierConversation & { supplierId: string })[];
    return {
      pendingProducts: own.filter((p) => p.status === "PENDING").length,
      rejectedProducts: own.filter((p) => p.status === "REJECTED").length,
      activeOrders: ownOrders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status)).length,
      pendingQuotations: ownQuotes.filter((q) => q.status === "NEW").length,
      unreadMessages: ownChats.reduce((sum, c) => sum + (c.messages || []).filter((m) => m.sender === "BUYER" && !m.read).length, 0),
    };
  }
  if (is("dashboard", "orders") && method === "GET") {
    const u = requireSupplier();
    const statusFilter = text(searchParams.get("status"), "ALL").toUpperCase();
    const q = text(searchParams.get("q")).toLowerCase();
    const own = orders().filter((o) => o.supplierId === u.id).sort((a, b) => compareDateDesc(a.placedAt, b.placedAt));
    const counts: Record<string, number> = { ALL: own.length, PENDING: 0, CONFIRMED: 0, PROCESSING: 0, SHIPPED: 0, DELIVERED: 0, CANCELLED: 0 };
    own.forEach((o) => { counts[o.status] = (counts[o.status] ?? 0) + 1; });
    let list = own;
    if (statusFilter && statusFilter !== "ALL") list = list.filter((o) => o.status === statusFilter);
    if (q) list = list.filter((o) => [o.orderNumber, o.productName, o.buyerName, o.buyerCompany, o.buyerEmail, o.partNumber].some((v) => (v ?? "").toLowerCase().includes(q)));
    const summary = {
      total: own.length,
      revenue: round2(own.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + (o.total || 0), 0)),
      open: own.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status)).length,
    };
    return { orders: list.map(hydrateOrder), counts, summary };
  }
  if (parts.length === 3 && parts[0] === "dashboard" && parts[1] === "orders" && method === "GET") {
    const u = requireSupplier();
    const row = orders().find((o) => o.id === id(2) && o.supplierId === u.id);
    if (!row) throw new ApiError("Order not found.", 404);
    return { order: hydrateOrder(row) };
  }
  if (parts.length === 4 && parts[0] === "dashboard" && parts[1] === "orders" && parts[3] === "status" && method === "PATCH") {
    const u = requireSupplier();
    const list = orders();
    const idx = list.findIndex((o) => o.id === id(2) && o.supplierId === u.id);
    if (idx < 0) throw new ApiError("Order not found.", 404);
    const current = list[idx];
    const next = text(data.status).toUpperCase() as OrderStatus;
    if (!ORDER_STATUS_VALUES.includes(next)) throw new ApiError("Select a valid order status.", 422, { status: ["Select a valid order status."] });
    const allowed = ORDER_TRANSITIONS[current.status] || [];
    if (!allowed.includes(next)) throw new ApiError(`An order that is ${current.status.toLowerCase()} cannot be moved to ${next.toLowerCase()}.`, 400);
    const now = nowIso();
    const note = optional(data.note);
    const tracking = optional(data.trackingNumber) ?? current.trackingNumber ?? null;
    const carrier = optional(data.carrier) ?? current.carrier ?? null;
    const showTracking = next === "SHIPPED" || next === "DELIVERED";
    const updated: SupplierOrder = {
      ...current,
      status: next,
      trackingNumber: showTracking ? tracking : current.trackingNumber ?? null,
      carrier: showTracking ? carrier : current.carrier ?? null,
      deliveredAt: next === "DELIVERED" ? now : next === "PENDING" ? null : current.deliveredAt ?? null,
      events: [...(current.events || []), {
        id: uid("evt"),
        label: next === "PENDING" ? "Order reopened" : ORDER_STATUS_LABELS[next],
        at: now,
        ...(note ? { note } : {}),
      }],
      notes: current.notes ?? null,
    };
    list[idx] = updated;
    saveOrders(list);
    const buyer = updated.buyerId ? findUser(updated.buyerId) : findUserByEmail(updated.buyerEmail);
    if (buyer) addNotification(buyer.id, { type: "ORDER", title: `Order ${updated.orderNumber} updated`, body: `Your order is now ${next.toLowerCase()}.`, href: "/account/orders" });
    logActivity("ORDER", `${u.name} moved order ${updated.orderNumber} to ${next}.`, u.id, updated.productId || null);
    return { order: hydrateOrder(updated), message: `Order marked ${next.toLowerCase()}.` };
  }
  if (is("dashboard", "quotations") && method === "GET") {
    const u = requireSupplier();
    const statusFilter = text(searchParams.get("status"), "ALL").toUpperCase();
    const all = quotations().filter((q) => q.supplierId === u.id).sort((a, b) => compareDateDesc(a.createdAt, b.createdAt));
    const counts: Record<string, number> = { ALL: all.length, NEW: 0, RESPONDED: 0, ACCEPTED: 0, DECLINED: 0, EXPIRED: 0 };
    all.forEach((q) => { counts[q.status] = (counts[q.status] ?? 0) + 1; });
    const list = statusFilter && statusFilter !== "ALL" ? all.filter((q) => q.status === statusFilter) : all;
    return { quotations: list.map((q) => ({ ...q, ...quotationProductMeta(q) })), counts };
  }
  if (parts.length === 4 && parts[0] === "dashboard" && parts[1] === "quotations" && parts[3] === "respond" && method === "POST") {
    const u = requireSupplier();
    const list = quotations();
    const idx = list.findIndex((q) => q.id === id(2) && q.supplierId === u.id);
    if (idx < 0) throw new ApiError("Quotation not found.", 404);
    const q = list[idx];
    if (q.status !== "NEW" && q.status !== "RESPONDED") throw new ApiError("This quotation can no longer be updated.", 400);
    const errors: Record<string, string[]> = {};
    const price = numberValue(data.quotedPrice, 0);
    if (!text(data.quotedPrice) || price <= 0) errors.quotedPrice = ["Enter a valid unit price."];
    const leadTime = text(data.quotedLeadTime);
    if (!leadTime) errors.quotedLeadTime = ["Lead time is required."];
    if (Object.keys(errors).length) throw new ApiError("Please correct the highlighted fields.", 422, errors);
    const now = nowIso();
    q.quotedPrice = round2(price);
    q.quotedLeadTime = leadTime;
    q.quotedAvailability = text(data.quotedAvailability, "Available on request") || "Available on request";
    q.quotedDelivery = data.quotedDelivery !== undefined ? optional(data.quotedDelivery) : q.quotedDelivery ?? null;
    q.validUntil = data.validUntil !== undefined ? optional(data.validUntil) : q.validUntil ?? null;
    q.responseMessage = optional(data.responseMessage);
    q.status = "RESPONDED";
    q.respondedAt = now;
    q.quotedBy = "SUPPLIER";
    q.adminDecision = null;
    q.adminDecisionAt = null;
    q.rejectionReason = null;
    list[idx] = q;
    saveQuotations(list);
    syncInquiryStatusForQuotation(q, "NEW");
    const supplier = ensureSupplierProfile(u);
    const buyer = q.buyerId ? findUser(q.buyerId) : findUserByEmail(q.buyerEmail);
    if (buyer) addNotification(buyer.id, { type: "QUOTATION", title: "Quotation ready", body: `${q.reference} from ${supplier.companyName} is ready for your review.`, href: "/account/quotations" });
    notifyAdmins({ type: "QUOTATION", title: "Supplier responded to RFQ", body: `${supplier.companyName} responded to ${q.reference}.`, href: (q.isGuest ?? !q.buyerId) ? "/admin/lead-quotation" : "/admin/registered-buyers-quotations" });
    const reply = q.responseMessage || `Quotation sent: $${q.quotedPrice.toFixed(2)} per unit, ${q.quotedLeadTime}.`;
    upsertConversationForQuotation(q, u.id, null, reply);
    logActivity("QUOTATION", `${u.name} responded to quotation ${q.reference}.`, u.id, q.productId || null);
    return { quotation: { ...q, ...quotationProductMeta(q) }, message: "Quotation response sent to the buyer." };
  }
  if (parts.length === 4 && parts[0] === "dashboard" && parts[1] === "quotations" && parts[3] === "status" && method === "PATCH") {
    const u = requireSupplier();
    const list = quotations();
    const idx = list.findIndex((q) => q.id === id(2) && q.supplierId === u.id);
    if (idx < 0) throw new ApiError("Quotation not found.", 404);
    const q = list[idx];
    const next = text(data.status).toUpperCase() as QuotationStatus;
    if (!["ACCEPTED", "DECLINED"].includes(next)) throw new ApiError("Choose accepted or declined.", 422);
    if (q.status !== "NEW" && q.status !== "RESPONDED") throw new ApiError("Only open quotations can be updated.", 400);
    q.status = next;
    q.respondedAt = q.respondedAt || nowIso();
    list[idx] = q;
    saveQuotations(list);
    const buyer = q.buyerId ? findUser(q.buyerId) : findUserByEmail(q.buyerEmail);
    if (buyer) addNotification(buyer.id, { type: "QUOTATION", title: "Quotation updated", body: `Quotation ${q.reference} was marked ${next.toLowerCase()}.`, href: "/account/quotations" });
    logActivity("QUOTATION", `Quotation ${q.reference} marked ${next.toLowerCase()}.`, u.id, q.productId || null);
    return { quotation: { ...q, ...quotationProductMeta(q) }, message: `Quotation marked ${next.toLowerCase()}.` };
  }
  if (is("dashboard", "messages") && method === "GET") {
    const u = requireSupplier();
    const rows = conversations().filter((c: any) => c.supplierId === u.id).sort((a, b) => compareDateDesc(a.lastMessageAt, b.lastMessageAt));
    return {
      conversations: rows,
      unread: rows.reduce((sum, c) => sum + (c.messages || []).filter((m) => m.sender === "BUYER" && !m.read).length, 0),
    };
  }
  if (parts.length === 4 && parts[0] === "dashboard" && parts[1] === "messages" && parts[3] === "read" && method === "PATCH") {
    const u = requireSupplier();
    const list = conversations();
    const idx = list.findIndex((c: any) => c.id === id(2) && c.supplierId === u.id);
    if (idx < 0) throw new ApiError("Conversation not found.", 404);
    const row = list[idx];
    row.messages = (row.messages || []).map((m) => ({ ...m, read: true }));
    row.unread = false;
    list[idx] = row;
    saveConversations(list);
    return { status: "ok", conversation: row };
  }
  if (parts.length === 4 && parts[0] === "dashboard" && parts[1] === "messages" && parts[3] === "reply" && method === "POST") {
    const u = requireSupplier();
    const messageBody = text(data.body);
    if (!messageBody) throw new ApiError("Write a message before sending.", 422, { body: ["Message is required."] });
    const list = conversations();
    const idx = list.findIndex((c: any) => c.id === id(2) && c.supplierId === u.id);
    if (idx < 0) throw new ApiError("Conversation not found.", 404);
    const row = list[idx];
    const stamp = nowIso();
    const msg: SupplierMessage = { id: uid("msg"), sender: "SUPPLIER", body: messageBody, at: stamp, read: true };
    row.messages = [...(row.messages || []), msg];
    row.lastMessageAt = stamp;
    row.unread = row.messages.some((m) => m.sender === "BUYER" && !m.read);
    list[idx] = row;
    saveConversations(list);
    const buyer = row.buyerId ? findUser(row.buyerId) : findUserByEmail(row.buyerEmail);
    if (buyer) addNotification(buyer.id, { type: "MESSAGE", title: "New message from supplier", body: messageBody.slice(0, 160), href: "/account/quotations" });
    logActivity("MESSAGE", `${u.name} replied to ${row.buyerName}.`, u.id, null);
    return { conversation: row };
  }
  if (is("dashboard", "payments") && method === "GET") {
    return supplierPaymentsData(requireSupplier());
  }
  if (is("dashboard", "payouts") && method === "POST") {
    const u = requireSupplier();
    const before = supplierPaymentsData(u);
    const amount = round2(numberValue(data.amount, 0));
    const methodLabel = text(data.method);
    const errors: Record<string, string[]> = {};
    if (!amount || amount <= 0) errors.amount = ["Enter an amount greater than zero."];
    if (!methodLabel) errors.method = ["Select a payout method."];
    if (amount > before.summary.availableBalance) errors.amount = [`Amount exceeds your available balance of $${before.summary.availableBalance.toFixed(2)}.`];
    if (Object.keys(errors).length) throw new ApiError("Please correct the highlighted fields.", 422, errors);
    const reference = `PO-${new Date().getFullYear()}-${String(payouts().length + 1001).padStart(4, "0")}`;
    const payout: SupplierPayout = {
      id: uid("pay"),
      reference,
      amount,
      fee: 0,
      net: amount,
      status: "PENDING",
      method: methodLabel,
      requestedAt: nowIso(),
      paidAt: null,
      note: optional(data.note),
    };
    const allPayouts = payouts();
    allPayouts.unshift({ ...payout, userId: u.id } as PayoutRow);
    savePayouts(allPayouts);
    const profile = ensureSupplierProfile(u);
    addNotification(u.id, { type: "PAYMENT", title: "Payout requested", body: `${reference} for $${amount.toFixed(2)} is now pending.`, href: "/dashboard/payments" });
    notifyAdmins({ type: "PAYMENT", title: "Payout requested", body: `${profile.companyName} requested a payout of $${amount.toFixed(2)} (${reference}).`, href: "/admin" });
    logActivity("PAYMENT", `${profile.companyName} requested payout ${reference} for $${amount.toFixed(2)}.`, u.id, null);
    const after = supplierPaymentsData(u);
    return { payout, summary: after.summary, message: "Payout request submitted." };
  }
  if (is("dashboard", "settings") && method === "GET") {
    const u = requireSupplier();
    return { settings: ensureSettingsForUser(u.id) };
  }
  if (is("dashboard", "settings") && (method === "PUT" || method === "PATCH")) {
    const u = requireSupplier();
    const current = ensureSettingsForUser(u.id);
    const minRaw = text(data.minOrderValue);
    const minOrderValue = data.minOrderValue === undefined ? current.minOrderValue : minRaw === "" ? null : Math.max(0, numberValue(minRaw, 0));
    const settings = saveSettingsForUser(u.id, {
      emailNotifications: boolValue(data.emailNotifications, current.emailNotifications),
      orderAlerts: boolValue(data.orderAlerts, current.orderAlerts),
      quoteAlerts: boolValue(data.quoteAlerts, current.quoteAlerts),
      messageAlerts: boolValue(data.messageAlerts, current.messageAlerts),
      productAlerts: boolValue(data.productAlerts, current.productAlerts),
      marketing: boolValue(data.marketing, current.marketing),
      currency: text(data.currency, current.currency) || current.currency,
      timezone: text(data.timezone, current.timezone) || current.timezone,
      language: text(data.language, current.language) || current.language,
      minOrderValue,
      autoReply: boolValue(data.autoReply, current.autoReply),
    });
    return { settings, message: "Settings saved." };
  }
  if (parts.length === 4 && parts[0] === "dashboard" && parts[1] === "notifications" && parts[3] === "read" && method === "PATCH") {
    const u = requireSupplier();
    const list = notifications();
    const idx = list.findIndex((n) => n.id === id(2) && n.userId === u.id);
    if (idx < 0) throw new ApiError("Notification not found.", 404);
    list[idx] = { ...list[idx], read: true };
    saveNotifications(list);
    const { userId: _uid, ...rest } = list[idx];
    return { status: "ok", notification: rest };
  }
  if (is("dashboard", "notifications", "read-all") && method === "POST") {
    const u = requireSupplier();
    const list = notifications().map((n) => n.userId === u.id ? { ...n, read: true } : n);
    saveNotifications(list);
    return { status: "ok" };
  }
  if (is("dashboard", "profile") && method === "GET") {
    const u = requireSupplier();
    const list = users();
    const idx = list.findIndex((x) => x.id === u.id);
    const row = idx >= 0 ? list[idx] : u;
    const profile = ensureSupplierProfile(row);
    if (idx >= 0) { list[idx] = row; saveUsers(list); }
    const fields: unknown[] = [
      profile.companyName, profile.tagline, profile.description, profile.location, profile.country,
      profile.website, profile.foundedYear, profile.specialties, profile.heroImageUrl, profile.logoUrl,
      profile.phone, profile.address, profile.businessType,
    ];
    const completed = fields.filter((value) => value !== null && value !== undefined && String(value).trim() !== "").length;
    return { profile, completion: Math.round((completed / fields.length) * 100) };
  }

  // Administration
  if (is("admin", "nav") && method === "GET") {
    requireAdmin();
    const pendingQuotes = quotations().filter((q) => ["NEW_REQUEST", "UNDER_REVIEW"].includes(quotationLeadStatusOf(q)));
    const isGuestQuote = (q: QuotationRow) => q.isGuest ?? !q.buyerId;
    const pendingGuestQuotes = pendingQuotes.filter(isGuestQuote).length;
    return {
      pendingProducts: productsRaw().filter((p) => p.status === "PENDING").length,
      pendingBuyerQuotes: pendingQuotes.length,
      pendingGuestQuotes,
      pendingRegisteredBuyerQuotes: pendingQuotes.length - pendingGuestQuotes,
    } satisfies AdminNavCounts;
  }
  if (is("admin", "overview") && method === "GET") {
    requireAdmin();
    return buildAdminOverview();
  }
  if (is("admin", "supplier-quotations") && method === "GET") {
    requireAdmin();
    const statusFilter = text(searchParams.get("status"), "ALL").toUpperCase();
    const all = productsRaw().map((p) => hydrateProduct(p)).sort((a, b) => compareDateDesc(a.submittedAt || a.updatedAt, b.submittedAt || b.updatedAt));
    const counts: Record<string, number> = { ALL: all.length, PENDING: 0, APPROVED: 0, REJECTED: 0, DRAFT: 0 };
    all.forEach((p) => { counts[p.status] = (counts[p.status] ?? 0) + 1; });
    const list = statusFilter && statusFilter !== "ALL" ? all.filter((p) => p.status === statusFilter) : all;
    return { products: list, counts };
  }
  if (parts.length === 3 && parts[0] === "admin" && parts[1] === "supplier-quotations" && method === "GET") {
    requireAdmin();
    const raw = getRawProductById(id(2));
    if (!raw) throw new ApiError("Submission not found.", 404);
    const product = hydrateProduct(raw);
    const supplierProducts = productsRaw().filter((p) => p.supplierId === raw.supplierId).map((p) => ({ id: p.id }));
    return { product: { ...product, supplier: { ...product.supplier, products: supplierProducts } } };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "supplier-quotations" && parts[3] === "decision" && method === "POST") {
    const admin = requireAdmin();
    const result = decideProduct(id(2), admin, data);
    return { status: "ok", decision: result.decision, product: hydrateProduct(result.product) };
  }
  if (is("admin", "reviews") && method === "GET") {
    requireAdmin();
    const list = productsRaw().filter((p) => p.status === "PENDING").map((p) => hydrateProduct(p)).sort((a, b) => compareDateDesc(a.submittedAt, b.submittedAt));
    return { products: list };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "reviews" && parts[3] === "decision" && method === "POST") {
    const admin = requireAdmin();
    const result = decideProduct(id(2), admin, data);
    return { status: "ok", decision: result.decision, product: hydrateProduct(result.product) };
  }
  if (is("admin", "lead-users", ":id") && method === "GET") {
    requireAdmin();
    const rawKey = parts[2] || "";
    let decodedKey = rawKey;
    try {
      decodedKey = decodeURIComponent(rawKey);
    } catch {
      decodedKey = rawKey;
    }
    const rows = quotations().filter((row) => (row.isGuest ?? !row.buyerId) && leadCustomerKey(row) === decodedKey);
    if (!rows.length) throw new ApiError("Lead user not found.", 404);
    const leadKey = leadCustomerKey(rows[0]);
    const leadUser = buildAdminLeadUser(leadKey, rows);
    const quotationsList = [...rows].sort((a, b) => compareDateDesc(a.createdAt, b.createdAt)).map(adminQuotationView);
    return { leadUser, quotations: quotationsList };
  }
  if (is("admin", "lead-users") && method === "GET") {
    requireAdmin();
    const q = text(searchParams.get("q")).toLowerCase();
    const sort = text(searchParams.get("sort"), "recent").toLowerCase();
    const page = Math.max(1, intValue(searchParams.get("page"), 1));
    const limit = Math.min(50, Math.max(5, intValue(searchParams.get("limit"), 10)));
    const guestQuotes = quotations()
      .filter((row) => row.isGuest ?? !row.buyerId)
      .sort((a, b) => compareDateDesc(a.createdAt, b.createdAt));
    const groups = new Map<string, QuotationRow[]>();
    for (const row of guestQuotes) {
      const email = normalizeLeadEmail(row.buyerEmail);
      if (!email) continue;
      const key = leadCustomerKey(row);
      const existing = groups.get(key);
      if (existing) existing.push(row);
      else groups.set(key, [row]);
    }
    const all: AdminLeadUser[] = Array.from(groups.entries()).map(([key, rows]) => buildAdminLeadUser(key, rows));
    const now = Date.now();
    const metrics = {
      total: all.length,
      openRequests: all.reduce((sum, user) => sum + user.openRequests, 0),
      newLast30Days: all.filter((user) => {
        const created = new Date(user.firstRequestAt).getTime();
        return Number.isFinite(created) && now - created <= 30 * 24 * 60 * 60 * 1000;
      }).length,
      companies: new Set(all.map((user) => user.company).filter(Boolean).map((value) => String(value).toLowerCase())).size,
    };
    let list = all;
    if (q) {
      list = list.filter((user) => [user.name, user.email, user.phone, user.company, user.country, user.latestReference, user.latestRequestProduct]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q));
    }
    if (sort === "oldest") list = [...list].sort((a, b) => compareDateDesc(b.latestRequestAt, a.latestRequestAt));
    else if (sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "requests") list = [...list].sort((a, b) => b.requestCount - a.requestCount || compareDateDesc(a.latestRequestAt, b.latestRequestAt));
    else list = [...list].sort((a, b) => compareDateDesc(a.latestRequestAt, b.latestRequestAt));
    const paged = paginate(list, page, limit);
    return {
      leadUsers: paged.items,
      metrics,
      total: paged.total,
      page: paged.page,
      totalPages: paged.totalPages,
      limit,
    };
  }
  if (is("admin", "quotation-leads") && method === "GET") {
    requireAdmin();
    const statusFilter = text(searchParams.get("status"), "ALL").toUpperCase();
    const source = text(searchParams.get("source"), "ALL").toUpperCase();
    const q = text(searchParams.get("q")).toLowerCase();
    const sort = text(searchParams.get("sort"), "newest").toLowerCase();
    const page = Math.max(1, intValue(searchParams.get("page"), 1));
    const limit = Math.min(50, Math.max(5, intValue(searchParams.get("limit"), 10)));
    let all = quotations()
      .sort((a, b) => compareDateDesc(a.createdAt, b.createdAt))
      .map(adminQuotationView);
    if (source === "GUEST") all = all.filter((lead) => Boolean(lead.isGuest));
    else if (source === "REGISTERED") all = all.filter((lead) => !lead.isGuest);
    const counts: Record<string, number> = { ALL: all.length };
    QUOTATION_LEAD_STATUS_VALUES.forEach((status) => { counts[status] = 0; });
    all.forEach((lead) => {
      const key = lead.leadStatus || "NEW_REQUEST";
      counts[key] = (counts[key] ?? 0) + 1;
    });
    let list = all;
    if (statusFilter && statusFilter !== "ALL") {
      list = list.filter((lead) => (lead.leadStatus || "NEW_REQUEST") === statusFilter);
    }
    if (q) {
      list = list.filter((lead) => {
        const itemText = (lead.items || []).map((item) => [item.name, item.partNumber, item.manufacturer, item.model].filter(Boolean).join(" ")).join(" ");
        const hay = [
          lead.reference, lead.buyerName, lead.buyerCompany, lead.buyerEmail, lead.buyerPhone,
          lead.country, lead.deliveryLocation, lead.message, itemText,
        ].filter(Boolean).join(" ").toLowerCase();
        return hay.includes(q);
      });
    }
    const statusOrder = (value?: string) => {
      const index = QUOTATION_LEAD_STATUS_VALUES.indexOf((value || "NEW_REQUEST") as QuotationLeadStatus);
      return index < 0 ? 99 : index;
    };
    if (sort === "oldest") list = [...list].sort((a, b) => compareDateDesc(b.createdAt, a.createdAt));
    else if (sort === "customer") list = [...list].sort((a, b) => (a.buyerName || "").localeCompare(b.buyerName || ""));
    else if (sort === "status") list = [...list].sort((a, b) => statusOrder(a.leadStatus) - statusOrder(b.leadStatus) || compareDateDesc(a.createdAt, b.createdAt));
    else if (sort === "quantity") list = [...list].sort((a, b) => (b.quantity || 0) - (a.quantity || 0));
    else if (sort === "followup") list = [...list].sort((a, b) => {
      const aTime = a.followUpAt ? new Date(a.followUpAt).getTime() : Number.MAX_SAFE_INTEGER;
      const bTime = b.followUpAt ? new Date(b.followUpAt).getTime() : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    });
    else list = [...list].sort((a, b) => compareDateDesc(a.createdAt, b.createdAt));
    const paged = paginate(list, page, limit);
    return { leads: paged.items, counts, total: paged.total, page: paged.page, totalPages: paged.totalPages, limit };
  }
  if (parts.length === 3 && parts[0] === "admin" && parts[1] === "quotation-leads" && method === "GET") {
    requireAdmin();
    const row = quotations().find((q) => q.id === id(2));
    if (!row) throw new ApiError("Quotation lead not found.", 404);
    return { lead: adminQuotationView(row) };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "quotation-leads" && parts[3] === "pricing" && method === "POST") {
    const admin = requireAdmin();
    const list = quotations();
    const idx = list.findIndex((q) => q.id === id(2));
    if (idx < 0) throw new ApiError("Quotation lead not found.", 404);
    const q = list[idx];
    const { pricing, lines, isDraft, items, now } = buildPricingUpdate(q, data);
    if (isDraft) {
      q.pricing = pricing;
      q.items = items;
      q.leadStatus = q.leadStatus === "NEW_REQUEST" ? "UNDER_REVIEW" : q.leadStatus || "UNDER_REVIEW";
      if (q.status !== "RESPONDED") q.status = "NEW";
    } else {
      applyReadyPricing(q, pricing, lines, items, now);
    }
    list[idx] = q;
    saveQuotations(list);
    logActivity("QUOTATION", `${admin.name} ${isDraft ? "saved draft pricing" : "prepared pricing"} for ${q.reference}.`, admin.id, q.productId || null);
    return { quotation: adminQuotationView(q), message: isDraft ? "Pricing saved as draft." : "Pricing prepared and saved." };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "quotation-leads" && parts[3] === "send-pricing" && method === "POST") {
    const admin = requireAdmin();
    const list = quotations();
    const idx = list.findIndex((q) => q.id === id(2));
    if (idx < 0) throw new ApiError("Quotation lead not found.", 404);
    const q = list[idx];
    if (q.orderId || q.status === "ACCEPTED") throw new ApiError("An order has already been created from this quotation.", 400);
    if (q.status === "DECLINED" || q.status === "EXPIRED") throw new ApiError("This quotation is closed and can no longer be sent.", 400);
    const buyer = q.buyerId ? findUser(q.buyerId) : findUserByEmail(q.buyerEmail);
    if (!buyer || buyer.role !== "BUYER") {
      throw new ApiError("Link a registered buyer account before sending pricing to the buyer dashboard.", 400, { buyerId: ["No registered buyer account is linked to this quotation."] });
    }
    const hasPricingPayload = data.pricing !== undefined || Array.isArray(data.items) || Array.isArray(data.prices);
    let pricing = q.pricing && !q.pricing.isDraft ? q.pricing : null;
    let lines = pricing?.items ?? [];
    let items = quotationItemsOf(q);
    let now = nowIso();
    if (hasPricingPayload) {
      const update = buildPricingUpdate(q, data, true);
      pricing = update.pricing;
      lines = update.lines;
      items = update.items;
      now = update.now;
    }
    if (!pricing || !lines.length) throw new ApiError("Prepare and save pricing before sending it to the buyer dashboard.", 422, { prices: ["Pricing is required."] });
    applyReadyPricing(q, pricing, lines, items, now);
    if (q.isGuest !== false || q.buyerId !== buyer.id) {
      q.buyerId = buyer.id;
      q.isGuest = false;
      q.linkedBuyerAt = q.linkedBuyerAt || now;
      q.linkedBy = q.linkedBy || admin.id;
    }
    q.leadStatus = "SENT_TO_CUSTOMER";
    q.sentAt = now;
    q.sentVia = "DASHBOARD";
    list[idx] = q;
    saveQuotations(list);
    syncInquiryStatusForQuotation(q, "REPLIED");
    addNotification(buyer.id, {
      type: "QUOTATION",
      title: "Your quotation pricing is ready",
      body: `Pricing for ${q.reference} (${pricing.total.toFixed(2)} ${pricing.currency}) is now available in your dashboard. Review it and place your order when ready.`,
      href: "/account/quotations",
    });
    logActivity("QUOTATION", `${admin.name} sent pricing for ${q.reference} to ${buyer.name}'s buyer dashboard.`, admin.id, q.productId || null);
    return { quotation: adminQuotationView(q), message: "Pricing sent to the buyer dashboard. The buyer can now review it and place the order." };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "quotation-leads" && parts[3] === "status" && method === "PATCH") {
    const admin = requireAdmin();
    const list = quotations();
    const idx = list.findIndex((q) => q.id === id(2));
    if (idx < 0) throw new ApiError("Quotation lead not found.", 404);
    const q = list[idx];
    if (data.leadStatus !== undefined) {
      const next = text(data.leadStatus).toUpperCase() as QuotationLeadStatus;
      if (!QUOTATION_LEAD_STATUS_VALUES.includes(next)) throw new ApiError("Select a valid quotation status.", 422, { leadStatus: ["Select a valid status."] });
      q.leadStatus = next;
    }
    if (data.internalNotes !== undefined) q.internalNotes = optional(data.internalNotes);
    if (data.followUpAt !== undefined) q.followUpAt = optional(data.followUpAt);
    if (data.expiresAt !== undefined) {
      q.expiresAt = optional(data.expiresAt);
      if (q.expiresAt) q.validUntil = q.expiresAt;
    }
    if (data.paymentTerms !== undefined && q.pricing) q.pricing.paymentTerms = optional(data.paymentTerms);
    list[idx] = q;
    saveQuotations(list);
    logActivity("QUOTATION", `${admin.name} updated quotation lead ${q.reference}.`, admin.id, q.productId || null);
    return { quotation: adminQuotationView(q), message: "Quotation lead updated." };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "quotation-leads" && (parts[3] === "whatsapp-opened" || parts[3] === "email-prepared") && method === "POST") {
    const admin = requireAdmin();
    const list = quotations();
    const idx = list.findIndex((q) => q.id === id(2));
    if (idx < 0) throw new ApiError("Quotation lead not found.", 404);
    const q = list[idx];
    const now = nowIso();
    if (parts[3] === "whatsapp-opened") q.whatsAppOpenedAt = now;
    else q.emailPreparedAt = now;
    list[idx] = q;
    saveQuotations(list);
    logActivity("QUOTATION", `${admin.name} opened ${parts[3] === "whatsapp-opened" ? "WhatsApp" : "email"} for ${q.reference}.`, admin.id, q.productId || null);
    return {
      quotation: adminQuotationView(q),
      message: parts[3] === "whatsapp-opened"
        ? "WhatsApp opened. The quotation is not marked as sent until you confirm it was sent."
        : "Email draft prepared. The quotation is not marked as sent until the email is actually sent and confirmed.",
    };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "quotation-leads" && parts[3] === "mark-sent" && method === "POST") {
    const admin = requireAdmin();
    const list = quotations();
    const idx = list.findIndex((q) => q.id === id(2));
    if (idx < 0) throw new ApiError("Quotation lead not found.", 404);
    const q = list[idx];
    if (!q.pricing || q.pricing.isDraft) throw new ApiError("Prepare and save pricing before marking this quotation as sent.", 400);
    const viaRaw = text(data.via ?? data.channel, "WHATSAPP").toUpperCase();
    const via: "WHATSAPP" | "EMAIL" | "OTHER" = viaRaw === "EMAIL" ? "EMAIL" : viaRaw === "WHATSAPP" ? "WHATSAPP" : "OTHER";
    const now = nowIso();
    q.sentAt = now;
    q.sentVia = via;
    if (via === "EMAIL") q.emailSentAt = now;
    if (via === "WHATSAPP") q.whatsAppSentAt = now;
    q.leadStatus = "SENT_TO_CUSTOMER";
    q.status = "RESPONDED";
    q.respondedAt = q.respondedAt || now;
    list[idx] = q;
    saveQuotations(list);
    if (q.buyerId) addNotification(q.buyerId, { type: "QUOTATION", title: "Your quotation is ready", body: `Pricing for ${q.reference} is available in your dashboard. Review it and place your order when ready.`, href: "/account/quotations" });
    logActivity("QUOTATION", `${admin.name} confirmed quotation ${q.reference} was sent via ${via.toLowerCase()}.`, admin.id, q.productId || null);
    return { quotation: adminQuotationView(q), message: `Quotation marked as sent via ${via.toLowerCase()}.` };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "quotation-leads" && parts[3] === "link-buyer" && method === "POST") {
    const admin = requireAdmin();
    const list = quotations();
    const idx = list.findIndex((q) => q.id === id(2));
    if (idx < 0) throw new ApiError("Quotation lead not found.", 404);
    const q = list[idx];
    const buyerId = text(data.buyerId);
    const email = text(data.email).toLowerCase();
    const buyer = buyerId ? findUser(buyerId) : email ? findUserByEmail(email) : null;
    if (!buyer || buyer.role !== "BUYER") {
      throw new ApiError("No registered buyer account matches. The customer can register with the same email and the lead will link automatically.", 404, { buyerId: ["Select an existing buyer account."] });
    }
    const now = nowIso();
    q.buyerId = buyer.id;
    q.isGuest = false;
    q.linkedBuyerAt = now;
    q.linkedBy = admin.id;
    if (!q.buyerEmail) q.buyerEmail = buyer.email;
    list[idx] = q;
    saveQuotations(list);
    linkQuotationsToBuyer(buyer, admin.id);
    addNotification(buyer.id, { type: "QUOTATION", title: "Quotation request linked", body: `${q.reference} has been linked to your account.`, href: "/account/quotations" });
    logActivity("QUOTATION", `${admin.name} linked quotation ${q.reference} to buyer ${buyer.email}.`, admin.id, q.productId || null);
    return { quotation: adminQuotationView(q), message: `Linked to ${buyer.name} (${buyer.email}).` };
  }
  if (parts.length >= 2 && parts[0] === "admin" && parts[1] === "buyer-quotations") {
    requireAdmin();
    throw new ApiError("The legacy buyer quotation approval workflow has been retired. Use Quotation Leads instead.", 410);
  }
  if (is("admin", "categories") && method === "GET") {
    requireAdmin();
    return { categories: categoriesWithCounts() };
  }
  if (is("admin", "categories") && method === "POST") {
    const admin = requireAdmin();
    const name = text(data.name);
    const errors: Record<string, string[]> = {};
    if (!name) errors.name = ["Category name is required."];
    if (Object.keys(errors).length) throw new ApiError("Please correct the highlighted fields.", 422, errors);
    const list = categories();
    const baseSlug = slugify(text(data.slug) || name);
    if (list.some((c) => c.slug === baseSlug)) throw new ApiError("A category with that name already exists.", 422, { name: ["A category with that name already exists."] });
    const nextPosition = list.reduce((max, c) => Math.max(max, c.position || 0), 0) + 1;
    const category: Category = {
      id: uid("cat"),
      name,
      slug: baseSlug,
      description: text(data.description),
      imageUrl: text(data.imageUrl),
      position: data.position !== undefined && text(data.position) !== "" ? intValue(data.position, nextPosition) : nextPosition,
      subcategories: [],
    };
    list.push(category);
    saveCategories(list);
    logActivity("CATEGORY", `Category "${category.name}" created.`, admin.id, null);
    return { status: "ok", message: "Category created.", category };
  }
  if (parts.length === 3 && parts[0] === "admin" && parts[1] === "categories" && method === "PATCH") {
    const admin = requireAdmin();
    const list = categories();
    const idx = list.findIndex((c) => c.id === id(2));
    if (idx < 0) throw new ApiError("Category not found.", 404);
    const current = list[idx];
    const errors: Record<string, string[]> = {};
    const name = data.name !== undefined ? text(data.name) : current.name;
    if (!name) errors.name = ["Category name is required."];
    let slug = data.slug !== undefined ? slugify(text(data.slug) || name) : current.slug;
    if (!slug) slug = slugify(name);
    if (list.some((c) => c.id !== current.id && c.slug === slug)) errors.slug = ["Another category already uses that slug."];
    if (Object.keys(errors).length) throw new ApiError("Please correct the highlighted fields.", 422, errors);
    const updated: Category = {
      ...current,
      name,
      slug,
      description: data.description !== undefined ? text(data.description) : current.description,
      imageUrl: data.imageUrl !== undefined ? text(data.imageUrl) : current.imageUrl,
      position: data.position !== undefined && text(data.position) !== "" ? intValue(data.position, current.position) : current.position,
    };
    list[idx] = updated;
    saveCategories(list);
    logActivity("CATEGORY", `Category "${updated.name}" updated.`, admin.id, null);
    return { status: "ok", message: "Category updated.", category: updated };
  }
  if (parts.length === 3 && parts[0] === "admin" && parts[1] === "categories" && method === "DELETE") {
    const admin = requireAdmin();
    const list = categories();
    const idx = list.findIndex((c) => c.id === id(2));
    if (idx < 0) throw new ApiError("Category not found.", 404);
    const assigned = productsRaw().filter((p) => p.categoryId === id(2)).length;
    if (assigned > 0) throw new ApiError(`Move or delete the ${assigned} product${assigned === 1 ? "" : "s"} in this category first.`, 400);
    const [removed] = list.splice(idx, 1);
    saveCategories(list);
    logActivity("CATEGORY", `Category "${removed.name}" deleted.`, admin.id, null);
    return { status: "ok", message: "Category deleted." };
  }
  if (is("admin", "suppliers") && method === "GET") {
    requireAdmin();
    const allUsers = users().map(ensureUserShape);
    const prods = productsRaw();
    const quotes = quotations();
    const ords = orders();
    const rows = allUsers.filter((u) => u.role === "SUPPLIER").map((u) => makeSupplierRecord(u, prods, quotes, ords)).sort((a, b) => a.supplierProfile.companyName.localeCompare(b.supplierProfile.companyName));
    return { suppliers: rows };
  }
  if (parts.length === 3 && parts[0] === "admin" && parts[1] === "suppliers" && method === "GET") {
    requireAdmin();
    const allUsers = users().map(ensureUserShape);
    const target = allUsers.find((u) => u.id === id(2) && u.role === "SUPPLIER");
    if (!target) throw new ApiError("Supplier not found.", 404);
    const prods = productsRaw();
    const quotes = quotations();
    const ords = orders();
    const supplier = makeSupplierRecord(target, prods, quotes, ords);
    const supplierProducts = prods.filter((p) => p.supplierId === target.id).map((p) => hydrateProduct(p, categories(), allUsers)).sort((a, b) => compareDateDesc(a.updatedAt, b.updatedAt));
    const supplierOrders = ords.filter((o) => o.supplierId === target.id).sort((a, b) => compareDateDesc(a.placedAt, b.placedAt)).map(adminOrder);
    const supplierQuotes = quotes.filter((q) => q.supplierId === target.id).sort((a, b) => compareDateDesc(a.createdAt, b.createdAt)).map(adminQuotationView);
    return { supplier, products: supplierProducts, orders: supplierOrders, quotations: supplierQuotes };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "suppliers" && parts[3] === "verify" && method === "POST") {
    const admin = requireAdmin();
    const list = users().map(ensureUserShape);
    const idx = list.findIndex((u) => u.id === id(2) && u.role === "SUPPLIER");
    if (idx < 0) throw new ApiError("Supplier not found.", 404);
    const row = list[idx];
    const profile = ensureSupplierProfile(row);
    profile.verified = boolValue(data.verified, !profile.verified);
    profile.updatedAt = nowIso();
    row.supplierProfile = profile;
    row.updatedAt = nowIso();
    list[idx] = row;
    saveUsers(list);
    addNotification(row.id, { type: "SYSTEM", title: profile.verified ? "Supplier verified" : "Verification removed", body: profile.verified ? "Your storefront now shows the verified badge." : "Your verified badge was removed by administration.", href: "/dashboard/profile" });
    logActivity("USER", `${profile.verified ? "Verified" : "Unverified"} supplier ${profile.companyName}.`, admin.id, null);
    return { status: "ok", supplier: makeSupplierRecord(row, productsRaw(), quotations(), orders()) };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "suppliers" && parts[3] === "suspend" && method === "POST") {
    const admin = requireAdmin();
    const list = users().map(ensureUserShape);
    const idx = list.findIndex((u) => u.id === id(2) && u.role === "SUPPLIER");
    if (idx < 0) throw new ApiError("Supplier not found.", 404);
    const row = list[idx];
    row.active = boolValue(data.active, !row.active);
    row.updatedAt = nowIso();
    list[idx] = row;
    saveUsers(list);
    logActivity("USER", `${row.active ? "Reactivated" : "Suspended"} supplier ${row.supplierProfile?.companyName || row.name}.`, admin.id, null);
    return { status: "ok", supplier: makeSupplierRecord(row, productsRaw(), quotations(), orders()) };
  }
  if (parts.length === 3 && parts[0] === "admin" && parts[1] === "suppliers" && method === "DELETE") {
    const admin = requireAdmin();
    const list = users().map(ensureUserShape);
    const idx = list.findIndex((u) => u.id === id(2) && u.role === "SUPPLIER");
    if (idx < 0) throw new ApiError("Supplier not found.", 404);
    const [removed] = list.splice(idx, 1);
    saveUsers(list);
    saveProducts(productsRaw().filter((p) => p.supplierId !== removed.id));
    saveNotifications(notifications().filter((n) => n.userId !== removed.id));
    saveConversations(conversations().filter((c: any) => c.supplierId !== removed.id));
    savePayouts(payouts().filter((p) => p.userId !== removed.id));
    saveSettingsRows(settingsRows().filter((s) => s.userId !== removed.id));
    logActivity("USER", `Deleted supplier account ${removed.supplierProfile?.companyName || removed.name}.`, admin.id, null);
    return { status: "ok", message: "Supplier deleted." };
  }
  if (is("admin", "buyers") && method === "GET") {
    requireAdmin();
    const allUsers = users().map(ensureUserShape);
    const inqs = inquiries();
    const quotes = quotations();
    const ords = orders();
    const rows = allUsers.filter((u) => u.role === "BUYER").map((u) => makeBuyerRecord(u, inqs, quotes, ords)).sort((a, b) => compareDateDesc(a.createdAt, b.createdAt));
    return { buyers: rows };
  }
  if (parts.length === 3 && parts[0] === "admin" && parts[1] === "buyers" && method === "GET") {
    requireAdmin();
    const allUsers = users().map(ensureUserShape);
    const target = allUsers.find((u) => u.id === id(2) && u.role === "BUYER");
    if (!target) throw new ApiError("Buyer not found.", 404);
    const inqs = inquiries();
    const quotes = quotations();
    const ords = orders();
    const buyer = makeBuyerRecord(target, inqs, quotes, ords);
    const email = target.email.toLowerCase();
    const buyerInquiries = inqs.filter((i) => i.buyerId === target.id || (i.email || "").toLowerCase() === email).sort((a, b) => compareDateDesc(a.createdAt, b.createdAt)).map(enrichInquiry);
    const buyerQuotes = quotes.filter((q) => q.buyerId === target.id || (q.buyerEmail || "").toLowerCase() === email).sort((a, b) => compareDateDesc(a.createdAt, b.createdAt)).map(buyerQuotationView);
    const buyerOrders = ords.filter((o) => o.buyerId === target.id || (o.buyerEmail || "").toLowerCase() === email).sort((a, b) => compareDateDesc(a.placedAt, b.placedAt)).map(adminOrder);
    return { buyer, inquiries: buyerInquiries, quotations: buyerQuotes, orders: buyerOrders };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "buyers" && parts[3] === "suspend" && method === "POST") {
    const admin = requireAdmin();
    const list = users().map(ensureUserShape);
    const idx = list.findIndex((u) => u.id === id(2) && u.role === "BUYER");
    if (idx < 0) throw new ApiError("Buyer not found.", 404);
    const row = list[idx];
    row.active = boolValue(data.active, !row.active);
    row.updatedAt = nowIso();
    list[idx] = row;
    saveUsers(list);
    if (!row.active) clearSessionIfUser(row.id);
    logActivity("USER", `${row.active ? "Reactivated" : "Suspended"} buyer ${row.name}.`, admin.id, null);
    return { status: "ok", buyer: makeBuyerRecord(row, inquiries(), quotations(), orders()) };
  }
  if (parts.length === 3 && parts[0] === "admin" && parts[1] === "buyers" && method === "DELETE") {
    const admin = requireAdmin();
    const list = users().map(ensureUserShape);
    const idx = list.findIndex((u) => u.id === id(2) && u.role === "BUYER");
    if (idx < 0) throw new ApiError("Buyer not found.", 404);
    const [removed] = list.splice(idx, 1);
    saveUsers(list);
    saveNotifications(notifications().filter((n) => n.userId !== removed.id));
    clearSessionIfUser(removed.id);
    logActivity("USER", `Deleted buyer account ${removed.name}.`, admin.id, null);
    return { status: "ok", message: "Buyer deleted." };
  }
  if (is("admin", "products") && method === "GET") {
    requireAdmin();
    const statusFilter = text(searchParams.get("status"), "ALL").toUpperCase();
    const all = productsRaw().map((p) => hydrateProduct(p)).sort((a, b) => compareDateDesc(a.updatedAt, b.updatedAt));
    const counts: Record<string, number> = { ALL: all.length, APPROVED: 0, PENDING: 0, REJECTED: 0, DRAFT: 0 };
    all.forEach((p) => { counts[p.status] = (counts[p.status] ?? 0) + 1; });
    const list = statusFilter && statusFilter !== "ALL" ? all.filter((p) => p.status === statusFilter) : all;
    return { products: list, counts };
  }
  if (is("admin", "products") && method === "POST") {
    const admin = requireAdmin();
    const supplierId = text(data.supplierId);
    const supplier = supplierId ? findUser(supplierId) : null;
    if (!supplier || supplier.role !== "SUPPLIER") throw new ApiError("Select a valid supplier.", 422, { supplierId: ["Select a valid supplier."] });
    const rec = createProductForSupplier(supplier, data, "APPROVED");
    logActivity("PRODUCT", `Administration created product "${rec.name}".`, admin.id, rec.id);
    return { status: "ok", product: hydrateProduct(rec) };
  }
  if (parts.length === 3 && parts[0] === "admin" && parts[1] === "products" && (method === "PATCH" || method === "PUT")) {
    requireAdmin();
    const updated = updateProductAsAdmin(id(2), data);
    return { status: "ok", product: hydrateProduct(updated) };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "products" && parts[3] === "feature" && method === "POST") {
    const admin = requireAdmin();
    const list = productsRaw();
    const idx = list.findIndex((p) => p.id === id(2));
    if (idx < 0) throw new ApiError("Product not found.", 404);
    const updated = { ...list[idx], featured: !list[idx].featured, updatedAt: nowIso() };
    list[idx] = updated;
    saveProducts(list);
    logActivity("PRODUCT", `${updated.featured ? "Featured" : "Unfeatured"} product "${updated.name}".`, admin.id, updated.id);
    return { status: "ok", product: hydrateProduct(updated) };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "products" && (parts[3] === "publish" || parts[3] === "unpublish") && method === "POST") {
    const admin = requireAdmin();
    const list = productsRaw();
    const idx = list.findIndex((p) => p.id === id(2));
    if (idx < 0) throw new ApiError("Product not found.", 404);
    const current = list[idx];
    const now = nowIso();
    const publish = parts[3] === "publish";
    const updated: RawProduct = publish
      ? { ...current, status: "APPROVED", rejectionReason: null, reviewedAt: now, submittedAt: current.submittedAt || now, updatedAt: now }
      : { ...current, status: "DRAFT", updatedAt: now };
    list[idx] = updated;
    saveProducts(list);
    const supplier = findUser(updated.supplierId);
    if (supplier && publish) addNotification(supplier.id, { type: "PRODUCT", title: "Product published", body: `${updated.name} is now live in the catalogue.`, href: "/dashboard/products" });
    logActivity("PRODUCT", `${publish ? "Published" : "Unpublished"} product "${updated.name}".`, admin.id, updated.id);
    return { status: "ok", product: hydrateProduct(updated) };
  }
  if (parts.length === 3 && parts[0] === "admin" && parts[1] === "products" && method === "DELETE") {
    const admin = requireAdmin();
    const list = productsRaw();
    const idx = list.findIndex((p) => p.id === id(2));
    if (idx < 0) throw new ApiError("Product not found.", 404);
    const [removed] = list.splice(idx, 1);
    saveProducts(list);
    logActivity("PRODUCT", `Administration deleted product "${removed.name}".`, admin.id, removed.id);
    return { status: "ok", message: "Product deleted." };
  }
  if (is("admin", "orders") && method === "GET") {
    requireAdmin();
    const statusFilter = text(searchParams.get("status"), "ALL").toUpperCase();
    const paymentFilter = text(searchParams.get("paymentStatus"), "ALL").toUpperCase();
    const all = orders().sort((a, b) => compareDateDesc(a.placedAt, b.placedAt));
    const counts: Record<string, number> = { ALL: all.length, PENDING: 0, CONFIRMED: 0, PROCESSING: 0, SHIPPED: 0, DELIVERED: 0, CANCELLED: 0 };
    all.forEach((o) => { counts[o.status] = (counts[o.status] ?? 0) + 1; });
    let list = all;
    if (statusFilter && statusFilter !== "ALL") list = list.filter((o) => o.status === statusFilter);
    if (paymentFilter && paymentFilter !== "ALL") list = list.filter((o) => o.paymentStatus === paymentFilter);
    const summary = {
      totalOrders: all.length,
      totalValue: round2(all.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + (o.total || 0), 0)),
    };
    return { orders: list.map(adminOrder), counts, summary };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "orders" && parts[3] === "status" && method === "PATCH") {
    const admin = requireAdmin();
    const list = orders();
    const idx = list.findIndex((o) => o.id === id(2));
    if (idx < 0) throw new ApiError("Order not found.", 404);
    const current = list[idx];
    const next = text(data.status).toUpperCase() as OrderStatus;
    if (!ORDER_STATUS_VALUES.includes(next)) throw new ApiError("Select a valid order status.", 422, { status: ["Select a valid order status."] });
    const now = nowIso();
    const note = optional(data.note);
    const updated: SupplierOrder = {
      ...current,
      status: next,
      deliveredAt: next === "DELIVERED" ? now : next === "CANCELLED" || next === "PENDING" ? null : current.deliveredAt ?? null,
      trackingNumber: next === "SHIPPED" || next === "DELIVERED" ? (optional(data.trackingNumber) ?? current.trackingNumber ?? null) : current.trackingNumber ?? null,
      carrier: next === "SHIPPED" || next === "DELIVERED" ? (optional(data.carrier) ?? current.carrier ?? null) : current.carrier ?? null,
      events: [...(current.events || []), {
        id: uid("evt"),
        label: next === "PENDING" ? "Order reopened" : ORDER_STATUS_LABELS[next],
        at: now,
        ...(note ? { note } : {}),
      }],
    };
    list[idx] = updated;
    saveOrders(list);
    const buyer = updated.buyerId ? findUser(updated.buyerId) : findUserByEmail(updated.buyerEmail);
    if (buyer) addNotification(buyer.id, { type: "ORDER", title: `Order ${updated.orderNumber} updated`, body: `Your order is now ${next.toLowerCase()}.`, href: "/account/orders" });
    const supplier = updated.supplierId && updated.supplierId !== "general" ? findUser(updated.supplierId) : null;
    if (supplier) addNotification(supplier.id, { type: "ORDER", title: `Order ${updated.orderNumber} updated`, body: `Administration set the order status to ${next.toLowerCase()}.`, href: "/dashboard/orders" });
    logActivity("ORDER", `${admin.name} set order ${updated.orderNumber} to ${next}.`, admin.id, updated.productId || null);
    return { order: adminOrder(updated), message: `Order marked ${next.toLowerCase()}.` };
  }
  if (parts.length === 4 && parts[0] === "admin" && parts[1] === "orders" && parts[3] === "payment" && method === "PATCH") {
    const admin = requireAdmin();
    const list = orders();
    const idx = list.findIndex((o) => o.id === id(2));
    if (idx < 0) throw new ApiError("Order not found.", 404);
    const current = list[idx];
    const next = text(data.paymentStatus).toUpperCase() as PaymentStatus;
    if (!PAYMENT_STATUS_VALUES.includes(next)) throw new ApiError("Select a valid payment status.", 422, { paymentStatus: ["Select a valid payment status."] });
    const now = nowIso();
    const updated: SupplierOrder = {
      ...current,
      paymentStatus: next,
      events: [...(current.events || []), { id: uid("evt"), label: `Payment ${next.toLowerCase()}`, at: now }],
    };
    list[idx] = updated;
    saveOrders(list);
    const buyer = updated.buyerId ? findUser(updated.buyerId) : findUserByEmail(updated.buyerEmail);
    if (buyer) addNotification(buyer.id, { type: "PAYMENT", title: `Payment ${next.toLowerCase()}`, body: `Payment for order ${updated.orderNumber} was marked ${next.toLowerCase()}.`, href: "/account/orders" });
    const supplier = updated.supplierId && updated.supplierId !== "general" ? findUser(updated.supplierId) : null;
    if (supplier) addNotification(supplier.id, { type: "PAYMENT", title: `Payment ${next.toLowerCase()}`, body: `Payment for order ${updated.orderNumber} was marked ${next.toLowerCase()}.`, href: "/dashboard/orders" });
    logActivity("ORDER", `${admin.name} marked payment for ${updated.orderNumber} as ${next}.`, admin.id, updated.productId || null);
    return { order: adminOrder(updated), message: `Payment marked ${next.toLowerCase()}.` };
  }

  throw new ApiError(`No API route matches ${method} ${pathname}.`, 404);
}

const ORDER_STATUS_VALUES: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
const PAYMENT_STATUS_VALUES: PaymentStatus[] = ["UNPAID", "PAID", "REFUNDED"];
const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: ["PENDING"],
};
const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Order pending",
  CONFIRMED: "Order confirmed",
  PROCESSING: "Processing started",
  SHIPPED: "Order shipped",
  DELIVERED: "Order delivered",
  CANCELLED: "Order cancelled",
};

const VALID_AVAILABILITY = ["IN_STOCK", "LIMITED", "ON_REQUEST"] as const;
function normalizeAvailability(value: unknown, fallback: RawProduct["availability"] = "ON_REQUEST"): RawProduct["availability"] {
  const v = text(value).toUpperCase();
  return (VALID_AVAILABILITY as readonly string[]).includes(v) ? (v as RawProduct["availability"]) : fallback;
}
function formList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => text(v));
  return value === undefined || value === null ? [] : [text(value)];
}
function collectProductSpecs(data: Record<string, unknown>): { label: string; value: string }[] {
  const labels = formList(data.specLabel);
  const values = formList(data.specValue);
  const pairs = labels.map((label, i) => ({ label: label.trim(), value: (values[i] ?? "").trim() })).filter((s) => s.label || s.value);
  if (pairs.length) return pairs;
  return parseSpecs(data.specifications);
}
function parseUrlList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => text(v)).filter(Boolean);
  const raw = text(value);
  if (!raw) return [];
  if (raw.startsWith("[")) return parseJson<unknown[]>(raw, []).map((v) => text(v)).filter(Boolean);
  if (/[\r\n]/.test(raw)) return raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (/^data:image\//i.test(raw)) return [raw];
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}
function collectProductImages(data: Record<string, unknown>): string[] {
  const merged = [
    ...parseImages(data.existingImages),
    ...parseImages(data.images),
    ...parseUrlList(data.imageUrls),
  ];
  return Array.from(new Set(merged.filter(Boolean)));
}

function createSupplierProduct(u: UserRow, data: Record<string, unknown>): RawProduct {
  const action = text(data.action).toLowerCase();
  return createProductForSupplier(u, data, action === "draft" ? "DRAFT" : "PENDING");
}

function createProductForSupplier(supplier: UserRow, data: Record<string, unknown>, status: ProductStatus): RawProduct {
  const name = text(data.name);
  const categoryId = text(data.categoryId);
  const errors: Record<string, string[]> = {};
  if (!name) errors.name = ["Product name is required."];
  if (!categoryId || !categories().some((c) => c.id === categoryId)) errors.categoryId = ["Category is required."];
  if (status === "PENDING") {
    if (!text(data.summary)) errors.summary = ["Short summary is required."];
    if (!text(data.description)) errors.description = ["Full description is required."];
    if (numberValue(data.price, 0) <= 0) errors.price = ["Enter a valid price."];
    if (intValue(data.moq, 0) < 1) errors.moq = ["Minimum order must be at least 1."];
    if (!text(data.leadTime)) errors.leadTime = ["Lead time is required."];
  }
  if (Object.keys(errors).length) throw new ApiError("Please correct the highlighted fields.", 422, errors);
  const rec = makeProductRecord({
    name,
    summary: text(data.summary),
    description: text(data.description),
    categoryId,
    price: numberValue(data.price, 0),
    currency: "CAD",
    moq: Math.max(1, intValue(data.moq, 1)),
    leadTime: text(data.leadTime, "Contact for lead time") || "Contact for lead time",
    origin: optional(data.origin) || "Canada",
    status,
    images: collectProductImages(data),
    specifications: collectProductSpecs(data),
    partNumber: optional(data.partNumber),
    manufacturer: optional(data.manufacturer),
    equipmentBrand: optional(data.equipmentBrand),
    equipmentModel: optional(data.equipmentModel),
    partType: optional(data.partType),
    availability: normalizeAvailability(data.availability, "ON_REQUEST"),
  }, supplier.id);
  const list = productsRaw();
  list.unshift(rec);
  saveProducts(list);
  if (status === "PENDING") {
    notifyAdmins({ type: "PRODUCT", title: "Product submitted for review", body: `${rec.name} was submitted by ${supplier.company || supplier.name}.`, href: "/admin/supplier-quotations" });
    logActivity("PRODUCT", `${supplier.name} submitted product "${rec.name}".`, supplier.id, rec.id);
  } else {
    logActivity("PRODUCT", `${supplier.name} saved draft "${rec.name}".`, supplier.id, rec.id);
  }
  return rec;
}

function updateSupplierProduct(u: UserRow, productId: string, data: Record<string, unknown>): RawProduct {
  const list = productsRaw();
  const idx = list.findIndex((p) => p.id === productId && p.supplierId === u.id);
  if (idx < 0) throw new ApiError("Product not found.", 404);
  const current = list[idx];
  const action = text(data.action).toLowerCase();
  const requestedStatus = (text(data.status, current.status).toUpperCase() as ProductStatus);
  const nextStatus: ProductStatus = action === "draft" ? "DRAFT" : action === "submit" ? "PENDING" : (["DRAFT", "PENDING", "APPROVED", "REJECTED"].includes(requestedStatus) ? requestedStatus : (current.status as ProductStatus));
  const name = text(data.name, current.name) || current.name;
  const categoryId = text(data.categoryId, current.categoryId) || current.categoryId;
  const errors: Record<string, string[]> = {};
  if (!name) errors.name = ["Product name is required."];
  if (!categories().some((c) => c.id === categoryId)) errors.categoryId = ["Select a valid category."];
  if (nextStatus === "PENDING") {
    if (!text(data.summary, current.summary)) errors.summary = ["Short summary is required."];
    if (!text(data.description, current.description)) errors.description = ["Full description is required."];
    if (numberValue(data.price, current.price) <= 0) errors.price = ["Enter a valid price."];
    if (intValue(data.moq, current.moq) < 1) errors.moq = ["Minimum order must be at least 1."];
    if (!text(data.leadTime, current.leadTime)) errors.leadTime = ["Lead time is required."];
  }
  if (Object.keys(errors).length) throw new ApiError("Please correct the highlighted fields.", 422, errors);
  const hasImages = data.existingImages !== undefined || data.images !== undefined || data.imageUrls !== undefined;
  const hasSpecs = data.specLabel !== undefined || data.specValue !== undefined || data.specifications !== undefined;
  const nextRecord = makeProductRecord({
    name,
    summary: text(data.summary, current.summary),
    description: text(data.description, current.description),
    categoryId,
    price: numberValue(data.price, current.price),
    moq: intValue(data.moq, current.moq),
    leadTime: text(data.leadTime, current.leadTime) || current.leadTime,
    origin: data.origin !== undefined ? optional(data.origin) : current.origin,
    status: nextStatus,
    images: hasImages ? collectProductImages(data) : current.images,
    specifications: hasSpecs ? collectProductSpecs(data) : current.specifications,
    partNumber: data.partNumber !== undefined ? optional(data.partNumber) : current.partNumber,
    manufacturer: data.manufacturer !== undefined ? optional(data.manufacturer) : current.manufacturer,
    equipmentBrand: data.equipmentBrand !== undefined ? optional(data.equipmentBrand) : current.equipmentBrand,
    equipmentModel: data.equipmentModel !== undefined ? optional(data.equipmentModel) : current.equipmentModel,
    partType: data.partType !== undefined ? optional(data.partType) : current.partType,
    availability: data.availability !== undefined ? normalizeAvailability(data.availability, current.availability || "ON_REQUEST") : current.availability,
  }, u.id, current);
  const now = nowIso();
  const updated: RawProduct = nextStatus === "PENDING"
    ? { ...nextRecord, submittedAt: action === "submit" ? now : nextRecord.submittedAt || now, reviewedAt: null, rejectionReason: null, updatedAt: now }
    : { ...nextRecord, status: nextStatus, updatedAt: now };
  list[idx] = updated;
  saveProducts(list);
  if (nextStatus === "PENDING") {
    notifyAdmins({ type: "PRODUCT", title: "Product update submitted", body: `${updated.name} was submitted for review.`, href: "/admin/supplier-quotations" });
    logActivity("PRODUCT", `${u.name} submitted product "${updated.name}" for review.`, u.id, updated.id);
  } else {
    logActivity("PRODUCT", `${u.name} updated product "${updated.name}".`, u.id, updated.id);
  }
  return updated;
}

function updateProductAsAdmin(productId: string, data: Record<string, unknown>): RawProduct {
  const list = productsRaw();
  const idx = list.findIndex((p) => p.id === productId);
  if (idx < 0) throw new ApiError("Product not found.", 404);
  const current = list[idx];
  const categoryId = data.categoryId !== undefined ? text(data.categoryId) : current.categoryId;
  const errors: Record<string, string[]> = {};
  if (!categoryId || !categories().some((c) => c.id === categoryId)) errors.categoryId = ["Select a valid category."];
  const rawStatus = text(data.status, current.status).toUpperCase();
  const nextStatus: ProductStatus = (["DRAFT", "PENDING", "APPROVED", "REJECTED"].includes(rawStatus) ? rawStatus : current.status) as ProductStatus;
  const name = data.name !== undefined ? text(data.name) : current.name;
  if (!name) errors.name = ["Product name is required."];
  const price = data.price !== undefined ? numberValue(data.price, current.price) : current.price;
  if (price < 0) errors.price = ["Enter a valid price."];
  const moq = data.moq !== undefined ? intValue(data.moq, current.moq) : current.moq;
  if (moq < 1) errors.moq = ["Minimum order must be at least 1."];
  if (Object.keys(errors).length) throw new ApiError("Please correct the highlighted fields.", 422, errors);
  const now = nowIso();
  const nextRecord = makeProductRecord({
    name,
    summary: data.summary !== undefined ? text(data.summary) : current.summary,
    description: data.description !== undefined ? text(data.description) : current.description,
    categoryId,
    price,
    moq: Math.max(1, moq),
    leadTime: data.leadTime !== undefined ? text(data.leadTime) : current.leadTime,
    status: nextStatus,
    availability: data.availability !== undefined ? normalizeAvailability(data.availability, current.availability || "ON_REQUEST") : current.availability,
    featured: data.featured !== undefined ? boolValue(data.featured, current.featured) : current.featured,
    rejectionReason: nextStatus === "APPROVED" ? null : data.rejectionReason !== undefined ? optional(data.rejectionReason) : current.rejectionReason,
  }, current.supplierId, current);
  const updated: RawProduct = {
    ...nextRecord,
    status: nextStatus,
    submittedAt: nextStatus === "PENDING" ? current.submittedAt || now : current.submittedAt ?? null,
    reviewedAt: nextStatus === "APPROVED" || nextStatus === "REJECTED" ? now : current.reviewedAt ?? null,
    rejectionReason: nextStatus === "APPROVED" ? null : nextStatus === "REJECTED" ? (nextRecord.rejectionReason ?? current.rejectionReason ?? null) : current.rejectionReason ?? null,
    updatedAt: now,
  };
  list[idx] = updated;
  saveProducts(list);
  logActivity("PRODUCT", `Administration updated product "${updated.name}".`, null, updated.id);
  return updated;
}

function decideProduct(productId: string, actor: UserRow, data: Record<string, unknown>): { decision: "approved" | "rejected"; product: RawProduct } {
  const list = productsRaw();
  const idx = list.findIndex((p) => p.id === productId);
  if (idx < 0) throw new ApiError("Submission not found.", 404);
  const current = list[idx];
  const decision = text(data.decision).toUpperCase();
  if (!["APPROVE", "REJECT"].includes(decision)) throw new ApiError("Choose approve or reject.", 422, { decision: ["Choose approve or reject."] });
  const supplier = findUser(current.supplierId);
  const now = nowIso();
  if (decision === "APPROVE") {
    const categoryId = text(data.categoryId, current.categoryId);
    if (!categories().some((c) => c.id === categoryId)) throw new ApiError("Select a valid category before approving.", 422, { categoryId: ["Select a valid category."] });
    const updated: RawProduct = {
      ...current,
      status: "APPROVED",
      categoryId,
      rejectionReason: null,
      reviewedAt: now,
      submittedAt: current.submittedAt || now,
      updatedAt: now,
    };
    list[idx] = updated;
    saveProducts(list);
    if (supplier) addNotification(supplier.id, { type: "PRODUCT", title: "Product approved", body: `${updated.name} is now live in the catalogue.`, href: "/dashboard/products" });
    logActivity("PRODUCT", `${actor.name} approved product "${updated.name}".`, actor.id, updated.id);
    return { decision: "approved", product: updated };
  }
  const reason = text(data.rejectionReason ?? data.reason);
  if (reason.length < 10) throw new ApiError("Provide a rejection reason of at least 10 characters.", 422, { rejectionReason: ["Explain what needs to change (minimum 10 characters)."] });
  const updated: RawProduct = {
    ...current,
    status: "REJECTED",
    rejectionReason: reason,
    reviewedAt: now,
    updatedAt: now,
  };
  list[idx] = updated;
  saveProducts(list);
  if (supplier) addNotification(supplier.id, { type: "PRODUCT", title: "Product requires changes", body: `${updated.name} was returned: ${reason}`, href: "/dashboard/products" });
  logActivity("PRODUCT", `${actor.name} rejected product "${updated.name}".`, actor.id, updated.id);
  return { decision: "rejected", product: updated };
}

function makeSupplierRecord(u: UserRow, prods: RawProduct[], quotes: QuotationRow[], ords: SupplierOrder[]): AdminSupplierRecord {
  ensureUserShape(u);
  const profile = ensureSupplierProfile(u);
  const base = publicUser(u);
  const mineProducts = prods.filter((p) => p.supplierId === u.id);
  const mineQuotes = quotes.filter((q) => q.supplierId === u.id);
  const mineOrders = ords.filter((o) => o.supplierId === u.id);
  return {
    ...base,
    supplierProfile: profile,
    metrics: {
      products: mineProducts.length,
      approved: mineProducts.filter((p) => p.status === "APPROVED").length,
      pending: mineProducts.filter((p) => p.status === "PENDING").length,
      orders: mineOrders.length,
      orderValue: round2(mineOrders.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + (o.total || 0), 0)),
      openQuotes: mineQuotes.filter((q) => q.status === "NEW" || q.status === "RESPONDED").length,
    },
  };
}

function makeBuyerRecord(u: UserRow, inqs: Inquiry[], quotes: QuotationRow[], ords: SupplierOrder[]): AdminBuyerRecord {
  ensureUserShape(u);
  const email = u.email.toLowerCase();
  const mineInquiries = inqs.filter((i) => i.buyerId === u.id || (i.email || "").toLowerCase() === email);
  const mineQuotes = quotes.filter((q) => q.buyerId === u.id || (q.buyerEmail || "").toLowerCase() === email);
  const mineOrders = ords.filter((o) => o.buyerId === u.id || (o.buyerEmail || "").toLowerCase() === email);
  return {
    ...publicUser(u),
    metrics: {
      inquiries: mineInquiries.length,
      quotations: mineQuotes.length,
      orders: mineOrders.length,
      orderValue: round2(mineOrders.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + (o.total || 0), 0)),
    },
  };
}

type PaymentSummaryData = {
  grossRevenue: number;
  platformFee: number;
  netEarnings: number;
  paidOut: number;
  pendingPayout: number;
  availableBalance: number;
  unpaid: number;
};
function supplierPaymentsData(user: UserRow) {
  const ownOrders = orders().filter((o) => o.supplierId === user.id).sort((a, b) => compareDateDesc(a.placedAt, b.placedAt));
  const ownPayouts = payouts().filter((p) => p.userId === user.id).sort((a, b) => compareDateDesc(a.requestedAt, b.requestedAt));
  const billable = ownOrders.filter((o) => o.status !== "CANCELLED");
  const grossRevenue = round2(billable.reduce((s, o) => s + (o.total || 0), 0));
  const platformFee = round2(grossRevenue * 0.08);
  const netEarnings = round2(grossRevenue - platformFee);
  const paidOut = round2(ownPayouts.filter((p) => p.status === "PAID").reduce((s, p) => s + (p.amount || 0), 0));
  const pendingPayout = round2(ownPayouts.filter((p) => p.status === "PENDING" || p.status === "PROCESSING").reduce((s, p) => s + (p.amount || 0), 0));
  const availableBalance = round2(Math.max(0, netEarnings - paidOut - pendingPayout));
  const unpaid = round2(billable.filter((o) => o.paymentStatus === "UNPAID").reduce((s, o) => s + (o.total || 0), 0));
  const summary: PaymentSummaryData = { grossRevenue, platformFee, netEarnings, paidOut, pendingPayout, availableBalance, unpaid };
  const monthlyEarnings: { label: string; revenue: number; orders: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    const label = d.toLocaleString("en-US", { month: "short" });
    const month = d.getMonth();
    const year = d.getFullYear();
    const inMonth = billable.filter((o) => {
      const dt = new Date(o.placedAt);
      return dt.getMonth() === month && dt.getFullYear() === year;
    });
    monthlyEarnings.push({ label, revenue: round2(inMonth.reduce((s, o) => s + (o.total || 0), 0)), orders: inMonth.length });
  }
  const settings = ensureSettingsForUser(user.id);
  return {
    summary,
    currency: settings.currency || "CAD",
    payouts: ownPayouts.map(({ userId: _uid, ...payout }) => payout),
    monthlyEarnings,
    transactions: ownOrders.map(hydrateOrder),
  };
}

function clearSessionIfUser(userId: string) {
  const session = getSession();
  if (session && session.userId === userId) clearSession();
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the selected file."));
    reader.readAsDataURL(file);
  });
}
async function fileToDataUrl(file: File): Promise<string> {
  const raw = await readFileAsDataUrl(file);
  if (typeof document === "undefined" || typeof Image === "undefined") return raw;
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || file.type === "image/gif") return raw;
  if (file.size <= 400_000) return raw;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1400;
        const width = img.width || maxDim;
        const height = img.height || maxDim;
        const scale = Math.min(1, maxDim / Math.max(width, height));
        const w = Math.max(1, Math.round(width * scale));
        const h = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) { resolve(raw); return; }
        ctx.drawImage(img, 0, 0, w, h);
        const out = canvas.toDataURL("image/jpeg", 0.82);
        resolve(out && out.length < raw.length ? out : raw);
      } catch {
        resolve(raw);
      }
    };
    img.onerror = () => resolve(raw);
    img.src = raw;
  });
}
async function prepareFormData(form: FormData): Promise<FormData> {
  const out = new FormData();
  for (const [key, value] of Array.from(form.entries())) {
    if (typeof File !== "undefined" && value instanceof File) {
      if (!value.name && !value.size) continue;
      out.append(key, await fileToDataUrl(value));
    } else if (typeof Blob !== "undefined" && value instanceof Blob) {
      out.append(key, await readFileAsDataUrl(value));
    } else {
      out.append(key, value);
    }
  }
  return out;
}

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  await delay(80);
  const { pathname, search } = normalizePath(path);
  return (await handle(pathname, method, search, body)) as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, body),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  delete: <T>(path: string) => request<T>("DELETE", path),
  postForm: async <T>(path: string, body: FormData) => request<T>("POST", path, await prepareFormData(body)),
  putForm: async <T>(path: string, body: FormData) => request<T>("PUT", path, await prepareFormData(body)),
};
