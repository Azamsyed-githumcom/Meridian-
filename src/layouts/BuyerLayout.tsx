import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo.js";
import { WorkspaceShell } from "@/components/WorkspaceShell.js";
import { useAuth } from "@/hooks/auth.js";
import { useCart } from "@/hooks/cart.js";
import type { NavItem } from "@/components/WorkspaceNav.js";
import {
  CartIcon,
  DashboardIcon,
  OrdersIcon,
  PackageIcon,
  QuoteIcon,
  SendIcon,
  ShieldCheck,
  UserIcon,
} from "@/components/Icons.js";
import { api } from "@/utils/api.js";
import type { BuyerNavCounts } from "@/utils/types.js";

function buildNavItems(counts: BuyerNavCounts & { savedParts: number }): NavItem[] {
  return [
    { href: "/account", label: "Overview", icon: DashboardIcon, group: "Workspace", exact: true },
    {
      href: "/account/inquiries",
      label: "Quote requests",
      icon: QuoteIcon,
      group: "Sourcing",
      badge: counts.openInquiries,
    },
    {
      href: "/account/quotations",
      label: "Quote responses",
      icon: SendIcon,
      group: "Sourcing",
      badge: counts.quotesReady,
    },
    {
      href: "/account/orders",
      label: "Orders",
      icon: OrdersIcon,
      group: "Purchasing",
      badge: counts.activeOrders,
    },
    {
      href: "/account/saved",
      label: "Saved parts",
      icon: CartIcon,
      group: "Purchasing",
      badge: counts.savedParts,
    },
    { href: "/account/profile", label: "Profile", icon: UserIcon, group: "Account" },
    { href: "/account/security", label: "Security", icon: ShieldCheck, group: "Account" },
    { href: "/products/all", label: "Browse catalogue", icon: PackageIcon, group: "Discover" },
  ];
}

export function BuyerLayout() {
  const { user } = useAuth();
  const { count } = useCart();
  const { pathname } = useLocation();
  const [counts, setCounts] = useState<BuyerNavCounts>({
    openInquiries: 0,
    quotesReady: 0,
    activeOrders: 0,
  });

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      api
        .get<BuyerNavCounts>("/buyer/nav")
        .then((next) => {
          if (alive) setCounts(next);
        })
        .catch(() => undefined);
    };
    refresh();
    window.addEventListener("hi:buyer-nav-refresh", refresh);
    return () => {
      alive = false;
      window.removeEventListener("hi:buyer-nav-refresh", refresh);
    };
  }, [pathname]);

  const workspaceName = user?.company ?? user?.name ?? "Buyer";

  return (
    <WorkspaceShell
      tone="buyer"
      workspaceName={workspaceName}
      workspaceNote={user?.email ?? ""}
      items={buildNavItems({ ...counts, savedParts: count })}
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
