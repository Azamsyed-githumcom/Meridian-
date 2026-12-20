import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo.js";
import { WorkspaceShell } from "@/components/WorkspaceShell.js";
import { useAuth } from "@/hooks/auth.js";
import type { NavItem } from "@/components/WorkspaceNav.js";
import {
  AlertTriangleIcon,
  DashboardIcon,
  FilePlusIcon,
  HourglassIcon,
  MailIcon,
  OrdersIcon,
  PackageIcon,
  QuoteIcon,
  SettingsIcon,
  StoreIcon,
  WalletIcon,
} from "@/components/Icons.js";
import { api } from "@/utils/api.js";

type NavCounts = {
  pendingProducts?: number;
  rejectedProducts?: number;
  activeOrders?: number;
  pendingQuotations?: number;
  unreadMessages?: number;
};

function buildNavItems(counts: NavCounts): NavItem[] {
  return [
    { href: "/dashboard", label: "Overview", icon: DashboardIcon, group: "Workspace", exact: true },
    { href: "/dashboard/products", label: "My Products", icon: PackageIcon, group: "Workspace" },
    { href: "/dashboard/products/new", label: "Add New Product", icon: FilePlusIcon, group: "Workspace", exact: true },
    {
      href: "/dashboard/products/pending",
      label: "Pending Approval",
      icon: HourglassIcon,
      group: "Catalogue",
      badge: counts.pendingProducts,
      exact: true,
    },
    {
      href: "/dashboard/products/rejected",
      label: "Rejected Products",
      icon: AlertTriangleIcon,
      group: "Catalogue",
      badge: counts.rejectedProducts,
      exact: true,
    },
    { href: "/dashboard/orders", label: "Orders", icon: OrdersIcon, group: "Sales", badge: counts.activeOrders },
    {
      href: "/dashboard/quotations",
      label: "Quotations / RFQs",
      icon: QuoteIcon,
      group: "Sales",
      badge: counts.pendingQuotations,
    },
    { href: "/dashboard/messages", label: "Messages", icon: MailIcon, group: "Sales", badge: counts.unreadMessages },
    { href: "/dashboard/payments", label: "Payments & Earnings", icon: WalletIcon, group: "Finance" },
    { href: "/dashboard/profile", label: "Store Profile", icon: StoreIcon, group: "Account" },
    { href: "/dashboard/settings", label: "Settings", icon: SettingsIcon, group: "Account" },
  ];
}

export function DashboardLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [counts, setCounts] = useState<NavCounts>({});
  const companyName = user?.supplierProfile?.companyName ?? user?.company ?? user?.name ?? "Supplier";

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      api
        .get<NavCounts>("/dashboard/nav")
        .then((next) => {
          if (alive) setCounts(next);
        })
        .catch(() => undefined);
    };
    refresh();
    window.addEventListener("sd:nav-refresh", refresh);
    return () => {
      alive = false;
      window.removeEventListener("sd:nav-refresh", refresh);
    };
  }, [pathname]);

  return (
    <WorkspaceShell
      tone="supplier"
      workspaceName={companyName}
      workspaceNote={user?.email ?? ""}
      items={buildNavItems(counts)}
    >
      <Suspense
        fallback={
          <div className="ns-route-loading" aria-live="polite" aria-label="Loading page">
            <BrandLogo className="ns-route-loading__logo" />
          </div>
        }
      >
        <Outlet />
      </Suspense>
    </WorkspaceShell>
  );
}
