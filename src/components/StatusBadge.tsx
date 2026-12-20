const LABELS: Record<string, string> = {
  DRAFT: "Draft",
  PENDING: "In review",
  APPROVED: "Published",
  REJECTED: "Changes requested",
  NEW: "New",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RESPONDED: "Responded",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  EXPIRED: "Expired",
  UNPAID: "Unpaid",
  PAID: "Paid",
  REFUNDED: "Refunded",
  REPLIED: "Replied",
  CLOSED: "Closed",
  FAILED: "Failed",
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
};

const TONES: Record<string, string> = {
  DRAFT: "draft",
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  NEW: "new",
  CONFIRMED: "confirmed",
  PROCESSING: "processing",
  SHIPPED: "shipped",
  DELIVERED: "approved",
  CANCELLED: "cancelled",
  RESPONDED: "shipped",
  ACCEPTED: "approved",
  DECLINED: "rejected",
  EXPIRED: "draft",
  UNPAID: "pending",
  PAID: "approved",
  REFUNDED: "draft",
  REPLIED: "approved",
  CLOSED: "rejected",
  FAILED: "rejected",
  ACTIVE: "approved",
  SUSPENDED: "rejected",
};

export function StatusBadge({ status }: { status: string }) {
  const key = status.toUpperCase();
  const tone = TONES[key] ?? key.toLowerCase();
  return <span className={`status-pill status-${tone}`}>{LABELS[key] ?? status}</span>;
}
