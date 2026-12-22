import { Link } from "react-router-dom";
import { CategoryPicture } from "./CategoryPicture.js";
import { CartIcon, CogIcon } from "./Icons.js";
import { useCart } from "@/hooks/cart.js";
import {
  catalogueCategoryBySlug,
  partModelLabel,
  partTypeLabel,
  type CataloguePart,
} from "@/utils/catalogue.js";

export function CatalogueProductCard({ part }: { part: CataloguePart }) {
  const { add, has } = useCart();
  const inCart = has(part.id);
  const category = catalogueCategoryBySlug(part.categorySlug);
  const type = partTypeLabel(part.type);
  const description = part.description !== part.name
    ? part.description
    : part.alternateDescriptions[0] ?? "";
  const quoteHref = `/quote?part=${encodeURIComponent(part.partNumber)}&machine=${encodeURIComponent(part.models.join(", "))}`;

  return (
    <article className="catalogue-part-row">
      <Link to={`/products/${part.slug}`} className="catalogue-part-row__media" aria-label={`View ${part.name}`}>
        {part.image ? (
          <img
            src={part.image}
            alt={part.name}
            loading="lazy"
            decoding="async"
            width="320"
            height="240"
          />
        ) : category ? (
          <CategoryPicture
            category={category}
            alt={`${category.name} category`}
            sizes="(max-width: 720px) 100vw, 320px"
          />
        ) : (
          <span className="catalogue-part-row__placeholder">
            <CogIcon />
            <span>Product image not provided</span>
          </span>
        )}
      </Link>

      <div className="catalogue-part-row__content">
        <h2><Link to={`/products/${part.slug}`}>{part.name}</Link></h2>
        <p className="catalogue-part-row__part-number">
          <span>Part number</span>
          <strong>{part.partNumber}</strong>
        </p>
        {description && <p className="catalogue-part-row__description">{description}</p>}
        <dl className="catalogue-part-row__facts">
          <div><dt>Manufacturer</dt><dd>{part.manufacturer || "Not provided"}</dd></div>
          <div><dt>Equipment / model</dt><dd>{partModelLabel(part.models)}</dd></div>
          {type && <div><dt>Type</dt><dd>{type}</dd></div>}
          {part.availability && <div><dt>Availability</dt><dd>{part.availability}</dd></div>}
        </dl>
        {part.specifications.length > 0 && (
          <dl className="catalogue-part-row__specs">
            {part.specifications.slice(0, 3).map((spec) => (
              <div key={spec.label}><dt>{spec.label}</dt><dd>{spec.value}</dd></div>
            ))}
          </dl>
        )}
      </div>

      <div className="catalogue-part-row__actions">
        <Link to={`/products/${part.slug}`} className="pc-btn pc-btn--ghost">View Details</Link>
        <button type="button" className="pc-btn pc-btn--primary" onClick={() => add(part)}>
          <CartIcon /> Add to Cart
        </button>
        {inCart && <Link to="/cart" className="catalogue-part-row__cart-link">In your parts list · View cart</Link>}
        <Link to={quoteHref} className="catalogue-part-row__quote">Request a quote instead</Link>
      </div>
    </article>
  );
}
