import type {
  ActivityLog,
  AdminLeadUser,
  AdminOrder,
  AdminQuotation,
  AdminSupplierRecord,
  AdminBuyerRecord,
  BuyerOrder,
  BuyerQuotation,
  BuyerSupplierRef,
  Category,
  Inquiry,
  OrderEvent,
  OrderStatus,
  PaymentStatus,
  Product,
  QuotationItem,
  QuotationLeadStatus,
  QuotationPricing,
  QuotationStatus,
  SupplierConversation,
  SupplierMessage,
  SupplierNotification,
  SupplierOrder,
  SupplierPayout,
  SupplierProfile,
  SupplierQuotation,
  SupplierSettings,
  User,
} from "@/utils/types.js";

export type Row = Record<string, any>;

export const GENERAL_SUPPLIER_REF: BuyerSupplierRef = {
  id: "general",
  companyName: "Hammer Industrial Sourcing",
  slug: "hammer-industrial-sourcing",
  location: "Edmonton",
  country: "Canada",
  verified: true,
  logoUrl: null,
};

export function s(value: unknown, fallback = ""): string {
  if (value === undefined || value === null) return fallback;
  return String(value).trim();
}

export function n(value: unknown, fallback = 0): number {
  if (value === undefined || value === null || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function b(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "yes", "on"].includes(normalized)) return true;
    if (["false", "0", "no", "off", ""].includes(normalized)) return false;
  }
  return fallback;
}

export function json<T>(value: unknown, fallback: T): T {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "string") return value as T;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function compact<T extends Row>(object: T): Partial<T> {
  const out: Row = {};
  for (const [key, value] of Object.entries(object)) {
    if (value !== undefined) out[key] = value;
  }
  return out as Partial<T>;
}

export function splitList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => s(item)).filter(Boolean);
  const raw = s(value);
  if (!raw) return [];
  if (raw.startsWith("[")) return json<string[]>(raw, []).map((item) => s(item)).filter(Boolean);
  return raw.split(/[\r\n,]+/).map((item) => item.trim()).filter(Boolean);
}

export function mapCategories(rows: Row[], counts?: Record<string, number>): Map<string, Category> {
  const map = new Map<string, Category>();
  for (const row of rows) {
    const category: Category = {
      id: s(row.id),
      name: s(row.name),
      slug: s(row.slug),
      description: s(row.description),
      imageUrl: s(row.image) || s(row.image_url),
      position: n(row.position),
      isActive: row.is_active !== false,
      subcategories: json<string[]>(row.subcategories, []),
      _count: { products: counts?.[s(row.id)] ?? 0 },
    };
    map.set(category.id, category);
  }
  return map;
}

export function mapCategory(row: Row, count?: number): Category {
  return {
    id: s(row.id),
    name: s(row.name),
    slug: s(row.slug),
    description: s(row.description),
    imageUrl: s(row.image) || s(row.image_url),
    position: n(row.position),
    isActive: row.is_active !== false,
    subcategories: json<string[]>(row.subcategories, []),
    _count: { products: count ?? 0 },
  };
}

export function mapSupplierProfile(row: Row, user?: Row): SupplierProfile {
  const profile = user ?? {};
  return {
    id: s(row.id),
    userId: s(row.user_id),
    companyName: s(row.company_name),
    slug: s(row.slug),
    tagline: s(row.tagline),
    description: s(row.description),
    location: s(row.location) || s(profile.city),
    country: s(row.country) || s(profile.country),
    website: s(row.website) || null,
    foundedYear: row.founded === null || row.founded === undefined ? null : n(row.founded),
    specialties: s(row.specialties) || null,
    logoUrl: s(row.logo_url ?? row.logo) || null,
    heroImageUrl: s(row.hero_image_url ?? row.cover) || null,
    verified: b(row.verified),
    address: s(row.address) || null,
    phone: s(row.phone) || null,
    contactName: s(row.contact_name) || s(profile.name) || null,
    businessType: s(row.business_type) || null,
    employees: s(row.employees) || null,
    certifications: splitList(row.certifications).join(", ") || null,
    createdAt: s(row.created_at),
    updatedAt: s(row.updated_at),
  };
}

