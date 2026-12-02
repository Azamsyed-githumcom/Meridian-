import { useEffect, useState } from "react";
import { api } from "@/utils/api.js";
import { ProductForm } from "../../components/forms/ProductForm.js";
import type { Category } from "@/utils/types.js";

export function NewProductPage() {
  const [categories, setCategories] = useState<Category[] | null>(null);

  useEffect(() => {
    // We'll get categories from a quick products list (they come from the marketplace endpoint)
    api.get<{ categories: Category[] }>("/products?take=0")
      .then((d) => setCategories(d.categories))
      .catch(console.error);
  }, []);

  if (!categories) {
    return (
      <div className="route-loading">
        <div className="loading-lines" style={{ padding: "40px 0" }}>
          <div className="loading-line title" />
          <div className="loading-line medium" />
        </div>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <header className="workspace-hero compact">
        <div>
          <span className="section-number">Product dossier / New submission</span>
          <h1>Add a<br /><em>new product.</em></h1>
        </div>
      </header>
      <ProductForm
        categories={categories}
        values={{ name: "", summary: "", description: "", categoryId: "", price: "", moq: "", leadTime: "", origin: "", images: [], specs: [] }}
      />
    </div>
  );
}
