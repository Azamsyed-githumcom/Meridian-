import { Link } from "react-router-dom";
import { ProductForm } from "@/components/forms/ProductForm.js";
import { PageHeader } from "@/components/dashboard/DashboardUI.js";
import { ArrowLeft } from "@/components/Icons.js";

export function NewProductPage() {
  return (
    <div className="sd-page">
      <Link to="/dashboard/products" className="sd-back-link"><ArrowLeft className="sd-icon" /> Back to products</Link>
      <PageHeader
        title="Add a New Product"
        subtitle="Create a listing with accurate fitment, pricing, and media. Load categories when ready, then save a draft or submit for approval."
      />
      <ProductForm
        categories={[]}
        manualCategoryLoad
        values={{
          name: "",
          summary: "",
          description: "",
          categoryId: "",
          price: "",
          moq: "",
          leadTime: "",
          origin: "",
          images: [],
          specs: [],
        }}
      />
    </div>
  );
}
