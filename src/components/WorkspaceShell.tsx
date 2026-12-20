import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/auth.js";
import { WorkspaceNav, type NavItem } from "./WorkspaceNav.js";
import { ArrowUpRight, CloseIcon } from "./Icons.js";
import { BrandLogo } from "./BrandLogo.js";
import { initials } from "@/utils/utils.js";
import { api } from "@/utils/api.js";

export function WorkspaceShell({
  tone,
  workspaceName,
  workspaceNote,
  items,
  children,
}: {
  tone: "supplier" | "admin" | "buyer";
  workspaceName: string;
  workspaceNote: string;
  items: NavItem[];
  children: ReactNode;
}) {
  const isBuyer = tone === "buyer";
  const workspaceLabel = tone === "admin" ? "Parts administration" : isBuyer ? "Buyer workspace" : "Supplier workspace";
  const workspaceTopLabel = tone === "admin" ? "Operations workspace" : isBuyer ? "Buyer workspace" : "Supplier workspace";
  const railAriaLabel = tone === "admin" ? "Admin navigation" : isBuyer ? "Buyer navigation" : "Supplier navigation";
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [railOpen, setRailOpen] = useState(false);

  useEffect(() => {
    setRailOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await api.post("/auth/logout");
    await refresh();
    navigate("/");
  };

  return (
    <div className={`workspace-shell workspace-${tone} ${railOpen ? "rail-open" : ""}`}>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <aside className="workspace-rail" aria-label={railAriaLabel}>
        <div className="workspace-rail-head">
          <Link to="/" className="workspace-brand">
            <BrandLogo variant="light" className="workspace-logo" />
          </Link>
          <button
            type="button"
            className="workspace-rail-close"
            onClick={() => setRailOpen(false)}
            aria-label="Close navigation"
          >
            <CloseIcon className="icon-16" />
          </button>
        </div>
        <div className="workspace-label">
          <span>{workspaceLabel}</span>
          <strong>{workspaceName}</strong>
          <small>{workspaceNote}</small>
        </div>
        <WorkspaceNav items={items} />
        <div className="workspace-rail-foot">
          <Link to="/" className="text-link">Back to parts site <ArrowUpRight className="icon-14" /></Link>
        </div>
      </aside>
      {railOpen && <button type="button" className="workspace-rail-scrim" aria-label="Close navigation" onClick={() => setRailOpen(false)} />}
      <div className="workspace-body">
        <header className="workspace-top">
          <div className="workspace-top-left">
            <button
              type="button"
              className="workspace-menu-btn"
              onClick={() => setRailOpen(true)}
              aria-label="Open navigation"
              aria-expanded={railOpen}
            >
              <span />
              <span />
              <span />
            </button>
            <span className="workspace-top-label">{workspaceTopLabel}</span>
          </div>
          <div className="workspace-user">
            <span className="avatar-mini">{initials(user?.name ?? "User")}</span>
            <span>
              <small>{user?.role}</small>
              <strong>{user?.name}</strong>
            </span>
            <button type="button" onClick={handleLogout}>Sign out</button>
          </div>
        </header>
        <main className="workspace-main" id="main-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