export function mapUser(profile: Row, supplier?: Row | null): User {
  return {
    id: s(profile.id),
    email: s(profile.email),
    name: s(profile.name),
    role: s(profile.role, "BUYER").toUpperCase(),
    company: s(profile.company) || null,
    phone: s(profile.phone) || null,
    country: s(profile.country) || null,
    city: s(profile.city) || null,
    bio: s(profile.bio) || null,
    avatarUrl: s(profile.avatar_url ?? profile.avatar) || null,
    active: b(profile.active, true),
    createdAt: s(profile.created_at),
    updatedAt: s(profile.updated_at),
    supplierProfile: supplier ? mapSupplierProfile(supplier, profile) : null,
  };
}

export function mapBuyerSupplierRef(row: Row | null | undefined, profile?: Row | null): BuyerSupplierRef {
  if (!row) {
    if (profile) {
      return {
        id: s(profile.id),
        companyName: s(profile.company) || s(profile.name) || "Supplier",
        slug: s(profile.id),
        location: s(profile.city) || "",
        country: s(profile.country) || "",
        verified: false,
        logoUrl: null,
      };
    }
    return GENERAL_SUPPLIER_REF;
  }
  return {
    id: s(row.user_id ?? row.id),
    companyName: s(row.company_name) || s(profile?.company) || s(profile?.name) || "Supplier",
    slug: s(row.slug) || s(row.user_id ?? row.id),
    location: s(row.location) || s(profile?.city) || "",
    country: s(row.country) || s(profile?.country) || "",
    verified: b(row.verified),
    logoUrl: s(row.logo_url ?? row.logo) || null,
  };
}

export function mapAvailability(value: unknown): "IN_STOCK" | "LIMITED" | "ON_REQUEST" {
  const v = s(value, "ON_REQUEST").toUpperCase();
  if (v === "IN_STOCK") return "IN_STOCK";
  if (v === "LOW_STOCK" || v === "LIMITED" || v === "OUT_OF_STOCK") return "LIMITED";
  return "ON_REQUEST";
}

export function dbAvailability(value: unknown): "IN_STOCK" | "LOW_STOCK" | "ON_REQUEST" | "OUT_OF_STOCK" {
  const v = s(value, "ON_REQUEST").toUpperCase();
  if (v === "IN_STOCK") return "IN_STOCK";
  if (v === "LIMITED" || v === "LOW_STOCK") return "LOW_STOCK";
  if (v === "OUT_OF_STOCK") return "OUT_OF_STOCK";
  return "ON_REQUEST";
}

export type ProductContext = {
  categories: Map<string, Category>;
  profiles: Map<string, Row>;
  suppliers: Map<string, Row>;
  images: Map<string, string[]>;
};

export function mapProduct(row: Row, ctx: ProductContext): Product {
  const category = ctx.categories.get(s(row.category_id)) ?? {
    id: s(row.category_id),
    name: "Uncategorised",
    slug: "others",
    description: "",
    imageUrl: "",
    position: 0,
  };
  const supplierId = s(row.supplier_id);
  const ownerId = supplierId || s(row.created_by);
  const profile = ctx.profiles.get(ownerId);
  const supplierRow = supplierId ? ctx.suppliers.get(supplierId) : null;
  const supplier = mapUser(profile ?? { id: ownerId, name: "Hammer Industrial", email: "", role: "SUPPLIER", active: true }, supplierRow);
  const imageList = ctx.images.get(s(row.id)) ?? [];
  return {
    id: s(row.id),
    slug: s(row.slug),
    name: s(row.name),
    summary: s(row.summary),
    description: s(row.description),
    price: n(row.price),
    currency: s(row.currency, "CAD") || "CAD",
    moq: Math.max(1, n(row.moq, 1)),
    leadTime: s(row.lead_time, "Contact for lead time"),
    origin: s(row.origin) || null,
    status: s(row.status, "DRAFT").toUpperCase(),
    images: JSON.stringify(imageList),
    specifications: JSON.stringify(json<unknown[]>(row.specifications, [])),
    rejectionReason: s(row.rejection_reason) || null,
    views: n(row.views),
    featured: b(row.featured),
    partNumber: s(row.part_number) || undefined,
    manufacturer: s(row.manufacturer) || undefined,
    equipmentBrand: s(row.equipment_brand) || undefined,
    equipmentModel: s(row.equipment_model) || undefined,
    partType: s(row.part_type) || undefined,
    availability: mapAvailability(row.availability),
    submittedAt: row.submitted_at ? s(row.submitted_at) : null,
    reviewedAt: row.reviewed_at ? s(row.reviewed_at) : null,
    createdAt: s(row.created_at),
    updatedAt: s(row.updated_at),
    supplierId: supplierId || ownerId,
    categoryId: s(row.category_id),
    category,
    supplier: {
      id: supplier.id,
      name: supplier.name,
      email: supplier.email,
      company: supplier.company,
      country: supplier.country,
      createdAt: supplier.createdAt,
      active: supplier.active,
      supplierProfile: supplier.supplierProfile ?? null,
      products: [],
    },
  };
}

