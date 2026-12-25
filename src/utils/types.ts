/** Shared API response types */

export type ApiState = {
  status: "idle" | "pending" | "success" | "error";
  message?: string;
  errors?: Record<string, string[]>;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  position: number;
  isActive?: boolean;
  subcategories?: string[];
  products?: { id: string }[];
  _count?: { products: number };
};

export type SupplierProfile = {
  id: string;
  userId: string;
  companyName: string;
  slug: string;
  tagline: string;
  description: string;
  location: string;
  country: string;
  website: string | null;
  foundedYear: number | null;
  specialties: string | null;
  logoUrl: string | null;
  heroImageUrl: string | null;
  verified: boolean;
  address?: string | null;
  phone?: string | null;
  contactName?: string | null;
  businessType?: string | null;
  employees?: string | null;
  certifications?: string | null;
  createdAt: string;
  updatedAt: string;
  user?: {
    products: { id: string; price?: number }[] | Product[];
  };
};

export type ProductStatus = "DRAFT" | "PENDING" | "APPROVED" | "REJECTED";

export type OrderStatus = "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PAID" | "REFUNDED";

export type OrderEvent = {
  id: string;
  label: string;
  at: string;
  note?: string;
};

export type SupplierOrder = {
  id: string;
  orderNumber: string;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerPhone?: string | null;
  productId: string;
  productName: string;
  productImage: string | null;
  partNumber?: string | null;
  quantity: number;
  unitPrice: number;
  total: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  placedAt: string;
  expectedDelivery: string | null;
  deliveredAt?: string | null;
  trackingNumber?: string | null;
  carrier?: string | null;
  shippingAddress: string;
  notes?: string | null;
  events: OrderEvent[];
  supplierId?: string;
  buyerId?: string | null;
  quotationId?: string | null;
  supplierName?: string;
  supplierCompany?: string;
  supplierSlug?: string;
};

export type QuotationStatus = "NEW" | "RESPONDED" | "ACCEPTED" | "DECLINED" | "EXPIRED";

export type QuotationLeadStatus =
  | "NEW_REQUEST"
  | "UNDER_REVIEW"
  | "PRICING_PREPARED"
  | "SENT_TO_CUSTOMER"
  | "FOLLOW_UP_REQUIRED"
  | "CLOSED";

export type QuotationSpec = { label: string; value: string };

export type QuotationItem = {
  id: string;
  productId?: string | null;
  name: string;
  slug?: string | null;
  partNumber?: string | null;
  manufacturer?: string | null;
  model?: string | null;
  quantity: number;
  specifications?: QuotationSpec[];
  image?: string | null;
  note?: string | null;
};

export type QuotationPricingLine = {
  itemId: string;
  unitPrice: number;
  total: number;
};

export type QuotationPricing = {
  items: QuotationPricingLine[];
  unitPrice?: number | null;
  subtotal: number;
  shipping: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  currency: string;
  deliveryTime?: string | null;
  paymentTerms?: string | null;
  notes?: string | null;
  isDraft: boolean;
  preparedAt?: string | null;
  updatedAt?: string | null;
};

export type SupplierQuotation = {
  id: string;
  reference: string;
  productId: string | null;
  productName: string;
  productImage?: string | null;
  productSlug?: string | null;
  partNumber?: string | null;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerPhone?: string | null;
  quantity: number;
  message: string;
  deliveryLocation?: string | null;
  requiredBy?: string | null;
  status: QuotationStatus;
  createdAt: string;
  respondedAt?: string | null;
  quotedPrice?: number | null;
  quotedLeadTime?: string | null;
  quotedAvailability?: string | null;
  validUntil?: string | null;
  responseMessage?: string | null;
  notes?: string | null;
  supplierId?: string;
  buyerId?: string | null;
  inquiryId?: string | null;
  quotedDelivery?: string | null;
  quotedBy?: "ADMIN" | "SUPPLIER" | null;
  adminDecision?: "APPROVED" | "REJECTED" | null;
  adminDecisionAt?: string | null;
  rejectionReason?: string | null;
  orderId?: string | null;
  // Direct admin-to-customer quotation workflow
  items?: QuotationItem[];
  leadStatus?: QuotationLeadStatus;
  isGuest?: boolean;
  country?: string | null;
  pricing?: QuotationPricing | null;
  internalNotes?: string | null;
  followUpAt?: string | null;
  expiresAt?: string | null;
  whatsAppOpenedAt?: string | null;
  whatsAppSentAt?: string | null;
  emailPreparedAt?: string | null;
  emailSentAt?: string | null;
  sentAt?: string | null;
  sentVia?: "WHATSAPP" | "EMAIL" | "DASHBOARD" | "OTHER" | null;
  submissionId?: string | null;
  linkedBuyerAt?: string | null;
  linkedBy?: string | null;
};

