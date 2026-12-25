import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { ProductForm } from "@/components/forms/ProductForm.js";
import { ErrorBanner, PageHeader } from "@/components/dashboard/DashboardUI.js";
import { ArrowLeft } from "@/components/Icons.js";

type SupplierOptionResponse = {
  suppliers: {
    id: string;
    email?: string;
    company?: string;
    supplierProfile?: { companyName?: string } | null;
  }[];
};

export function AdminNewProductPage() {
  const [suppliers, setSuppliers] = useState<{ id: string; label: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api.get<SupplierOptionResponse>("/admin/suppliers")
      .then((response) => {
        if (!active) return;
        setSuppliers(response.suppliers
          .map((supplier) => ({
            id: supplier.id,
            label: supplier.supplierProfile?.companyName || supplier.company || supplier.email || supplier.id,
          }))
          .sort((a, b) => a.label.localeCompare(b.label)));
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : "Couldn't load suppliers. Please try again.");
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="sd-page">
      <Link to="/admin/products" className="sd-back-link"><ArrowLeft className="sd-icon" /> Back to products</Link>
      <PageHeader
        title="Add a New Product"
        subtitle="Create a supplier-attributed listing. Load categories on demand, save a private draft, or publish it to the live catalogue."
      />
      {error ? (
        <ErrorBanner message={error} />
      ) : !suppliers ? (
        <div className="sd-skeleton-list"><div className="sd-skeleton sd-skeleton-hero" /><div className="sd-skeleton sd-skeleton-line" /></div>
      ) : (
        <ProductForm
          categories={[]}
          manualCategoryLoad
          isAdmin
          suppliers={suppliers}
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
      )}
    </div>
  );
}
