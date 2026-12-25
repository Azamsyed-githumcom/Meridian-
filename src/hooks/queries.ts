import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/auth.js";
import { api } from "@/utils/api.js";
import type {
  BuyerNavCounts,
  BuyerOrder,
  BuyerOverview,
  BuyerQuotation,
  Category,
  Inquiry,
  Product,
  SupplierConversation,
  SupplierOrder,
  SupplierOverview,
  SupplierPayout,
  SupplierProfile,
  SupplierQuotation,
  SupplierSettings,
} from "@/utils/types.js";

type SupplierNavCounts = {
  pendingProducts: number;
  rejectedProducts: number;
  activeOrders: number;
  pendingQuotations: number;
  unreadMessages: number;
};

type SupplierProductPage = {
  products: Product[];
  counts: { ALL: number; APPROVED: number; PENDING: number; REJECTED: number; DRAFT: number };
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

type SupplierOrderPage = {
  orders: SupplierOrder[];
  counts: Record<string, number>;
  summary: { total: number; revenue: number; open: number };
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

type SupplierPayments = {
  summary: {
    grossRevenue: number;
    platformFee: number;
    netEarnings: number;
    paidOut: number;
    pendingPayout: number;
    availableBalance: number;
    unpaid: number;
  };
  currency: string;
  payouts: SupplierPayout[];
  monthlyEarnings: { label: string; revenue: number; orders: number }[];
  transactions: SupplierOrder[];
};

type SupplierQuotationPage = {
  quotations: SupplierQuotation[];
  counts: Record<string, number>;
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

function buyerKey(userId: string | undefined, ...parts: unknown[]) {
  return ["buyer", userId ?? "anonymous", ...parts] as const;
}

function supplierKey(userId: string | undefined, ...parts: unknown[]) {
  return ["supplier", userId ?? "anonymous", ...parts] as const;
}

export function useBuyerNavCounts() {
  const { user } = useAuth();
  return useQuery({
    queryKey: buyerKey(user?.id, "nav"),
    queryFn: () => api.get<BuyerNavCounts>("/buyer/nav"),
    enabled: Boolean(user?.id),
    staleTime: 60_000,
  });
}

export function useBuyerOverview() {
  const { user } = useAuth();
  return useQuery({
    queryKey: buyerKey(user?.id, "overview"),
    queryFn: () => api.get<BuyerOverview>("/buyer/overview"),
    enabled: Boolean(user?.id),
  });
}

export function useBuyerInquiries() {
  const { user } = useAuth();
  return useQuery({
    queryKey: buyerKey(user?.id, "inquiries"),
    queryFn: () => api.get<{ inquiries: Inquiry[] }>("/inquiries/buyer"),
    enabled: Boolean(user?.id),
  });
}

export function useBuyerQuotations() {
  const { user } = useAuth();
  return useQuery({
    queryKey: buyerKey(user?.id, "quotations"),
    queryFn: () => api.get<{ quotations: BuyerQuotation[] }>("/buyer/quotations"),
    enabled: Boolean(user?.id),
  });
}

export function useBuyerOrders() {
  const { user } = useAuth();
  return useQuery({
    queryKey: buyerKey(user?.id, "orders"),
    queryFn: () => api.get<{ orders: BuyerOrder[] }>("/buyer/orders"),
    enabled: Boolean(user?.id),
  });
}

export function useSupplierNavCounts() {
  const { user } = useAuth();
  return useQuery({
    queryKey: supplierKey(user?.id, "nav"),
    queryFn: () => api.get<SupplierNavCounts>("/dashboard/nav"),
    enabled: Boolean(user?.id),
    staleTime: 60_000,
  });
}

export function useSupplierOverview() {
  const { user } = useAuth();
  return useQuery({
    queryKey: supplierKey(user?.id, "overview"),
    queryFn: () => api.get<SupplierOverview>("/dashboard/overview"),
    enabled: Boolean(user?.id),
  });
}

export function useSupplierInquiries() {
  const { user } = useAuth();
  return useQuery({
    queryKey: supplierKey(user?.id, "inquiries"),
    queryFn: () => api.get<{ inquiries: Inquiry[] }>("/inquiries/supplier"),
    enabled: Boolean(user?.id),
  });
}

export function useSupplierMessages() {
  const { user } = useAuth();
  return useQuery({
    queryKey: supplierKey(user?.id, "messages"),
    queryFn: () => api.get<{ conversations: SupplierConversation[]; unread: number }>("/dashboard/messages"),
    enabled: Boolean(user?.id),
  });
}

export function useSupplierPayments() {
  const { user } = useAuth();
  return useQuery({
    queryKey: supplierKey(user?.id, "payments"),
    queryFn: () => api.get<SupplierPayments>("/dashboard/payments"),
    enabled: Boolean(user?.id),
  });
}

export function useSupplierSettings() {
  const { user } = useAuth();
  return useQuery({
    queryKey: supplierKey(user?.id, "settings"),
    queryFn: () => api.get<{ settings: SupplierSettings }>("/dashboard/settings"),
    enabled: Boolean(user?.id),
  });
}

export function useSupplierProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: supplierKey(user?.id, "profile"),
    queryFn: () => api.get<{ profile: SupplierProfile | null; completion: number }>("/dashboard/profile"),
    enabled: Boolean(user?.id),
  });
}

