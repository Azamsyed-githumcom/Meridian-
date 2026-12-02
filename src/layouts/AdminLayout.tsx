import { Outlet } from "react-router-dom";
import { WorkspaceShell } from "@/components/WorkspaceShell.js";
import { useAuth } from "@/hooks/auth.js";
import type { NavItem } from "@/components/WorkspaceNav.js";

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", index: "01" },
  { href: "/admin/reviews", label: "Review queue", index: "02" },
  { href: "/admin/products", label: "Published", index: "03" },
  { href: "/admin/users", label: "People", index: "04" },
  { href: "/admin/categories", label: "Categories", index: "05" },
];

export function AdminLayout() {
  const { user } = useAuth();

  return (
    <WorkspaceShell
      tone="admin"
      workspaceName="Meridian Administration"
      workspaceNote={user?.email ?? ""}
      items={NAV_ITEMS}
    >
      <Outlet />
    </WorkspaceShell>
  );
}