export type SupplierMessage = {
  id: string;
  sender: "BUYER" | "SUPPLIER";
  body: string;
  at: string;
  read: boolean;
};

export type SupplierConversation = {
  id: string;
  subject: string;
  orderId?: string | null;
  quotationId?: string | null;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  productName?: string | null;
  lastMessageAt: string;
  unread: boolean;
  messages: SupplierMessage[];
  supplierId?: string;
  buyerId?: string | null;
};

export type PayoutStatus = "PENDING" | "PROCESSING" | "PAID" | "FAILED";

export type SupplierPayout = {
  id: string;
  reference: string;
  amount: number;
  fee: number;
  net: number;
  status: PayoutStatus;
  method: string;
  requestedAt: string;
  paidAt?: string | null;
  note?: string | null;
};

export type SupplierNotification = {
  id: string;
  type: "ORDER" | "QUOTATION" | "MESSAGE" | "PRODUCT" | "PAYMENT" | "SYSTEM";
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  href?: string | null;
};

export type SupplierSettings = {
  emailNotifications: boolean;
  orderAlerts: boolean;
  quoteAlerts: boolean;
  messageAlerts: boolean;
  productAlerts: boolean;
  marketing: boolean;
  currency: string;
  timezone: string;
  language: string;
  minOrderValue: number | null;
  autoReply: boolean;
};

export type SupplierWorkspaceData = {
  orders: SupplierOrder[];
  quotations: SupplierQuotation[];
  conversations: SupplierConversation[];
  payouts: SupplierPayout[];
  notifications: SupplierNotification[];
  settings: SupplierSettings;
};

export type SupplierOverview = {
  metrics: {
    totalProducts: number;
    published: number;
    pending: number;
    rejected: number;
    drafts: number;
    totalOrders: number;
    totalRevenue: number;
    pendingQuotations: number;
    unreadMessages: number;
    productsSold: number;
    conversionRate: number;
  };
  revenueSeries: { label: string; revenue: number; orders: number }[];
  orderStatus: { status: OrderStatus; count: number }[];
  productPerformance: {
    id: string;
    name: string;
    image: string | null;
    status: string;
    views: number;
    orders: number;
    revenue: number;
  }[];
  recentOrders: SupplierOrder[];
  activities: ActivityLog[];
  notifications: SupplierNotification[];
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  price: number;
  currency: string;
  moq: number;
  leadTime: string;
  origin: string | null;
  status: string;
  images: string; // JSON string
  specifications: string; // JSON string
  rejectionReason: string | null;
  views: number;
  featured: boolean;
  partNumber?: string;
  manufacturer?: string;
  equipmentBrand?: string;
  equipmentModel?: string;
  partType?: string;
  availability?: "IN_STOCK" | "LIMITED" | "ON_REQUEST";
  submittedAt: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  supplierId: string;
  categoryId: string;
  category: Category;
  supplier: {
    id: string;
    name: string;
    email: string;
    company: string | null;
    country: string | null;
    createdAt: string;
    active: boolean;
    supplierProfile: SupplierProfile | null;
    products?: { id: string }[];
  };
};

export type InquiryQuotationSummary = {
  id: string;
  reference: string;
  status: string;
  adminDecision?: "APPROVED" | "REJECTED" | null;
  quotedPrice?: number | null;
  quotedLeadTime?: string | null;
  rejectionReason?: string | null;
  respondedAt?: string | null;
};

export type Inquiry = {
  id: string;
  productId: string;
  buyerId: string;
  supplierId: string;
  name: string;
  email: string;
  company: string | null;
  quantity: number | null;
  message: string;
  attachmentName?: string | null;
  partNumber?: string | null;
  phone?: string | null;
  deliveryLocation?: string | null;
  timeline?: string | null;
  partPreference?: string | null;
  shippingMethod?: string | null;
  productNote?: string | null;
  requestNotes?: string | null;
  quoteRef?: string | null;
  status: string;
  createdAt: string;
  quotation?: InquiryQuotationSummary | null;
  product?: {
    id: string;
    name: string;
    slug: string;
    image?: string | null;
  };
  buyer?: {
    id: string;
    name: string;
    email: string;
    company: string | null;
  };
  supplier?: {
    id: string;
    name: string;
    company: string | null;
    supplierProfile?: SupplierProfile | null;
  };
};

