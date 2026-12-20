import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { AreaChart } from "@/components/dashboard/Charts.js";
import { DashboardSkeleton, EmptyState, ErrorBanner, Modal, PageHeader, Toast } from "@/components/dashboard/DashboardUI.js";
import { ArrowUpRight, WalletIcon } from "@/components/Icons.js";
import { formatDate, formatPrice } from "@/utils/utils.js";
import type { SupplierOrder, SupplierPayout } from "@/utils/types.js";

type PaymentSummary = {
  grossRevenue: number;
  platformFee: number;
  netEarnings: number;
  paidOut: number;
  pendingPayout: number;
  availableBalance: number;
  unpaid: number;
};

type PaymentsResponse = {
  summary: PaymentSummary;
  currency: string;
  payouts: SupplierPayout[];
  monthlyEarnings: { label: string; revenue: number; orders: number }[];
  transactions: SupplierOrder[];
};

export function PaymentsPage() {
  const [data, setData] = useState<PaymentsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("Bank transfer ···· 4821");
  const [note, setNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const load = useCallback(() => {
    setError(null);
    api
      .get<PaymentsResponse>("/dashboard/payments")
      .then(setData)
      .catch(() => setError("Couldn't load payments. Please try again."));
  }, []);

  useEffect(load, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const openPayout = () => {
    if (!data) return;
    setAmount(data.summary.availableBalance > 0 ? String(data.summary.availableBalance) : "");
    setMethod("Bank transfer ···· 4821");
    setNote("");
    setFieldErrors({});
    setModalOpen(true);
  };

  const submitPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});
    try {
      const res = await api.post<{ payout: SupplierPayout; summary: PaymentSummary; message: string }>("/dashboard/payouts", {
        amount,
        method,
        note,
      });
      setData((curr) =>
        curr
          ? {
              ...curr,
              summary: res.summary,
              payouts: [res.payout, ...curr.payouts],
            }
          : curr,
      );
      setModalOpen(false);
      setToast({ message: res.message || "Payout request submitted.", tone: "success" });
      window.dispatchEvent(new Event("sd:nav-refresh"));
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.errors ?? {});
        setToast({ message: err.message, tone: "error" });
      } else {
        setToast({ message: "Could not submit payout request.", tone: "error" });
      }
    } finally {
      setSaving(false);
    }
  };

  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return <DashboardSkeleton rows={3} />;

  const { summary } = data;

  return (
    <div className="sd-page">
      <PageHeader
        title="Payments & Earnings"
        subtitle="Review revenue, fees, payouts, and buyer transactions."
        actions={
          <button type="button" className="sd-btn sd-btn-primary" onClick={openPayout} disabled={summary.availableBalance <= 0}>
            Request payout <ArrowUpRight className="sd-icon" />
          </button>
        }
      />

      <div className="sd-kpi-grid">
        <div className="sd-kpi sd-kpi-orange sd-kpi-static">
          <div className="sd-kpi-top"><span className="sd-kpi-icon"><WalletIcon className="sd-icon-lg" /></span></div>
          <span className="sd-kpi-label">Available balance</span>
          <strong className="sd-kpi-value">{formatPrice(summary.availableBalance)}</strong>
          <span className="sd-kpi-note">Ready to withdraw</span>
        </div>
        <div className="sd-kpi sd-kpi-green sd-kpi-static">
          <div className="sd-kpi-top"><span className="sd-kpi-icon"><WalletIcon className="sd-icon-lg" /></span></div>
          <span className="sd-kpi-label">Net earnings</span>
          <strong className="sd-kpi-value">{formatPrice(summary.netEarnings)}</strong>
          <span className="sd-kpi-note">After 8% platform fee</span>
        </div>
        <div className="sd-kpi sd-kpi-gold sd-kpi-static">
          <div className="sd-kpi-top"><span className="sd-kpi-icon"><WalletIcon className="sd-icon-lg" /></span></div>
          <span className="sd-kpi-label">Pending payouts</span>
          <strong className="sd-kpi-value">{formatPrice(summary.pendingPayout)}</strong>
          <span className="sd-kpi-note">In processing</span>
        </div>
        <div className="sd-kpi sd-kpi-blue sd-kpi-static">
          <div className="sd-kpi-top"><span className="sd-kpi-icon"><WalletIcon className="sd-icon-lg" /></span></div>
          <span className="sd-kpi-label">Paid out</span>
          <strong className="sd-kpi-value">{formatPrice(summary.paidOut)}</strong>
          <span className="sd-kpi-note">Lifetime payouts</span>
        </div>
      </div>

      <div className="sd-grid sd-grid-charts">
        <section className="sd-card">
          <div className="sd-card-head">
            <div><h2>Earnings trend</h2><p>Gross order value over the last 12 months.</p></div>
            <span className="sd-chip">Gross {formatPrice(summary.grossRevenue)}</span>
          </div>
          <AreaChart data={data.monthlyEarnings.map((m) => ({ label: m.label, value: m.revenue }))} />
        </section>

        <section className="sd-card">
          <div className="sd-card-head"><div><h2>Payout breakdown</h2><p>How your revenue is distributed.</p></div></div>
          <dl className="sd-detail-list sd-detail-list-lg">
            <div><dt>Gross revenue</dt><dd>{formatPrice(summary.grossRevenue)}</dd></div>
            <div><dt>Platform fee (8%)</dt><dd>−{formatPrice(summary.platformFee)}</dd></div>
            <div><dt>Net earnings</dt><dd><strong>{formatPrice(summary.netEarnings)}</strong></dd></div>
            <div><dt>Unpaid invoices</dt><dd>{formatPrice(summary.unpaid)}</dd></div>
            <div><dt>Pending payouts</dt><dd>{formatPrice(summary.pendingPayout)}</dd></div>
            <div><dt>Paid out</dt><dd>{formatPrice(summary.paidOut)}</dd></div>
          </dl>
        </section>
      </div>

      <section className="sd-card">
        <div className="sd-card-head">
          <div><h2>Payout history</h2><p>Withdrawals requested from your available balance.</p></div>
        </div>
        {data.payouts.length ? (
          <div className="sd-table-wrap">
            <table className="sd-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Requested</th>
                  <th>Paid</th>
                </tr>
              </thead>
              <tbody>
                {data.payouts.map((payout) => (
                  <tr key={payout.id}>
                    <td><strong>{payout.reference}</strong></td>
                    <td>{payout.method}</td>
                    <td><strong>{formatPrice(payout.amount)}</strong></td>
                    <td><StatusBadge status={payout.status} /></td>
                    <td>{formatDate(payout.requestedAt)}</td>
                    <td>{payout.paidAt ? formatDate(payout.paidAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<WalletIcon className="sd-icon-xl" />}
            title="No payouts yet."
            description="Request your first payout once earnings are available."
          />
        )}
      </section>

      <section className="sd-card">
        <div className="sd-card-head">
          <div><h2>Transactions</h2><p>Recent order payments credited to your account.</p></div>
          <Link to="/dashboard/orders" className="sd-link">All orders <ArrowUpRight className="sd-icon" /></Link>
        </div>
        {data.transactions.length ? (
          <div className="sd-table-wrap">
            <table className="sd-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Date</th>
                  <th>Buyer</th>
                  <th>Product</th>
                  <th>Payment</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.transactions.map((order) => (
                  <tr key={order.id}>
                    <td><Link to={`/dashboard/orders/${order.id}`} className="sd-order-link">{order.orderNumber}</Link></td>
                    <td>{formatDate(order.placedAt)}</td>
                    <td>{order.buyerCompany}</td>
                    <td className="sd-cell-clip">{order.productName}</td>
                    <td><StatusBadge status={order.paymentStatus} /></td>
                    <td><strong>{formatPrice(order.total)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<WalletIcon className="sd-icon-xl" />}
            title="No transactions yet."
            description="Order payments will be listed here."
          />
        )}
      </section>

      <Modal
        open={modalOpen}
        title="Request a payout"
        onClose={() => (saving ? undefined : setModalOpen(false))}
        size="md"
        footer={
          <>
            <button type="button" className="sd-btn sd-btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="payout-form" className="sd-btn sd-btn-primary" disabled={saving}>
              {saving ? "Submitting…" : "Request payout"}
            </button>
          </>
        }
      >
        <form id="payout-form" className="sd-form" onSubmit={submitPayout}>
          <div className="sd-rfq-context">
            <strong>Available balance: {formatPrice(summary.availableBalance)}</strong>
            <span>Payouts are processed within 3–5 business days.</span>
          </div>
          <label className="sd-field">
            <span>Amount to withdraw (CAD) *</span>
            <input
              type="number"
              min="1"
              step="0.01"
              max={summary.availableBalance}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            {fieldErrors.amount && <small className="sd-field-error">{fieldErrors.amount[0]}</small>}
          </label>
          <label className="sd-field">
            <span>Payout method</span>
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="Bank transfer ···· 4821">Bank transfer ···· 4821</option>
              <option value="Interac e-Transfer">Interac e-Transfer</option>
              <option value="Wire transfer">Wire transfer</option>
            </select>
          </label>
          <label className="sd-field">
            <span>Note (optional)</span>
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reference or note for the finance team." />
          </label>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />}
    </div>
  );
}
