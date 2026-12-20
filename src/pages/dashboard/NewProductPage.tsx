import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ProductForm } from "@/components/forms/ProductForm.js";
import { ErrorBanner, PageHeader } from "@/components/dashboard/DashboardUI.js";
import { ArrowLeft } from "@/components/Icons.js";
import type { Category } from "@/utils/types.js";

export function NewProductPage() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ categories: Category[] }>("/products?take=0")
      .then((d) => setCategories(d.categories))
      .catch(() => setError("Couldn't load product categories. Please try again."));
  }, []);

  return (
    <div className="sd-page">
      <Link to="/dashboard/products" className="sd-back-link"><ArrowLeft className="sd-icon" /> Back to products</Link>
      <PageHeader
        title="Add a New Product"
        subtitle="Create a listing with accurate fitment, pricing, and media. Submit it for admin approval when ready."
      />
      {error ? (
        <ErrorBanner message={error} />
      ) : !categories ? (
        <div className="sd-skeleton-list"><div className="sd-skeleton sd-skeleton-hero" /><div className="sd-skeleton sd-skeleton-line" /></div>
      ) : (
        <ProductForm
          categories={categories}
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
