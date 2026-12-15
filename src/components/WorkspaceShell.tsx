import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/auth.js";
import { WorkspaceNav, type NavItem } from "./WorkspaceNav.js";
import { ArrowUpRight } from "./Icons.js";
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
  tone: "supplier" | "admin";
  workspaceName: string;
  workspaceNote: string;
  items: NavItem[];
  children: React.ReactNode;
}) {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await api.post("/auth/logout");
    await refresh();
    navigate("/");
  };

  return (
    <div className={`workspace-shell workspace-${tone}`}>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <aside className="workspace-rail">
        <Link to="/" className="workspace-brand">
          <BrandLogo variant="light" className="workspace-logo" />
        </Link>
        <div className="workspace-label">
          <span>{tone === "admin" ? "Parts administration" : "Supplier workspace"}</span>
          <strong>{workspaceName}</strong>
          <small>{workspaceNote}</small>
        </div>
        <WorkspaceNav items={items} />
        <div className="workspace-rail-foot">
          <Link to="/" className="text-link">Back to parts site <ArrowUpRight className="icon-14" /></Link>
        </div>
      </aside>
      <div className="workspace-body">
        <header className="workspace-top">
          <span className="workspace-top-label">
            {tone === "admin" ? "Operations workspace" : "Supplier workspace"}
          </span>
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
