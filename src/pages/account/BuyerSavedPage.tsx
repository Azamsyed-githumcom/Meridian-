import { Link } from "react-router-dom";
import { useCart } from "@/hooks/cart.js";
import { QuantityStepper } from "@/components/QuantityStepper.js";
import { BuyerEmptyState, BuyerPageHeader } from "@/components/buyer/BuyerUI.js";
import {
  ArrowRight,
  ArrowUpRight,
  CartIcon,
  CheckIcon,
  HeadsetIcon,
  ShieldCheck,
  TrashIcon,
} from "@/components/Icons.js";
import { formatPrice, parseJson } from "@/utils/utils.js";
import {
  catalogueCategoryBySlug,
  isCataloguePartProduct,
} from "@/utils/catalogue.js";

export function BuyerSavedPage() {
  const { items, count, remove, setQuantity, clear } = useCart();
  const pricedItems = items.filter(({ product }) =>
    !isCataloguePartProduct(product) && product.price > 0);
  const allPriced = items.length > 0 && pricedItems.length === items.length;
  const pricedTotal = pricedItems.reduce((total, { product, quantity }) =>
    !isCataloguePartProduct(product) ? total + product.price * quantity : total, 0);
  const firstPricedItem = pricedItems[0];
  const currency = firstPricedItem && !isCataloguePartProduct(firstPricedItem.product)
    ? firstPricedItem.product.currency
    : "CAD";

  return (
    <div className="bd-page">
      <BuyerPageHeader
        eyebrow="Buyer workspace / Saved parts"
        title="Your parts"
        accent="list."
        intro="Collect the parts you are planning to buy, set quantities, then turn the list into a quote request in one step."
        meta={
          <div className="bd-head-stat">
            <span>{items.length} line items</span>
            <strong>{count} units</strong>
          </div>
        }
      />

      {items.length ? (
        <div className="bd-saved-layout">
          <div className="bd-saved-main">
            <div className="bd-saved-head">
              <div>
                <h2>Saved parts</h2>
                <p>
                  {items.length} line item{items.length === 1 ? "" : "s"} · {count} unit
                  {count === 1 ? "" : "s"}
                </p>
              </div>
              <button type="button" className="bd-btn bd-btn--ghost bd-btn--sm" onClick={clear}>
                <TrashIcon className="icon-14" /> Clear list
              </button>
            </div>

            <div className="bd-saved-list">
              {items.map(({ product, quantity }) => {
                const isCataloguePart = isCataloguePartProduct(product);
                const image = isCataloguePart ? product.image : parseJson<string[]>(product.images, [])[0];
                const lineTotal = !isCataloguePart && product.price > 0 ? product.price * quantity : null;
                const categoryName = isCataloguePart
                  ? catalogueCategoryBySlug(product.categorySlug)?.name ?? "Parts catalogue"
                  : product.category?.name ?? "Parts";
                return (
                  <article className="bd-saved-item" key={product.id}>
                    <Link to={`/products/${product.slug}`} className="bd-saved-item__media">
                      {image ? (
                        <img src={image} alt={product.name} loading="lazy" />
                      ) : (
                        <span>{isCataloguePart ? "Product image not provided" : "Hammer Industrial"}</span>
                      )}
                    </Link>
                    <div className="bd-saved-item__info">
                      <span className="bd-saved-item__kicker">
                        {categoryName}
                        {product.partNumber ? ` · ${product.partNumber}` : ""}
                      </span>
                      <h3>
                        <Link to={`/products/${product.slug}`}>{product.name}</Link>
                      </h3>
                      <p className="bd-saved-item__supplier">
                        {isCataloguePart
                          ? product.manufacturer || "Manufacturer not provided"
                          : product.supplier?.supplierProfile?.companyName ??
                            product.supplier?.company ??
                            "Verified supplier"}
                      </p>
                      <div className="bd-saved-item__meta">
                        <span>{isCataloguePart ? "Lead time not provided" : product.leadTime ? `Lead time ${product.leadTime}` : "Lead time on request"}</span>
                        {!isCataloguePart && product.moq > 1 && <span>MOQ {product.moq}</span>}
                      </div>
                    </div>
                    <div className="bd-saved-item__qty">
                      <span className="bd-saved-item__label">Quantity</span>
                      <QuantityStepper
                        value={quantity}
                        onChange={(value) => setQuantity(product.id, value)}
                        label={`Quantity for ${product.name}`}
                      />
                    </div>
                    <div className="bd-saved-item__price">
                      <span className="bd-saved-item__label">Subtotal</span>
                      <strong>
                        {lineTotal !== null
                          ? formatPrice(lineTotal, isCataloguePart ? "CAD" : product.currency)
                          : "Price on request"}
                      </strong>
                      <small>
                        {!isCataloguePart && product.price > 0 ? `${formatPrice(product.price, product.currency)} each` : "Confirmed by specialist"}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="bd-saved-item__remove"
                      onClick={() => remove(product.id)}
                      aria-label={`Remove ${product.name} from saved parts`}
                    >
                      <TrashIcon className="icon-16" />
                    </button>
                  </article>
                );
              })}
            </div>
          </div>

          <aside className="bd-saved-summary" aria-label="Parts list summary">
            <span className="bd-eyebrow">Next step</span>
            <h2>Turn this list into a quote.</h2>
            <p>
              A parts specialist will confirm fitment, availability, lead times and final pricing before you order.
            </p>
            <div className="bd-saved-summary__rows">
              <div><span>Line items</span><strong>{items.length}</strong></div>
              <div><span>Total quantity</span><strong>{count}</strong></div>
              <div className="is-total">
                <span>Estimated subtotal</span>
                <strong>{allPriced ? formatPrice(pricedTotal, currency) : "On request"}</strong>
              </div>
            </div>
            <Link to="/quote" className="bd-btn bd-btn--accent bd-btn--block">
              Request a quote <ArrowRight className="icon-16" />
            </Link>
            <Link to="/products/all" className="bd-btn bd-btn--ghost-light bd-btn--block">
              Add more parts <ArrowUpRight className="icon-16" />
            </Link>
            <ul className="bd-saved-summary__trust">
              <li><ShieldCheck /> Fitment checked before dispatch</li>
              <li><CheckIcon /> No payment online — quote first</li>
              <li><HeadsetIcon /> Specialist support within 1 business day</li>
            </ul>
          </aside>
        </div>
      ) : (
        <>
          <BuyerEmptyState
            icon={<CartIcon />}
            title="Your parts list is empty"
            description="Browse the catalogue and save the parts you need. They will stay here until you are ready to request a quote."
            action={
              <div className="bd-empty__actions">
                <Link to="/products/all" className="bd-btn bd-btn--primary bd-btn--sm">
                  Browse catalogue <ArrowRight className="icon-14" />
                </Link>
                <Link to="/quote" className="bd-btn bd-btn--outline bd-btn--sm">
                  Request a custom quote
                </Link>
              </div>
            }
          />
          <section className="bd-saved-ideas">
            <h2>Not sure where to start?</h2>
            <div className="bd-saved-ideas__grid">
              <Link to="/products/category/hydraulic-components" className="bd-idea">
                <span>01</span>
                <strong>Hydraulics</strong>
                <small>Pumps, motors, valves and seals</small>
                <ArrowUpRight className="icon-16" />
              </Link>
              <Link to="/products/category/undercarriage-track-components" className="bd-idea">
                <span>02</span>
                <strong>Undercarriage</strong>
                <small>Tracks, rollers, idlers and chains</small>
                <ArrowUpRight className="icon-16" />
              </Link>
              <Link to="/products/all" className="bd-idea">
                <span>03</span>
                <strong>All parts</strong>
                <small>Search by part number or machine</small>
                <ArrowUpRight className="icon-16" />
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
