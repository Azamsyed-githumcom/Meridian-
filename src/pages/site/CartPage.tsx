import { Link } from "react-router-dom";
import { CtaBand, PageHero } from "@/components/site/PageKit.js";
import { QuantityStepper } from "@/components/QuantityStepper.js";
import { ArrowRight } from "@/components/Icons.js";
import { useCart } from "@/hooks/cart.js";
import { formatPrice, parseJson } from "@/utils/utils.js";

export function CartPage() {
  const { items, count, remove, setQuantity } = useCart();

  return (
    <div className="pg-page">
      <PageHero
        eyebrow="Cart"
        title={<>Your parts <em>cart.</em></>}
        intro="Keep parts together while you compare fitment, then send the list to a specialist for confirmed availability and pricing."
        crumbs={[{ label: "Cart" }]}
      >
        <Link to="/products" className="ns-btn ns-btn--ghost ns-btn--lg">Continue shopping</Link>
      </PageHero>

      <section className="pg-section pg-section--tight">
        <div className="ns-container">
          {items.length ? (
            <div className="pd-cart">
              <div className="pd-cart__list">
                {items.map(({ product, quantity }) => {
                  const image = parseJson<string[]>(product.images, [])[0];
                  return (
                    <article className="pd-cart-row" key={product.id}>
                      <Link to={`/products/${product.slug}`} className="pd-cart-row__media" aria-label={`View ${product.name}`}>
                        {image ? <img src={image} alt={product.name} loading="lazy" /> : <span className="image-fallback">Hammer Industrial</span>}
                      </Link>
                      <div className="pd-cart-row__body">
                        <span className="pd-cart-row__kicker">
                          {product.category.name}
                          {product.partNumber ? ` · ${product.partNumber}` : ""}
                        </span>
                        <h3><Link to={`/products/${product.slug}`}>{product.name}</Link></h3>
                        <p>{product.equipmentBrand ?? "Various"} · {product.equipmentModel ?? "Confirm fitment"}</p>
                      </div>
                      <div className="pd-cart-row__side">
                        <QuantityStepper
                          value={quantity}
                          onChange={(value) => setQuantity(product.id, value)}
                          label={`Quantity for ${product.name}`}
                        />
                        <span className="pd-cart-row__price">
                          {product.price > 0 ? formatPrice(product.price * quantity, product.currency) : "Price on request"}
                        </span>
                        <button type="button" className="pd-cart-row__remove" onClick={() => remove(product.id)}>
                          Remove
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <aside className="pd-cart-summary">
                <h2>Quote summary</h2>
                <div className="pd-cart-summary__row"><span>Items</span><strong>{count}</strong></div>
                <div className="pd-cart-summary__row"><span>Pricing</span><strong>On request</strong></div>
                <p>Send this list to our team for confirmed fitment, lead times and pricing.</p>
                <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
                <Link to="/products" className="ns-btn ns-btn--ghost">Continue shopping</Link>
              </aside>
            </div>
          ) : (
            <div className="pg-empty">
              <h2>Your cart is empty.</h2>
              <p>Browse categories and add parts to build a quote request, or send us a part number directly.</p>
              <div className="pg-empty__actions">
                <Link to="/products" className="ns-btn ns-btn--primary">Browse products <ArrowRight /></Link>
                <Link to="/quote" className="ns-btn ns-btn--ghost">Request a quote</Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <CtaBand
        title={<>Ready to confirm <em>fitment?</em></>}
        intro="Send your machine model and serial number with your list. A specialist will confirm compatibility, availability and pricing."
        primary={{ to: "/quote", label: "Request a quote" }}
        secondary={{ to: "/products/all", label: "Explore all products" }}
      />
    </div>
  );
}
