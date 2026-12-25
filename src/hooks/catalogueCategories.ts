import { useEffect, useState } from "react";
import { catalogueDisplayCategories, loadCatalogueSnapshot } from "@/utils/catalogue.js";
import type { ProductCategory } from "@/utils/siteData.js";

export function useCatalogueCategories(): ProductCategory[] {
  const [categories, setCategories] = useState<ProductCategory[]>(() => catalogueDisplayCategories());

  useEffect(() => {
    let active = true;
    loadCatalogueSnapshot()
      .then((snapshot) => {
        if (active) setCategories(snapshot.displayCategories);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  return categories;
}
