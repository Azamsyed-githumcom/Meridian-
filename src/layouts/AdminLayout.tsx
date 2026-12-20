import { Suspense, useCallback, useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo.js";
import { WorkspaceShell } from "@/components/WorkspaceShell.js";
import { useAuth } from "@/hooks/auth.js";
import { api } from "@/utils/api.js";
import { BoxesIcon, CompassIcon, DashboardIcon, OrdersIcon, PackageIcon, QuoteIcon, StoreIcon, UserIcon } from "@/components/Icons.js";
import type { NavItem } from "@/components/WorkspaceNav.js";
import type { AdminNavCounts } from "@/utils/types.js";

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: DashboardIcon, group: "Operations", exact: true },
  { href: "/admin/supplier-quotations", label: "Supplier quotations", icon: QuoteIcon, group: "Operations" },
  { href: "/admin/buyer-quotations", label: "Buyer quotations", icon: BoxesIcon, group: "Operations" },
  { href: "/admin/suppliers", label: "Suppliers", icon: StoreIcon, group: "Directory" },
  { href: "/admin/buyers", label: "Buyers", icon: UserIcon, group: "Directory" },
  { href: "/admin/products", label: "Products", icon: PackageIcon, group: "Catalogue" },
  { href: "/admin/categories", label: "Categories", icon: CompassIcon, group: "Catalogue" },
  { href: "/admin/orders", label: "Orders", icon: OrdersIcon, group: "Commerce" },
];

export function AdminLayout() {
  const { user } = useAuth();
  const [counts, setCounts] = useState<AdminNavCounts>({ pendingProducts: 0, pendingBuyerQuotes: 0 });

  const load = useCallback(() => {
    api.get<AdminNavCounts>("/admin/nav").then(setCounts).catch(() => {
      api.get<{ metrics: { pending: number; pendingBuyerQuotes?: number } }>("/admin/overview")
        .then((r) => setCounts({ pendingProducts: r.metrics.pending ?? 0, pendingBuyerQuotes: r.metrics.pendingBuyerQuotes ?? 0 }))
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
    if (item.href === "/admin/buyer-quotations" && counts.pendingBuyerQuotes > 0) return { ...item, badge: counts.pendingBuyerQuotes };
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
