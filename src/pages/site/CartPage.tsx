import { Link } from "react-router-dom";
import { Breadcrumbs } from "@/components/site/PageKit.js";
import { QuantityStepper } from "@/components/QuantityStepper.js";
import { ArrowRight, CartIcon, CheckIcon, HeadsetIcon, ShieldCheck } from "@/components/Icons.js";
import { useCart } from "@/hooks/cart.js";
import { formatPrice, parseJson } from "@/utils/utils.js";
import { productCategories } from "@/utils/siteData.js";
import {
  catalogueCategoryBySlug,
  isCataloguePartProduct,
  partModelLabel,
} from "@/utils/catalogue.js";
import type { Product } from "@/utils/types.js";

const availabilityLabel = (availability?: Product["availability"]) =>
  availability === "IN_STOCK" ? "In stock" : availability === "LIMITED" ? "Limited stock" : availability === "ON_REQUEST" ? "On request" : "";

const availabilityTone = (availability?: Product["availability"]) =>
  availability === "IN_STOCK" ? "stock" : availability === "LIMITED" ? "limited" : "request";

const productImage = (product: Product | Parameters<typeof isCataloguePartProduct>[0]) =>
  isCataloguePartProduct(product)
    ? product.image ?? catalogueCategoryBySlug(product.categorySlug)?.image ?? null
    : parseJson<string[]>(product.images, [])[0] ?? null;

const productHasPrice = (product: Product | Parameters<typeof isCataloguePartProduct>[0]) =>
  typeof product.price === "number" && product.price > 0;
const productPrice = (product: Product | Parameters<typeof isCataloguePartProduct>[0]) =>
  typeof product.price === "number" ? product.price : 0;
const productCurrency = (product: Product | Parameters<typeof isCataloguePartProduct>[0]) =>
  product.currency ?? "USD";

