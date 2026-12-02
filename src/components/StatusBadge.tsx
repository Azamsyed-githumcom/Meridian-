export function StatusBadge({ status }: { status: string }) {
  const text: Record<string, string> = {
    PENDING: "In review",
    APPROVED: "Published",
    REJECTED: "Changes requested",
  };
  const tone = status.toLowerCase();
  return <span className={`status-pill status-${tone}`}>{text[status] ?? status}</span>;
}
