import { Link, useParams } from "react-router-dom";
import { ApiError } from "@/utils/api.js";
import { useSupplierProduct } from "@/hooks/queries.js";
import { ProductForm } from "@/components/forms/ProductForm.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { ErrorBanner, PageHeader } from "@/components/dashboard/DashboardUI.js";
import { ArrowLeft } from "@/components/Icons.js";
import { formatDate, parseJson, type SpecItem } from "@/utils/utils.js";

export function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, refetch } = useSupplierProduct(id);
  const notFound = error instanceof ApiError && error.status === 404;
  const errorMessage = error && !notFound
    ? error instanceof ApiError ? error.message : "Couldn't load this product. Please try again."
    : null;

  if (notFound) {
    return (
      <div className="sd-page">
        <div className="sd-card">
          <div className="sd-empty">
            <h3>Product not found.</h3>
            <p>This listing may have been removed or belongs to another supplier.</p>
            <div className="sd-empty-action">
              <Link to="/dashboard/products" className="sd-btn sd-btn-primary">Back to products</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="sd-page">
        <ErrorBanner message={errorMessage} onRetry={() => void refetch()} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="sd-page">
        <div className="sd-skeleton-list"><div className="sd-skeleton sd-skeleton-hero" /><div className="sd-skeleton sd-skeleton-line" /></div>
      </div>
    );
  }

  const { product, categories } = data;

  return (
    <div className="sd-page">
      <Link to="/dashboard/products" className="sd-back-link"><ArrowLeft className="sd-icon" /> Back to products</Link>
      <PageHeader
        title={product.name}
        subtitle={`Last updated ${formatDate(product.updatedAt)}`}
        actions={<StatusBadge status={product.status} />}
      />
      {product.status === "REJECTED" && product.rejectionReason && (
        <div className="sd-alert sd-alert-danger">
          <strong>Reviewer feedback:</strong> <span>{product.rejectionReason}</span>
        </div>
      )}
      {product.status === "APPROVED" && (
        <div className="sd-alert sd-alert-warning">
          <span>This listing is currently published. Changes you submit will hide it until an admin approves the update.</span>
        </div>
      )}
      <ProductForm
        categories={categories}
        values={{
          id: product.id,
          status: product.status,
          name: product.name,
          summary: product.summary,
          description: product.description,
          categoryId: product.categoryId,
          price: String(product.price),
          moq: String(product.moq),
          leadTime: product.leadTime,
          origin: product.origin ?? "",
          images: parseJson<string[]>(product.images, []),
          specs: parseJson<SpecItem[]>(product.specifications, []),
          partNumber: product.partNumber ?? "",
          manufacturer: product.manufacturer ?? "",
          equipmentBrand: product.equipmentBrand ?? "",
          equipmentModel: product.equipmentModel ?? "",
          partType: product.partType ?? "",
          availability: product.availability ?? "IN_STOCK",
        }}
      />
    </div>
  );
}
