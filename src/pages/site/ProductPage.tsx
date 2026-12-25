import { useParams } from "react-router-dom";
import { CatalogueProductPage } from "@/components/CatalogueProductPage.js";

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  return <CatalogueProductPage slug={slug ?? ""} />;
}
