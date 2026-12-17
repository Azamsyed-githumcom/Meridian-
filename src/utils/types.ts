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
  createdAt: string;
  updatedAt: string;
  user?: {
    products: { id: string; price?: number }[] | Product[];
  };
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
  product?: {
    id: string;
    name: string;
    slug: string;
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