export type BuyerSupplierRef = {
  id: string;
  companyName: string;
  slug: string;
  location: string;
  country: string;
  verified: boolean;
  logoUrl: string | null;
};

export type BuyerOrder = SupplierOrder & {
  supplierId: string;
  supplier: BuyerSupplierRef;
};

export type BuyerQuotation = SupplierQuotation & {
  supplierId: string;
  supplier: BuyerSupplierRef;
  productSlug?: string | null;
};

export type BuyerOverview = {
  metrics: {
    openInquiries: number;
    respondedQuotes: number;
    activeOrders: number;
    totalOrders: number;
    totalSpend: number;
    inTransit: number;
  };
  recentInquiries: Inquiry[];
  recentQuotations: BuyerQuotation[];
  recentOrders: BuyerOrder[];
  recommendedProducts: Product[];
};

export type BuyerNavCounts = {
  openInquiries: number;
  quotesReady: number;
  activeOrders: number;
};

export type ActivityLog = {
  id: string;
  type: string;
  message: string;
  actorId: string | null;
  productId: string | null;
  createdAt: string;
  actor?: {
    id: string;
    name: string;
  } | null;
};

export type AdminOverview = {
  metrics: {
    pending: number;
    approved: number;
    rejected: number;
    drafts: number;
    totalProducts: number;
    suppliers: number;
    verifiedSuppliers: number;
    buyers: number;
    openInquiries: number;
    totalInquiries: number;
    totalViews: number;
    featured: number;
    orderCount: number;
    orderValue: number;
    pendingBuyerQuotes: number;
    pendingGuestQuotes: number;
    pendingRegisteredBuyerQuotes: number;
    totalGuestQuotes: number;
    totalRegisteredBuyerQuotes: number;
    respondedBuyerQuotes: number;
    acceptedBuyerQuotes: number;
    totalQuotations: number;
    totalOrders: number;
    activeOrders: number;
    activeSuppliers: number;
    activeBuyers: number;
  };
  pending: Product[];
  pendingBuyerQuotations: BuyerQuotation[];
  recentOrders: SupplierOrder[];
  notifications: SupplierNotification[];
  statusMix: { label: string; value: number }[];
  availabilityMix: { label: string; value: number }[];
  monthlyActivity: { label: string; orders: number; revenue: number }[];
  categoryMix: {
    id: string;
    name: string;
    slug: string;
    total: number;
    approved: number;
    pending: number;
    views: number;
    share: number;
  }[];
  topSuppliers: {
    id: string;
    slug: string;
    name: string;
    contact: string;
    location: string;
    country: string;
    verified: boolean;
    products: number;
    approved: number;
    pending: number;
    views: number;
    orders: number;
    orderValue: number;
    openQuotes: number;
  }[];
  activity: ActivityLog[];
};

export type User = {
  id: string;
  email: string;
  name: string;
  role: string;
  company: string | null;
  phone: string | null;
  country: string | null;
  city: string | null;
  bio: string | null;
  avatarUrl: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  supplierProfile?: SupplierProfile | null;
  _count?: { products: number; inquiries: number };
};


export type AdminNavCounts = {
  pendingProducts: number;
  pendingBuyerQuotes: number;
  pendingGuestQuotes: number;
  pendingRegisteredBuyerQuotes: number;
};

export type AdminSupplierRecord = User & {
  supplierProfile: SupplierProfile;
  metrics: {
    products: number;
    approved: number;
    pending: number;
    orders: number;
    orderValue: number;
    openQuotes: number;
  };
};

export type AdminBuyerRecord = User & {
  metrics: {
    inquiries: number;
    quotations: number;
    orders: number;
    orderValue: number;
  };
};

export type AdminQuotation = SupplierQuotation & {
  supplierId: string;
  supplier: BuyerSupplierRef | null;
  productSlug?: string | null;
};

export type AdminLeadUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  country: string | null;
  requestCount: number;
  totalQuantity: number;
  openRequests: number;
  latestRequestId: string;
  latestReference: string;
  latestRequestProduct: string;
  latestRequestAt: string;
  latestLeadStatus: QuotationLeadStatus;
  firstRequestAt: string;
};

export type AdminOrder = SupplierOrder & {
  supplierId: string;
  supplier: BuyerSupplierRef | null;
};