export function mapQuotationStatus(status: unknown): QuotationStatus {
  const v = s(status, "SUBMITTED").toUpperCase();
  if (v === "QUOTED") return "RESPONDED";
  if (v === "ACCEPTED") return "ACCEPTED";
  if (v === "DECLINED") return "DECLINED";
  if (v === "EXPIRED") return "EXPIRED";
  return "NEW";
}

export function mapLeadStatus(row: Row): QuotationLeadStatus {
  const status = s(row.status).toUpperCase();
  const lead = s(row.lead_status, "NEW").toUpperCase();
  if (status === "ACCEPTED" || status === "DECLINED" || status === "EXPIRED") return "CLOSED";
  if (lead === "REVIEWING") return "UNDER_REVIEW";
  if (lead === "QUOTED") {
    if (row.sent_at || row.sent_via) return "SENT_TO_CUSTOMER";
    return "PRICING_PREPARED";
  }
  if (lead === "CLOSED") return "CLOSED";
  return "NEW_REQUEST";
}

export function mapPricing(value: unknown): QuotationPricing | null {
  if (!value) return null;
  const raw = json<Row>(value, {});
  if (!Object.keys(raw).length) return null;
  return {
    items: Array.isArray(raw.items) ? raw.items.map((line: Row) => ({ itemId: s(line.itemId ?? line.id), unitPrice: n(line.unitPrice), total: n(line.total) })) : [],
    unitPrice: raw.unitPrice === undefined || raw.unitPrice === null || raw.unitPrice === "" ? null : n(raw.unitPrice),
    subtotal: n(raw.subtotal),
    shipping: n(raw.shipping ?? raw.shippingCost),
    taxRate: n(raw.taxRate),
    taxAmount: n(raw.taxAmount ?? raw.tax),
    total: n(raw.total),
    currency: s(raw.currency, "CAD") || "CAD",
    deliveryTime: s(raw.deliveryTime) || null,
    paymentTerms: s(raw.paymentTerms) || null,
    notes: s(raw.notes) || null,
    isDraft: b(raw.isDraft),
    preparedAt: s(raw.preparedAt) || null,
    updatedAt: s(raw.updatedAt) || null,
  };
}

export function mapQuotationItem(row: Row, index: number): QuotationItem {
  const metadata = json<Row>(row.metadata, {});
  const specs = Array.isArray(metadata.specifications) ? metadata.specifications : [];
  return {
    id: s(row.id) || `item-${index}`,
    productId: s(row.product_id) || null,
    name: s(row.product_name) || s(metadata.name) || "Quotation request",
    slug: s(metadata.slug) || null,
    partNumber: s(row.part_number) || s(metadata.partNumber) || null,
    manufacturer: s(metadata.manufacturer) || null,
    model: s(metadata.model) || null,
    quantity: Math.max(1, n(row.quantity, 1)),
    specifications: specs.map((spec: Row) => ({ label: s(spec.label), value: s(spec.value) })),
    image: s(metadata.image) || null,
    note: s(row.notes) || s(metadata.note) || null,
  };
}

export type QuotationContext = {
  items: Row[];
  profiles: Map<string, Row>;
  suppliers: Map<string, Row>;
  products: Map<string, Row>;
};

