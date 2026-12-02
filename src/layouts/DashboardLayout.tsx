import { Outlet } from "react-router-dom";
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
      <Outlet />
    </WorkspaceShell>
  );
}
