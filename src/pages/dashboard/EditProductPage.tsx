import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/utils/api.js";
import { ProductForm } from "../../components/forms/ProductForm.js";
import { StatusBadge } from "../../components/StatusBadge.js";
import { formatDate, parseJson, type SpecItem } from "@/utils/utils.js";
import type { Product, Category } from "@/utils/types.js";

type EditData = { product: Product; categories: Category[] };

export function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<EditData | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.get<EditData>(`/products/supplier/${id}`)
      .then(setData)
      .catch((err) => { if (err?.status === 404) setNotFound(true); });
  }, [id]);

  if (notFound) {
    return (
      <div className="state-page">
        <h1>Product not found.</h1>
        <Link to="/dashboard/products" className="button-dark">Back to products</Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="route-loading">
        <div className="loading-lines" style={{ padding: "40px 0" }}>
          <div className="loading-line title" />
          <div className="loading-line medium" />
        </div>
      </div>
    );
  }

  const { product, categories } = data;

  return (
    <div className="workspace-page">
      <header className="workspace-hero compact">
        <div>
          <span className="section-number">Product dossier / Edit</span>
          <h1>{product.name}</h1>
          <div className="edit-status">
            <StatusBadge status={product.status} />
            <span>Last updated {formatDate(product.updatedAt)}</span>
            {product.status === "APPROVED" && <span className="warning-note">Saving returns this listing to review.</span>}
          </div>
        </div>
      </header>
      <ProductForm
        categories={categories}
        values={{
          id: product.id,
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
        }}
      />
    </div>
  );
}