export function mapQuotation(row: Row, ctx: QuotationContext): SupplierQuotation {
  const items = ctx.items.filter((item) => s(item.quotation_id) === s(row.id)).map(mapQuotationItem);
  const firstProduct = row.product_id ? ctx.products.get(s(row.product_id)) : null;
  const pricing = mapPricing(row.pricing);
  const supplierProfile = row.supplier_id ? ctx.suppliers.get(s(row.supplier_id)) : null;
  const supplierRef = row.supplier_id ? mapBuyerSupplierRef(supplierProfile, ctx.profiles.get(s(row.supplier_id))) : null;
  const image = items.find((item) => item.image)?.image ?? (firstProduct ? productImage(firstProduct) : null);
  const slug = items.find((item) => item.slug)?.slug ?? s(firstProduct?.slug) ?? null;

  return {
    id: s(row.id),
    reference: s(row.reference),
    productId: s(row.product_id) || null,
    productName: s(row.product_name) || items[0]?.name || "Quotation request",
    productImage: image,
    productSlug: slug,
    partNumber: s(row.part_number) || items[0]?.partNumber || null,
    buyerName: s(row.buyer_name),
    buyerCompany: s(row.buyer_company),
    buyerEmail: s(row.buyer_email),
    buyerPhone: s(row.buyer_phone) || null,
    quantity: Math.max(1, n(row.quantity, 1)),
    message: s(row.message),
    deliveryLocation: s(row.destination) || null,
    requiredBy: s(row.required_by) || null,
    status: mapQuotationStatus(row.status),
    createdAt: s(row.created_at),
    respondedAt: row.responded_at ? s(row.responded_at) : null,
    quotedPrice: row.quoted_price === null || row.quoted_price === undefined ? null : n(row.quoted_price),
    quotedLeadTime: s(row.lead_time) || null,
    quotedAvailability: s(row.quoted_availability) || null,
    validUntil: row.valid_until ? s(row.valid_until) : null,
    responseMessage: s(row.supplier_note) || null,
    notes: s(row.message) || null,
    supplierId: s(row.supplier_id),
    buyerId: s(row.buyer_id) || null,
    inquiryId: s(row.inquiry_id) || null,
    quotedDelivery: pricing?.deliveryTime ?? s(row.lead_time) ?? null,
    quotedBy: (s(row.quoted_by).toUpperCase() as "ADMIN" | "SUPPLIER" | "") || null,
    adminDecision: (s(row.admin_decision).toUpperCase() as "APPROVED" | "REJECTED" | "") || null,
    adminDecisionAt: row.admin_decision_at ? s(row.admin_decision_at) : null,
    rejectionReason: s(row.rejection_reason) || null,
    orderId: s(row.order_id) || null,
    items,
    leadStatus: mapLeadStatus(row),
    isGuest: b(row.is_guest, !row.buyer_id),
    country: s(row.country) || null,
    pricing,
    internalNotes: s(row.internal_notes) || null,
    followUpAt: row.follow_up_at ? s(row.follow_up_at) : null,
    expiresAt: row.expires_at ? s(row.expires_at) : null,
    whatsAppOpenedAt: row.whats_app_opened_at ? s(row.whats_app_opened_at) : null,
    whatsAppSentAt: row.whats_app_sent_at ? s(row.whats_app_sent_at) : null,
    emailPreparedAt: row.email_prepared_at ? s(row.email_prepared_at) : null,
    emailSentAt: row.email_sent_at ? s(row.email_sent_at) : null,
    sentAt: row.sent_at ? s(row.sent_at) : null,
    sentVia: (s(row.sent_via).toUpperCase() as "WHATSAPP" | "EMAIL" | "DASHBOARD" | "OTHER" | "") || null,
    submissionId: s(row.submission_id) || null,
    linkedBuyerAt: row.linked_buyer_at ? s(row.linked_buyer_at) : null,
    linkedBy: s(row.linked_by) || null,
    // Attached only for internal mapping; stripped by views.
    ...({ supplierRef } as Row),
  };
}