export function useSupplierOrder(orderId: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: supplierKey(user?.id, "order", orderId),
    queryFn: () => api.get<{ order: SupplierOrder }>(`/dashboard/orders/${orderId}`),
    enabled: Boolean(user?.id && orderId),
  });
}

function filterParams(filters: { status?: string; q?: string }) {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== "ALL") params.set("status", filters.status);
  if (filters.q) params.set("q", filters.q);
  return params;
}

export function useSupplierProductsInfinite(filters: { status?: string; q?: string }) {
  const { user } = useAuth();
  return useInfiniteQuery({
    queryKey: supplierKey(user?.id, "products", filters.status ?? "ALL", filters.q ?? ""),
    queryFn: ({ pageParam }) => {
      const params = filterParams(filters);
      params.set("page", String(pageParam));
      return api.get<SupplierProductPage>(`/dashboard/products?${params.toString()}`);
    },
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    enabled: Boolean(user?.id),
    placeholderData: keepPreviousData,
  });
}

export function useSupplierOrdersInfinite(filters: { status?: string; q?: string }) {
  const { user } = useAuth();
  return useInfiniteQuery({
    queryKey: supplierKey(user?.id, "orders", filters.status ?? "ALL", filters.q ?? ""),
    queryFn: ({ pageParam }) => {
      const params = filterParams(filters);
      params.set("status", filters.status ?? "ALL");
      params.set("page", String(pageParam));
      return api.get<SupplierOrderPage>(`/dashboard/orders?${params.toString()}`);
    },
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    enabled: Boolean(user?.id),
    placeholderData: keepPreviousData,
  });
}

export function useSupplierQuotationsInfinite(filters: { status?: string; q?: string }) {
  const { user } = useAuth();
  return useInfiniteQuery({
    queryKey: supplierKey(user?.id, "quotations", filters.status ?? "ALL", filters.q ?? ""),
    queryFn: ({ pageParam }) => {
      const params = filterParams(filters);
      params.set("page", String(pageParam));
      return api.get<SupplierQuotationPage>(`/dashboard/quotations?${params.toString()}`);
    },
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    enabled: Boolean(user?.id),
    placeholderData: keepPreviousData,
  });
}

export function useSupplierProduct(productId: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: supplierKey(user?.id, "product", productId),
    queryFn: () => api.get<{ product: Product; categories: Category[] }>(`/dashboard/products/${productId}`),
    enabled: Boolean(user?.id && productId),
  });
}
