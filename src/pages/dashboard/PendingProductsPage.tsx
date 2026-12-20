import { SupplierProductsView } from "./SupplierProductsView.js";

export function PendingProductsPage() {
  return (
    <SupplierProductsView
      title="Pending Approval"
      subtitle="Listings currently being reviewed by the Hammer Industrial admin team."
      lockedStatus="PENDING"
    />
  );
}
