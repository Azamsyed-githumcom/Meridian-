import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo.js";
import { WorkspaceShell } from "@/components/WorkspaceShell.js";
import { useAuth } from "@/hooks/auth.js";
import type { NavItem } from "@/components/WorkspaceNav.js";

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Overview", index: "01" },
  { href: "/dashboard/products", label: "Products", index: "02" },
  { href: "/dashboard/inquiries", label: "Inquiries", index: "03" },
  { href: "/dashboard/profile", label: "Studio profile", index: "04" },
];

export function DashboardLayout() {
  const { user } = useAuth();
  const companyName = user?.supplierProfile?.companyName ?? user?.company ?? user?.name ?? "Studio";

  return (
    <WorkspaceShell
      tone="supplier"
      workspaceName={companyName}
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