export function CartPage() {
  const { items, count, remove, setQuantity } = useCart();
  const allPriced = items.length > 0 && items.every(({ product }) => productHasPrice(product));
  const pricedTotal = items.reduce((total, { product, quantity }) =>
    productHasPrice(product) ? total + productPrice(product) * quantity : total, 0);
  const firstPricedItem = items.find(({ product }) => productHasPrice(product));
  const currency = firstPricedItem ? productCurrency(firstPricedItem.product) : "USD";

  return (
    <div className="cart-v2">
      <div className="ns-container">
        <div className="cart-v2__top">
          <div className="cart-v2__heading">
            <Breadcrumbs items={[{ label: "Cart" }]} />
            <p className="ns-eyebrow"><span />Cart</p>
            <h1>Your parts <em>list.</em></h1>
            <p className="cart-v2__intro">
              Review your selected parts, adjust quantities, then send the list to a parts specialist for confirmed fitment, availability and pricing.
            </p>
          </div>

          <ol className="cart-v2__steps" aria-label="Request progress">
            <li className="is-active">
              <span>01</span>
              <div><strong>Cart</strong><small>Review parts</small></div>
            </li>
            <li>
              <span>02</span>
              <div><strong>Request quote</strong><small>Confirm fitment</small></div>
            </li>
            <li>
              <span>03</span>
              <div><strong>Confirmation</strong><small>We respond</small></div>
            </li>
          </ol>
        </div>

        {items.length ? (
          <div className="cart-v2__layout">
            <div className="cart-v2__main">
              <div className="cart-v2__list-head">
                <div>
                  <h2>Selected parts</h2>
                  <p>{items.length} line item{items.length === 1 ? "" : "s"} · {count} unit{count === 1 ? "" : "s"}</p>
                </div>
                <Link to="/products/all" className="cart-v2__add-link">Add more parts <ArrowRight /></Link>
              </div>

              <div className="cart-v2__list">
                {items.map(({ product, quantity }) => {
                  const isCataloguePart = isCataloguePartProduct(product);
                  const image = productImage(product);
                  const lineTotal = productHasPrice(product) ? productPrice(product) * quantity : null;
                  const stockLabel = isCataloguePart
                    ? product.availability ?? ""
                    : availabilityLabel(product.availability);
                  const stockTone = isCataloguePart ? "request" : availabilityTone(product.availability);
                  const categoryName = isCataloguePart
                    ? catalogueCategoryBySlug(product.categorySlug)?.name ?? "Parts catalogue"
                    : product.category.name;
                  const fitment = isCataloguePart
                    ? partModelLabel(product.models)
                    : `${product.equipmentBrand ?? "Various"} · ${product.equipmentModel ?? "Confirm fitment"}`;

                  return (
                    <article className="cart-v2__item" key={product.id}>
                      <Link to={`/products/${product.slug}`} className="cart-v2__media" aria-label={`View ${product.name}`}>
                        {image ? <img src={image} alt={product.name} loading="lazy" /> : <span className="image-fallback">{isCataloguePart ? "Product image not provided" : "Hammer Industrial"}</span>}
                      </Link>

                      <div className="cart-v2__info">
                        <span className="cart-v2__kicker">
                          {categoryName}
                          {product.partNumber ? ` · ${product.partNumber}` : ""}
                        </span>
                        <h3><Link to={`/products/${product.slug}`}>{product.name}</Link></h3>
                        <div className="cart-v2__meta">
                          <span>{isCataloguePart && product.manufacturer ? `${product.manufacturer} · ` : ""}{fitment}</span>
                          {stockLabel && (
                            <span className={`cart-v2__stock cart-v2__stock--${stockTone}`}>{stockLabel}</span>
                          )}
                        </div>
                      </div>

                      <div className="cart-v2__qty">
                        <span className="cart-v2__label">Quantity</span>
                        <QuantityStepper
                          value={quantity}
                          onChange={(value) => setQuantity(product.id, value)}
                          label={`Quantity for ${product.name}`}
                        />
                        <button type="button" className="cart-v2__remove" onClick={() => remove(product.id)}>
                          Remove
                        </button>
                      </div>

                      <div className="cart-v2__price">
                        <span className="cart-v2__label">Subtotal</span>
                        <strong>{lineTotal !== null ? formatPrice(lineTotal, productCurrency(product)) : "Price on request"}</strong>
                        <small>{lineTotal !== null ? `${formatPrice(productPrice(product), productCurrency(product))} each` : "Confirmed by specialist"}</small>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <aside className="cart-v2__summary" aria-label="Quote summary">
              <div className="cart-v2__summary-head">
                <span className="cart-v2__summary-eyebrow">Next step</span>
                <h2>Quote summary</h2>
              </div>

              <div className="cart-v2__rows">
                <div className="cart-v2__row"><span>Line items</span><strong>{items.length}</strong></div>
                <div className="cart-v2__row"><span>Total quantity</span><strong>{count}</strong></div>
                <div className="cart-v2__row cart-v2__row--total">
                  <span>Estimated subtotal</span>
                  <strong>{allPriced ? formatPrice(pricedTotal, currency) : "On request"}</strong>
                </div>
              </div>

              <p className="cart-v2__note">
                Submit your list and a parts specialist will confirm fitment, availability, lead times and final pricing before you order.
              </p>

              <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
              <Link to="/products" className="ns-btn ns-btn--ghost">Continue shopping</Link>

              <ul className="cart-v2__trust">
                <li><ShieldCheck /><span><strong>Fitment checked</strong> before dispatch</span></li>
                <li><CheckIcon /><span><strong>No payment online</strong> — quote first</span></li>
                <li><HeadsetIcon /><span><strong>Specialist support</strong> within 1 business day</span></li>
              </ul>
            </aside>
          </div>
        ) : (
          <div className="cart-v2__empty">
            <span className="cart-v2__empty-icon"><CartIcon /></span>
            <p className="ns-eyebrow"><span />Your cart</p>
            <h2>Your parts list is <em>empty.</em></h2>
            <p>
              Browse the catalogue and add parts to build a quote request — or send us a part number directly and our sourcing team will locate it for you.
            </p>
            <div className="cart-v2__empty-actions">
              <Link to="/products" className="ns-btn ns-btn--primary ns-btn--lg">Browse products <ArrowRight /></Link>
              <Link to="/quote" className="ns-btn ns-btn--ghost ns-btn--lg">Request a quote</Link>
            </div>

            <div className="cart-v2__cats">
              <span>Shop by category</span>
              <div className="cart-v2__cat-grid">
                {productCategories.map((category) => (
                  <Link key={category.slug} to={`/products/category/${category.slug}`} className="cart-v2__cat">
                    <category.icon />
                    <span>{category.name}</span>
                    <ArrowRight />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
