import { useEffect, useState } from "react";
import { api } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { formatDate, initials } from "@/utils/utils.js";
import type { User } from "@/utils/types.js";

export function AdminUsersPage() {
  const { user: admin } = useAuth();
  const [users, setUsers] = useState<User[] | null>(null);
  const [acting, setActing] = useState<string | null>(null);

  const load = () => {
    api.get<{ users: User[] }>("/admin/users").then((d) => setUsers(d.users)).catch(console.error);
  };

  useEffect(load, []);

  const handleRole = async (userId: string, role: string) => {
    setActing(userId);
    try { await api.patch(`/admin/users/${userId}/role`, { role }); load(); }
    catch { /* silent */ } finally { setActing(null); }
  };

  const handleActive = async (user: User) => {
    if (user.active && !window.confirm(`Suspend ${user.name}?`)) return;
    setActing(user.id);
    try { await api.patch(`/admin/users/${user.id}/active`); load(); }
    catch { /* silent */ } finally { setActing(null); }
  };

  return (
    <div className="workspace-page">
      <header className="workspace-hero compact">
        <div>
          <span className="section-number">People / {String(users?.length ?? 0).padStart(2, "0")} accounts</span>
          <h1>Marketplace <em>people.</em></h1>
          <p>Manage roles, access and account status across buyers, suppliers and administrators.</p>
        </div>
      </header>

      {!users ? (
        <div className="route-loading" style={{ minHeight: "auto", padding: "20px 0" }}>
          <div className="loading-line medium" />
        </div>
      ) : (
        <div className="data-table users-table">
          <div className="data-row data-head"><span>Account</span><span>Role</span><span>Activity</span><span>Joined</span><span>Status</span><span /></div>
          {users.map((u) => {
            const isSelf = u.id === admin?.id;
            return (
              <div className="data-row" key={u.id}>
                <span className="data-product">
                  <span className="avatar-mini">{initials(u.name)}</span>
                  <span>
                    <strong>{u.name}</strong>
                    <small>{u.email}</small>
                    <small>{u.supplierProfile?.companyName ?? u.company ?? "—"}</small>
                  </span>
                </span>
                <span>
                  {isSelf ? (
                    <strong>{u.role}</strong>
                  ) : (
                    <div className="role-update-form">
                      <select
                        defaultValue={u.role}
                        disabled={acting === u.id}
                        aria-label={`Role for ${u.name}`}
                        onChange={(e) => handleRole(u.id, e.target.value)}
                      >
                        <option value="BUYER">Buyer</option>
                        <option value="SUPPLIER">Supplier</option>
                        <option value="ADMIN">Administrator</option>
                      </select>
                    </div>
                  )}
                </span>
                <span>{u._count?.products ?? 0} products · {u._count?.inquiries ?? 0} inquiries</span>
                <span>{formatDate(u.createdAt)}</span>
                <span>
                  <span className={`status-pill ${u.active ? "status-active" : "status-suspended"}`}>
                    {u.active ? "Active" : "Suspended"}
                  </span>
                </span>
                <span>
                  {!isSelf && (
                    <button
                      type="button"
                      className="button-outline small"
                      disabled={acting === u.id}
                      onClick={() => handleActive(u)}
                    >
                      {u.active ? "Suspend" : "Reactivate"}
                    </button>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      )}
      {admin && <p className="admin-hint">Signed in as {admin.email}. Your own role and status cannot be changed here.</p>}
    </div>
  );
}
