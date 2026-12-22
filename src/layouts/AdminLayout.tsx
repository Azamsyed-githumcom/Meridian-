import { Suspense, useCallback, useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo.js";
import { WorkspaceShell } from "@/components/WorkspaceShell.js";
import { useAuth } from "@/hooks/auth.js";
import { api } from "@/utils/api.js";
import { CompassIcon, DashboardIcon, HeadsetIcon, OrdersIcon, PackageIcon, ProfileIcon, QuoteIcon, ShieldCheck, StoreIcon, UserIcon } from "@/components/Icons.js";
import type { NavItem } from "@/components/WorkspaceNav.js";
import type { AdminNavCounts } from "@/utils/types.js";

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: DashboardIcon, group: "Operations", exact: true },
  { href: "/admin/lead-quotation", label: "Lead Quotation", icon: HeadsetIcon, group: "Lead desk" },
  { href: "/admin/lead-users", label: "Lead Users", icon: ProfileIcon, group: "Lead desk" },
  { href: "/admin/registered-buyers-quotations", label: "Registered Buyers Quotations", icon: ShieldCheck, group: "Registered buyers" },
  { href: "/admin/buyers", label: "Registered Buyers", icon: UserIcon, group: "Registered buyers" },
  { href: "/admin/suppliers", label: "Suppliers", icon: StoreIcon, group: "Directory" },
  { href: "/admin/supplier-quotations", label: "Supplier quotations", icon: QuoteIcon, group: "Directory" },
  { href: "/admin/products", label: "Products", icon: PackageIcon, group: "Catalogue" },
  { href: "/admin/categories", label: "Categories", icon: CompassIcon, group: "Catalogue" },
  { href: "/admin/orders", label: "Orders", icon: OrdersIcon, group: "Commerce" },
];

export function AdminLayout() {
  const { user } = useAuth();
  const [counts, setCounts] = useState<AdminNavCounts>({
    pendingProducts: 0,
    pendingBuyerQuotes: 0,
    pendingGuestQuotes: 0,
    pendingRegisteredBuyerQuotes: 0,
  });

  const load = useCallback(() => {
    api.get<AdminNavCounts>("/admin/nav").then(setCounts).catch(() => {
      api.get<{ metrics: { pending: number; pendingBuyerQuotes?: number } }>("/admin/overview")
        .then((r) => setCounts({
          pendingProducts: r.metrics.pending ?? 0,
          pendingBuyerQuotes: r.metrics.pendingBuyerQuotes ?? 0,
          pendingGuestQuotes: 0,
          pendingRegisteredBuyerQuotes: 0,
        }))
        .catch(() => undefined);
    });
  }, []);

  useEffect(() => {
    load();
    const onRefresh = () => load();
    window.addEventListener("hi:admin-nav-refresh", onRefresh);
    return () => window.removeEventListener("hi:admin-nav-refresh", onRefresh);
  }, [load]);

  const items = NAV_ITEMS.map((item) => {
    if (item.href === "/admin/supplier-quotations" && counts.pendingProducts > 0) return { ...item, badge: counts.pendingProducts };
    if (item.href === "/admin/lead-quotation" && counts.pendingGuestQuotes > 0) return { ...item, badge: counts.pendingGuestQuotes };
    if (item.href === "/admin/registered-buyers-quotations" && counts.pendingRegisteredBuyerQuotes > 0) return { ...item, badge: counts.pendingRegisteredBuyerQuotes };
    return item;
  });

  return (
    <WorkspaceShell tone="admin" workspaceName="Hammer Industrial Administration" workspaceNote={user?.email ?? ""} items={items}>
      <Suspense fallback={<div className="ns-route-loading" aria-live="polite" aria-label="Loading page"><BrandLogo className="ns-route-loading__logo" /></div>}>
        <Outlet />
      </Suspense>
    </WorkspaceShell>
  );
}
