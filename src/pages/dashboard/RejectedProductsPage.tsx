import { SupplierProductsView } from "./SupplierProductsView.js";

export function RejectedProductsPage() {
  return (
    <SupplierProductsView
      title="Rejected Products"
      subtitle="Listings that need changes before they can be published."
      lockedStatus="REJECTED"
    />
  );
}
