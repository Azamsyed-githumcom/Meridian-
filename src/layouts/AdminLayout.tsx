import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo.js";
import { WorkspaceShell } from "@/components/WorkspaceShell.js";
import { useAuth } from "@/hooks/auth.js";
import type { NavItem } from "@/components/WorkspaceNav.js";

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", index: "01" },
  { href: "/admin/products", label: "Parts catalogue", index: "02" },
  { href: "/admin/inventory", label: "Inventory", index: "03" },
  { href: "/admin/manufacturers", label: "Manufacturers", index: "04" },
  { href: "/admin/brands", label: "Brands", index: "05" },
  { href: "/admin/machinery", label: "Machinery", index: "06" },
  { href: "/admin/reviews", label: "Quote queue", index: "07" },
  { href: "/admin/categories", label: "Categories", index: "08" },
];

export function AdminLayout() {
  const { user } = useAuth();

  return (
    <WorkspaceShell
      tone="admin"
      workspaceName="Hammer Industrial Administration"
      workspaceNote={user?.email ?? ""}
      items={NAV_ITEMS}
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
