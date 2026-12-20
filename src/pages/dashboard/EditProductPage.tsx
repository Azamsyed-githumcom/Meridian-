import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ProductForm } from "@/components/forms/ProductForm.js";
import { StatusBadge } from "@/components/StatusBadge.js";
import { PageHeader } from "@/components/dashboard/DashboardUI.js";
import { ArrowLeft } from "@/components/Icons.js";
import { formatDate, parseJson, type SpecItem } from "@/utils/utils.js";
import type { Product, Category } from "@/utils/types.js";

type EditData = { product: Product; categories: Category[] };

export function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<EditData | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .get<EditData>(`/products/supplier/${id}`)
      .then(setData)
      .catch((err) => {
        if (err?.status === 404) setNotFound(true);
      });
  }, [id]);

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