export function buyerQuotationView(q: SupplierQuotation, ctx?: QuotationContext): BuyerQuotation {
  const { internalNotes: _internalNotes, linkedBy: _linkedBy, submissionId: _submissionId, ...safe } = q;
  const supplierRef = (q as Row).supplierRef as BuyerSupplierRef | null | undefined;
  const supplierProfile = q.supplierId && ctx ? ctx.suppliers.get(q.supplierId) : null;
  const profile = q.supplierId && ctx ? ctx.profiles.get(q.supplierId) : null;
  return {
    ...safe,
    items: q.items,
    pricing: q.pricing && !q.pricing.isDraft ? q.pricing : null,
    leadStatus: q.leadStatus ?? "NEW_REQUEST",
    isGuest: q.isGuest ?? !q.buyerId,
    supplierId: q.supplierId || "general",
    supplier: supplierRef ?? (q.supplierId && supplierProfile ? mapBuyerSupplierRef(supplierProfile, profile) : GENERAL_SUPPLIER_REF),
  };
}

export function adminQuotationView(q: SupplierQuotation): AdminQuotation {
  const supplierRef = (q as Row).supplierRef as BuyerSupplierRef | null | undefined;
  return {
    ...q,
    leadStatus: q.leadStatus ?? "NEW_REQUEST",
    isGuest: q.isGuest ?? !q.buyerId,
    supplierId: q.supplierId || "",
    supplier: supplierRef ?? null,
  };
}

export function mapOrderStatus(value: unknown): OrderStatus {
  const v = s(value, "PENDING").toUpperCase();
  if (["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"].includes(v)) return v as OrderStatus;
  return "PENDING";
}

export function mapPaymentStatus(value: unknown): PaymentStatus {
  const v = s(value, "UNPAID").toUpperCase();
  if (v === "PAID") return "PAID";
  if (v === "REFUNDED") return "REFUNDED";
  return "UNPAID";
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Order pending",
  CONFIRMED: "Order confirmed",
  PROCESSING: "Processing started",
  SHIPPED: "Order shipped",
  DELIVERED: "Order delivered",
  CANCELLED: "Order cancelled",
};

export type OrderContext = {
  items: Row[];
  events: Row[];
  profiles: Map<string, Row>;
  suppliers: Map<string, Row>;
  products: Map<string, Row>;
  productImages: Map<string, string[]>;
};

export function productImage(row: Row | null | undefined, ctx?: { images?: Map<string, string[]> }): string | null {
  if (!row) return null;
  const images = ctx?.images?.get(s(row.id));
  if (images?.length) return images[0];
  const direct = json<Row>(row.images, {});
  if (Array.isArray(direct)) return s(direct[0]) || null;
  return null;
}

export function mapOrder(row: Row, ctx: OrderContext): SupplierOrder {
  const items = ctx.items.filter((item) => s(item.order_id) === s(row.id));
  const first = items[0];
  const events: OrderEvent[] = ctx.events
    .filter((event) => s(event.order_id) === s(row.id))
    .map((event) => ({
      id: s(event.id),
      label: s(event.status) ? ORDER_STATUS_LABELS[mapOrderStatus(event.status)] : s(event.note) || "Order updated",
      at: s(event.created_at),
      note: s(event.note) || undefined,
    }));
  const supplierProfile = row.supplier_id ? ctx.suppliers.get(s(row.supplier_id)) : null;
  const supplierRef = row.supplier_id ? mapBuyerSupplierRef(supplierProfile, ctx.profiles.get(s(row.supplier_id))) : GENERAL_SUPPLIER_REF;
  const address = row.shipping_address;
  const shippingAddress = typeof address === "string"
    ? address
    : address && typeof address === "object"
      ? [address.recipient, address.phone, address.destination, address.country].filter(Boolean).join(", ")
      : "";
  const productId = s(first?.product_id ?? row.product_id);
  const images = ctx.productImages.get(productId) ?? [];
  const product = ctx.products.get(productId);
  const image = images[0] ?? productImage(product, { images: ctx.productImages }) ?? s((row as Row).product_image) ?? null;

  return {
    id: s(row.id),
    orderNumber: s(row.order_number),
    buyerName: s(row.buyer_name),
    buyerCompany: s(row.buyer_company),
    buyerEmail: s(row.buyer_email),
    buyerPhone: s(row.buyer_phone) || null,
    productId,
    productName: s(first?.product_name ?? row.product_name) || "Order item",
    productImage: image,
    partNumber: s(first?.part_number) || null,
    quantity: Math.max(1, n(first?.quantity ?? row.quantity, 1)),
    unitPrice: n(first?.unit_price ?? row.unit_price),
    total: n(row.total),
    currency: s(row.currency, "CAD") || "CAD",
    status: mapOrderStatus(row.status),
    paymentStatus: mapPaymentStatus(row.payment_status),
    placedAt: s(row.placed_at ?? row.created_at),
    expectedDelivery: null,
    deliveredAt: row.delivered_at ? s(row.delivered_at) : null,
    trackingNumber: s(row.tracking_number) || null,
    carrier: s(row.carrier) || null,
    shippingAddress,
    notes: s(row.notes) || null,
    events,
    supplierId: s(row.supplier_id),
    buyerId: s(row.buyer_id) || null,
    quotationId: s(row.quotation_id) || null,
    supplierName: supplierRef.companyName,
    supplierCompany: supplierRef.companyName,
    supplierSlug: supplierRef.slug,
    ...({ supplierRef } as Row),
  };
}

