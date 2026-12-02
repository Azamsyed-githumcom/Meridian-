import { Link } from "react-router-dom";
import { ArrowUpRight } from "./Icons.js";
import { formatPrice, parseJson } from "@/utils/utils.js";
import type { Product } from "@/utils/types.js";
import { useCart } from "@/hooks/cart.js";

export function ProductCard({
  product,
  index = 0,
  variant = "standard",
}: {
  product: Product;
  index?: number;
  variant?: "standard" | "feature" | "compact";
}) {
  const { add, items } = useCart();
  const images = parseJson<string[]>(product.images, []);
  const supplierName =
    product.supplier.supplierProfile?.companyName ??
    product.supplier.company ??
    "Independent supplier";

  return (
    <article className={`product-card product-card--${variant}`}>
      <Link to={`/products/${product.slug}`} className="product-card-image" aria-label={`View ${product.name}`}>
        {images[0] ? (
          <img src={images[0]} alt={product.name} loading={index < 4 ? "eager" : "lazy"} />
        ) : (
          <span className="image-fallback">Meridian</span>
        )}
        <span className="product-index">{String(index + 1).padStart(2, "0")}</span>
        <span className="product-quick">
          View dossier <ArrowUpRight className="icon-14" />
        </span>
      </Link>
      <div className="product-card-body">
        <div className="product-card-kicker">
          <span>{product.category.name}</span>
          <span>{supplierName}</span>
        </div>
        <h3><Link to={`/products/${product.slug}`}>{product.name}</Link></h3>
        <p>{product.summary}</p>
        <div className="product-card-foot">
          <span>{formatPrice(product.price, product.currency ?? "USD")} <small>/ unit</small></span>
          <span>MOQ {product.moq}</span>
        </div>
        <button className="save-product" type="button" onClick={() => add(product)} disabled={items.some((item) => item.id === product.id)}>
          {items.some((item) => item.id === product.id) ? "Saved to list" : "Save to sourcing list"}
        </button>
      </div>
    </article>
  );
}
