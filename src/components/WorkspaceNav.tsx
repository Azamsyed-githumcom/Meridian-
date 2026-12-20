import type { ComponentType } from "react";
import { Link, useLocation } from "react-router-dom";

export type NavItem = {
  href: string;
  label: string;
  index?: string;
  icon?: ComponentType<{ className?: string }>;
  badge?: number;
  group?: string;
  exact?: boolean;
};

export function WorkspaceNav({ items }: { items: NavItem[] }) {
  const location = useLocation();
  const pathname = location.pathname;

  const exactMatch = items.find((item) => item.exact && pathname === item.href);
  const prefixMatch = [...items]
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const activeHref = exactMatch?.href ?? prefixMatch?.href;

  const groups: { name?: string; items: NavItem[] }[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && (last.name ?? "") === (item.group ?? "")) {
      last.items.push(item);
    } else {
      groups.push({ name: item.group, items: [item] });
    }
  }

  return (
    <nav className="workspace-nav" aria-label="Workspace navigation">
      {groups.map((group, gi) => (
        <div className="workspace-nav-group" key={group.name ?? `group-${gi}`}>
          {group.name && <span className="workspace-nav-title">{group.name}</span>}
          {group.items.map((item) => {
            const active = item.href === activeHref;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={active ? "active" : ""}
                aria-current={active ? "page" : undefined}
              >
                {Icon ? <Icon className="workspace-nav-icon" /> : <span>{item.index}</span>}
                <span className="workspace-nav-label">{item.label}</span>
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span className="workspace-nav-badge">{item.badge > 99 ? "99+" : item.badge}</span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