export function buyerOrderView(order: SupplierOrder, ctx?: OrderContext): BuyerOrder {
  const supplierRef = (order as Row).supplierRef as BuyerSupplierRef | undefined;
  const supplierProfile = order.supplierId && ctx ? ctx.suppliers.get(order.supplierId) : null;
  const profile = order.supplierId && ctx ? ctx.profiles.get(order.supplierId) : null;
  return {
    ...order,
    supplierId: order.supplierId || "general",
    supplier: supplierRef ?? (order.supplierId && supplierProfile ? mapBuyerSupplierRef(supplierProfile, profile) : GENERAL_SUPPLIER_REF),
  };
}

export function adminOrderView(order: SupplierOrder, ctx?: OrderContext): AdminOrder {
  const supplierRef = (order as Row).supplierRef as BuyerSupplierRef | null | undefined;
  const supplierProfile = order.supplierId && ctx ? ctx.suppliers.get(order.supplierId) : null;
  const profile = order.supplierId && ctx ? ctx.profiles.get(order.supplierId) : null;
  return {
    ...order,
    supplierId: order.supplierId || "",
    supplier: supplierRef ?? (order.supplierId && supplierProfile ? mapBuyerSupplierRef(supplierProfile, profile) : null),
  };
}

export function mapInquiry(row: Row, ctx: {
  products: Map<string, Row>;
  productImages: Map<string, string[]>;
  profiles: Map<string, Row>;
  suppliers: Map<string, Row>;
  quotations: Row[];
}): Inquiry {
  const metadata = json<Row>(row.metadata, {});
  const product = row.product_id ? ctx.products.get(s(row.product_id)) : null;
  const buyer = row.buyer_id ? ctx.profiles.get(s(row.buyer_id)) : null;
  const supplierProfile = row.supplier_id ? ctx.suppliers.get(s(row.supplier_id)) : null;
  const supplierProfileRow = row.supplier_id ? ctx.profiles.get(s(row.supplier_id)) : null;
  const quote = ctx.quotations.find((q) => s(q.inquiry_id) === s(row.id));
  const image = product ? (ctx.productImages.get(s(product.id))?.[0] ?? productImage(product, { images: ctx.productImages })) : null;
  return {
    id: s(row.id),
    productId: s(row.product_id),
    buyerId: s(row.buyer_id),
    supplierId: s(row.supplier_id),
    name: s(row.name),
    email: s(row.email),
    company: s(row.company) || null,
    quantity: n(row.quantity, 1),
    message: s(row.message),
    attachmentName: s(metadata.attachmentName) || null,
    partNumber: s(metadata.partNumber) || s(product?.part_number) || null,
    phone: s(row.phone) || null,
    deliveryLocation: s(metadata.deliveryLocation) || null,
    timeline: s(metadata.timeline) || null,
    partPreference: s(metadata.partPreference) || null,
    shippingMethod: s(metadata.shippingMethod) || null,
    productNote: s(metadata.productNote) || null,
    requestNotes: s(metadata.requestNotes) || null,
    quoteRef: s(metadata.quoteRef) || s(quote?.reference) || null,
    status: s(row.status, "NEW").toUpperCase(),
    createdAt: s(row.created_at),
    quotation: quote ? {
      id: s(quote.id),
      reference: s(quote.reference),
      status: mapQuotationStatus(quote.status),
      adminDecision: (s(quote.admin_decision).toUpperCase() as "APPROVED" | "REJECTED" | "") || null,
      quotedPrice: quote.quoted_price === null || quote.quoted_price === undefined ? null : n(quote.quoted_price),
      quotedLeadTime: s(quote.lead_time) || null,
      rejectionReason: s(quote.rejection_reason) || null,
      respondedAt: quote.responded_at ? s(quote.responded_at) : null,
    } : null,
    product: product ? { id: s(product.id), name: s(product.name), slug: s(product.slug), image } : undefined,
    buyer: buyer ? { id: s(buyer.id), name: s(buyer.name), email: s(buyer.email), company: s(buyer.company) || null } : undefined,
    supplier: supplierProfileRow ? {
      id: s(supplierProfileRow.id),
      name: s(supplierProfileRow.name),
      company: s(supplierProfile?.company_name ?? supplierProfileRow.company) || null,
      supplierProfile: supplierProfile ? mapSupplierProfile(supplierProfile, supplierProfileRow) : null,
    } : undefined,
  };
}

