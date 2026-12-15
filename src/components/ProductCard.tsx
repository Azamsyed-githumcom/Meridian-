import { Link } from "react-router-dom";
import { parseJson } from "@/utils/utils.js";
import type { Product } from "@/utils/types.js";
import { useCart } from "@/hooks/cart.js";

const availabilityLabel = (availability?: Product["availability"]) =>
  availability === "IN_STOCK" ? "In stock" : availability === "LIMITED" ? "Limited stock" : "On request";

export function ProductCard({
  product,
  index = 0,
  variant = "standard",
  detailsAction = "specifications",
}: {
  product: Product;
  index?: number;
  variant?: "standard" | "feature" | "compact";
  detailsAction?: "details" | "specifications";
}) {
  const { add, has } = useCart();
  const images = parseJson<string[]>(product.images, []);
  const inCart = has(product.id);

  return (
    <article className={`product-card product-card--${variant}`}>
      <Link to={`/products/${product.slug}`} className="product-card-image" aria-label={`View ${product.name}`}>
        {images[0] ? (
          <img src={images[0]} alt={product.name} loading="lazy" decoding="async" />
        ) : (
          <span className="image-fallback">Hammer Industrial</span>
        )}
        <span className={`availability ${product.availability?.toLowerCase().replace("_", "-") ?? ""}`.trim()}>
          {availabilityLabel(product.availability)}
        </span>
      </Link>
      <div className="product-card-body">
        <span className="product-card-kicker">
          {product.category.name}
          {product.partNumber ? ` · ${product.partNumber}` : ""}
        </span>
        <h3><Link to={`/products/${product.slug}`}>{product.name}</Link></h3>
        <p>{product.summary}</p>
        <div className="product-card-foot">
          <span>{product.equipmentBrand ?? "Various"} <small>· {product.equipmentModel ?? "Confirm fitment"}</small></span>
          <span>{product.partType ?? "Replacement part"}</span>
        </div>
        <div className="product-card-actions">
          <Link
            to={`/products/${product.slug}${detailsAction === "specifications" ? "#specifications" : ""}`}
            className="pc-btn pc-btn--ghost"
          >
            {detailsAction === "details" ? "View Details" : "View Specifications"}
          </Link>
          <button type="button" className="pc-btn pc-btn--primary" onClick={() => add(product)} disabled={inCart}>
            {inCart ? "In Cart" : "Add to Cart"}
          </button>
        </div>
      </div>
    </article>
  );
}
