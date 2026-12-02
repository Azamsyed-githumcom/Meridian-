import { Link, useLocation } from "react-router-dom";

export type NavItem = { href: string; label: string; index: string };

export function WorkspaceNav({ items }: { items: NavItem[] }) {
  const location = useLocation();
  const pathname = location.pathname;

  return (
    <nav className="workspace-nav" aria-label="Workspace navigation">
      {items.map((item) => {
        const active =
          item.href === "/dashboard" || item.href === "/admin"
            ? pathname === item.href
            : pathname.startsWith(item.href);
        return (
          <Link key={item.href} to={item.href} className={active ? "active" : ""}>
            <span>{item.index}</span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