export function mapMessage(row: Row): SupplierMessage {
  const role = s(row.sender_role).toUpperCase();
  return {
    id: s(row.id),
    sender: role === "SUPPLIER" ? "SUPPLIER" : "BUYER",
    body: s(row.body),
    at: s(row.created_at),
    read: b(row.read),
  };
}

export function mapConversation(row: Row, messages: Row[], side: "SUPPLIER" | "BUYER" = "SUPPLIER"): SupplierConversation {
  const mapped = messages.filter((m) => s(m.conversation_id) === s(row.id)).map(mapMessage);
  const unread = side === "SUPPLIER" ? n(row.unread_for_supplier) > 0 : n(row.unread_for_buyer) > 0;
  return {
    id: s(row.id),
    subject: s(row.subject) || "Conversation",
    orderId: s(row.order_id) || null,
    quotationId: s(row.quotation_id) || null,
    buyerName: s(row.buyer_name),
    buyerCompany: s(row.buyer_company) || s(row.buyer_name) || s(row.buyer_email),
    buyerEmail: s(row.buyer_email),
    productName: s(row.subject) || null,
    lastMessageAt: s(row.last_message_at ?? row.updated_at ?? row.created_at),
    unread: unread || mapped.some((message) => !message.read && message.sender === "BUYER" && side === "SUPPLIER"),
    messages: mapped,
    supplierId: s(row.supplier_id),
    buyerId: s(row.buyer_id) || null,
  };
}

export function mapNotification(row: Row): SupplierNotification {
  const type = s(row.type, "SYSTEM").toUpperCase();
  const allowed = ["ORDER", "QUOTATION", "MESSAGE", "PRODUCT", "PAYMENT", "SYSTEM"];
  return {
    id: s(row.id),
    type: (allowed.includes(type) ? type : "SYSTEM") as SupplierNotification["type"],
    title: s(row.title),
    body: s(row.message),
    createdAt: s(row.created_at),
    read: b(row.read),
    href: s(row.link) || null,
  };
}

export function mapPayout(row: Row): SupplierPayout {
  const status = s(row.status, "PENDING").toUpperCase();
  const amount = n(row.amount);
  return {
    id: s(row.id),
    reference: s(row.reference),
    amount,
    fee: 0,
    net: amount,
    status: (status === "REJECTED" ? "FAILED" : status) as SupplierPayout["status"],
    method: s(row.method, "Bank Transfer"),
    requestedAt: s(row.requested_at),
    paidAt: row.processed_at ? s(row.processed_at) : null,
    note: s(row.note) || null,
  };
}

export function defaultSettings(): SupplierSettings {
  return {
    emailNotifications: true,
    orderAlerts: true,
    quoteAlerts: true,
    messageAlerts: true,
    productAlerts: true,
    marketing: false,
    currency: "CAD",
    timezone: "America/Edmonton",
    language: "en-CA",
    minOrderValue: null,
    autoReply: false,
  };
}

