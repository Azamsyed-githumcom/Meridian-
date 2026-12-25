import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { useSupplierSettings } from "@/hooks/queries.js";
import { DashboardSkeleton, ErrorBanner, PageHeader, Toast } from "@/components/dashboard/DashboardUI.js";
import { CheckCircleIcon, MailIcon, SettingsIcon } from "@/components/Icons.js";
import type { SupplierSettings } from "@/utils/types.js";

const TOGGLES: { key: keyof SupplierSettings; label: string; description: string }[] = [
  { key: "emailNotifications", label: "Email notifications", description: "Receive important account emails from Hammer Industrial." },
  { key: "orderAlerts", label: "New order alerts", description: "Get notified when a buyer places a new order." },
  { key: "quoteAlerts", label: "RFQ alerts", description: "Get notified when a buyer requests a quotation." },
  { key: "messageAlerts", label: "Message alerts", description: "Get notified when buyers send you a message." },
  { key: "productAlerts", label: "Listing review updates", description: "Know when listings are approved or need changes." },
  { key: "marketing", label: "Product tips & updates", description: "Occasional seller tips and platform announcements." },
];

export function SettingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data, error, refetch } = useSupplierSettings();
  const [settings, setSettings] = useState<SupplierSettings | null>(null);
  const [minOrder, setMinOrder] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordPending, setPasswordPending] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string[]>>({});
  const [passwordMessage, setPasswordMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!data?.settings) return;
    setSettings(data.settings);
    setMinOrder(data.settings.minOrderValue ? String(data.settings.minOrderValue) : "");
  }, [data?.settings]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const payload: Record<string, string> = {
        ...Object.fromEntries(TOGGLES.map((t) => [t.key, String(Boolean(settings[t.key]))])),
        autoReply: String(settings.autoReply),
        currency: settings.currency,
        timezone: settings.timezone,
        language: settings.language,
        minOrderValue: minOrder.trim(),
      };
      const res = await api.put<{ settings: SupplierSettings; message: string }>("/dashboard/settings", payload);
      setSettings(res.settings);
      await queryClient.invalidateQueries({ queryKey: ["supplier", user?.id, "settings"] });
      setToast({ message: res.message || "Settings saved.", tone: "success" });
    } catch (err) {
      setToast({ message: err instanceof ApiError ? err.message : "Could not save settings.", tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordErrors({});
    setPasswordMessage(null);
    if (newPassword.length < 8) {
      setPasswordErrors({ newPassword: ["Use at least 8 characters."] });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordErrors({ confirmPassword: ["Passwords do not match."] });
      return;
    }
    setPasswordPending(true);
    try {
      const res = await api.put<{ message: string }>("/account/password", { currentPassword, newPassword });
      setPasswordMessage({ tone: "success", text: res.message || "Password updated." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      if (err instanceof ApiError) {
        setPasswordErrors(err.errors ?? {});
        setPasswordMessage({ tone: "error", text: err.message });
      } else {
        setPasswordMessage({ tone: "error", text: "Could not update password." });
      }
    } finally {
      setPasswordPending(false);
    }
  };

  if (error) return <ErrorBanner message="Couldn't load settings. Please try again." onRetry={() => void refetch()} />;
  if (!settings) return <DashboardSkeleton rows={2} />;

  return (
    <div className="sd-page">
      <PageHeader title="Settings" subtitle="Manage notifications, selling preferences, and account security." />

      <div className="sd-grid sd-grid-settings">
        <div className="sd-stack">
          <form className="sd-card" onSubmit={handleSave}>
            <div className="sd-card-head">
              <div>
                <h2>Notifications</h2>
                <p>Choose which events should reach your inbox.</p>
              </div>
              <MailIcon className="sd-icon" />
            </div>
            <div className="sd-toggle-list">
              {TOGGLES.map((toggle) => (
                <label key={toggle.key} className="sd-toggle-row">
                  <span>
                    <strong>{toggle.label}</strong>
                    <small>{toggle.description}</small>
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[toggle.key])}
                    onChange={(e) => setSettings({ ...settings, [toggle.key]: e.target.checked })}
                  />
                  <span className="sd-switch" aria-hidden="true" />
                </label>
              ))}
              <label className="sd-toggle-row">
                <span>
                  <strong>Auto-reply to new RFQs</strong>
                  <small>Send an acknowledgement while you prepare a quotation.</small>
                </span>
                <input
                  type="checkbox"
                  checked={settings.autoReply}
                  onChange={(e) => setSettings({ ...settings, autoReply: e.target.checked })}
                />
                <span className="sd-switch" aria-hidden="true" />
              </label>
            </div>

            <div className="sd-card-head sd-card-head-divider">
              <div>
                <h2>Selling preferences</h2>
                <p>Defaults used across your storefront and quotations.</p>
              </div>
              <SettingsIcon className="sd-icon" />
            </div>
            <div className="sd-form sd-form-grid">
              <label className="sd-field">
                <span>Currency</span>
                <select value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: e.target.value })}>
                  <option value="CAD">CAD — Canadian Dollar</option>
                  <option value="USD">USD — US Dollar</option>
                </select>
              </label>
              <label className="sd-field">
                <span>Language</span>
                <select value={settings.language} onChange={(e) => setSettings({ ...settings, language: e.target.value })}>
                  <option value="en">English</option>
                  <option value="fr">Français</option>
                </select>
              </label>
              <label className="sd-field">
                <span>Timezone</span>
                <select value={settings.timezone} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}>
                  <option value="America/Toronto">Eastern (Toronto)</option>
                  <option value="America/Winnipeg">Central (Winnipeg)</option>
                  <option value="America/Edmonton">Mountain (Edmonton)</option>
                  <option value="America/Vancouver">Pacific (Vancouver)</option>
                  <option value="America/Halifax">Atlantic (Halifax)</option>
                  <option value="UTC">UTC</option>
                </select>
              </label>
              <label className="sd-field">
                <span>Minimum order value (optional)</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                  placeholder="e.g. 500"
                />
              </label>
            </div>
            <div className="sd-form-foot">
              <button type="submit" className="sd-btn sd-btn-primary" disabled={saving}>
                {saving ? "Saving…" : "Save settings"}
              </button>
            </div>
          </form>

          <form className="sd-card" onSubmit={handlePassword}>
            <div className="sd-card-head">
              <div>
                <h2>Change password</h2>
                <p>Use at least 8 characters for your new password.</p>
              </div>
            </div>
            {passwordMessage && (
              <div className={`sd-alert ${passwordMessage.tone === "success" ? "sd-alert-success" : "sd-alert-danger"}`}>
                {passwordMessage.tone === "success" && <CheckCircleIcon className="sd-icon" />}
                <span>{passwordMessage.text}</span>
              </div>
            )}
            <div className="sd-form sd-form-grid">
              <label className="sd-field sd-field-full">
                <span>Current password</span>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                {passwordErrors.currentPassword && <small className="sd-field-error">{passwordErrors.currentPassword[0]}</small>}
              </label>
              <label className="sd-field">
                <span>New password</span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />
                {passwordErrors.newPassword && <small className="sd-field-error">{passwordErrors.newPassword[0]}</small>}
              </label>
              <label className="sd-field">
                <span>Confirm new password</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />
                {passwordErrors.confirmPassword && <small className="sd-field-error">{passwordErrors.confirmPassword[0]}</small>}
              </label>
            </div>
            <div className="sd-form-foot">
              <button type="submit" className="sd-btn sd-btn-ghost" disabled={passwordPending}>
                {passwordPending ? "Updating…" : "Update password"}
              </button>
            </div>
          </form>
        </div>

        <aside className="sd-stack">
          <div className="sd-card sd-account-card">
            <span className="sd-kicker">Signed in as</span>
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
            <span className="sd-chip">Supplier account</span>
          </div>
          <div className="sd-card">
            <div className="sd-card-head"><div><h2>Account help</h2></div></div>
            <p className="sd-muted">
              Need to update your public storefront details? Head to{" "}
              <Link className="sd-link" to="/dashboard/profile">Store Profile</Link> to manage branding, contact details, and capabilities.
            </p>
          </div>
        </aside>
      </div>

      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />}
    </div>
  );
}