export function mapSettings(row: Row | null | undefined): SupplierSettings {
  if (!row) return defaultSettings();
  return {
    emailNotifications: b(row.email_notifications ?? row.notify_new_leads, true),
    orderAlerts: b(row.notify_orders ?? row.order_alerts, true),
    quoteAlerts: b(row.notify_quotes ?? row.quote_alerts, true),
    messageAlerts: b(row.notify_messages ?? row.message_alerts, true),
    productAlerts: b(row.notify_products ?? row.product_alerts, true),
    marketing: b(row.marketing),
    currency: s(row.currency, "CAD") || "CAD",
    timezone: s(row.timezone, "America/Edmonton") || "America/Edmonton",
    language: s(row.language, "en-CA") || "en-CA",
    minOrderValue: row.min_order_value === null || row.min_order_value === undefined ? null : n(row.min_order_value),
    autoReply: b(row.auto_reply ?? row.auto_quote_reply),
  };
}

export function mapActivity(row: Row, profiles?: Map<string, Row>): ActivityLog {
  const actor = row.actor_id ? profiles?.get(s(row.actor_id)) : null;
  const detail = json<Row>(row.detail, {});
  return {
    id: s(row.id),
    type: s(row.entity_type) || s(row.action).split(".")[0].toUpperCase() || "SYSTEM",
    message: s(detail.message) || s(row.action),
    actorId: s(row.actor_id) || null,
    productId: s(row.entity_type) === "product" ? s(row.entity_id) || null : s(detail.productId) || null,
    createdAt: s(row.created_at),
    actor: actor ? { id: s(actor.id), name: s(actor.name) } : null,
  };
}

export function mapLeadUser(groups: { key: string; rows: Row[] }): AdminLeadUser {
  const rows = [...groups.rows].sort((a, b) => new Date(s(b.created_at)).getTime() - new Date(s(a.created_at)).getTime());
  const latest = rows[0];
  const first = rows[rows.length - 1];
  const email = s(rows.map((row) => s(row.buyer_email)).find(Boolean)).toLowerCase();
  const company = rows.map((row) => s(row.buyer_company)).find((value) => value && value !== "Individual buyer") ?? rows.map((row) => s(row.buyer_company)).find(Boolean) ?? null;
  const name = rows.map((row) => s(row.buyer_name)).find(Boolean) || email.split("@")[0];
  const statusOf = (row: Row) => mapLeadStatus(row);
  return {
    id: groups.key,
    name,
    email,
    phone: rows.map((row) => s(row.buyer_phone)).find(Boolean) ?? null,
    company,
    country: rows.map((row) => s(row.country || row.destination)).find(Boolean) ?? null,
    requestCount: rows.length,
    totalQuantity: rows.reduce((sum, row) => sum + Math.max(1, n(row.quantity, 1)), 0),
    openRequests: rows.filter((row) => !["SENT_TO_CUSTOMER", "CLOSED"].includes(statusOf(row))).length,
    latestRequestId: s(latest.id),
    latestReference: s(latest.reference),
    latestRequestProduct: s(latest.product_name) || "Quotation request",
    latestRequestAt: s(latest.created_at),
    latestLeadStatus: statusOf(latest),
    firstRequestAt: s(first.created_at),
  };
}

export function leadCustomerKey(row: Row): string {
  const normalizeName = s(row.buyer_name).replace(/\s+/g, " ").toLowerCase();
  const normalizeEmail = s(row.buyer_email).toLowerCase();
  const digits = s(row.buyer_phone).replace(/\D/g, "");
  const normalizePhone = digits.startsWith("00") ? digits.slice(2) : digits;
  return JSON.stringify([normalizeName, normalizeEmail, normalizePhone]);
}

export function mapSupplierRecord(profile: Row, supplier: Row | null, metrics: AdminSupplierRecord["metrics"]): AdminSupplierRecord {
  const user = mapUser(profile, supplier);
  return {
    ...user,
    supplierProfile: user.supplierProfile ?? mapSupplierProfile(supplier ?? { user_id: user.id, company_name: user.company ?? user.name, slug: user.id, created_at: user.createdAt, updated_at: user.updatedAt }, profile),
    metrics,
  };
}

export function mapBuyerRecord(profile: Row, metrics: AdminBuyerRecord["metrics"]): AdminBuyerRecord {
  const user = mapUser(profile);
  return { ...user, metrics };
}
