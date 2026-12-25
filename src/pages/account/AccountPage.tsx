import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { useCart } from "@/hooks/cart.js";
import {
  ArrowRight,
  ArrowUpRight,
  CartIcon,
  CheckCircleIcon,
  ClockIcon,
  HeadsetIcon,
  OrdersIcon,
  QuoteIcon,
  SendIcon,
} from "@/components/Icons.js";
import { BuyerEmptyState, BuyerLoading, BuyerPill } from "@/components/buyer/BuyerUI.js";
import {
  formatDate,
  formatPrice,
  initials,
  inquiryStatusLabel,
  orderStatusLabel,
  parseJson,
  timeAgo,
} from "@/utils/utils.js";
import type { BuyerOverview, Product } from "@/utils/types.js";

const greetingForNow = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

const profileCompletion = (user: {
  name: string;
  email: string;
  company: string | null;
  country: string | null;
  city: string | null;
  phone: string | null;
  bio: string | null;
}) => {
  const fields = [user.name, user.email, user.company, user.country, user.city, user.phone, user.bio];
  return Math.round((fields.filter((value) => value && String(value).trim()).length / fields.length) * 100);
};

export function AccountPage() {
  const { user } = useAuth();
  const { items, count, has, add } = useCart();
  const [data, setData] = useState<BuyerOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setError(null);
    api
      .get<BuyerOverview>("/buyer/overview")
      .then((next) => {
        if (alive) setData(next);
      })
      .catch((err) => {
        console.error(err);
        if (alive) {
          setError(err instanceof Error ? err.message : "We could not load your dashboard overview. Please try again.");
        }
      });
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  if (!user) return null;

  const finished = Math.min(100, Math.round((profileCompletion(user) / 100) * 100));
  const readyQuotes = data?.recentQuotations.filter((quote) => quote.status === "RESPONDED" && quote.pricing && !quote.pricing.isDraft && quote.leadStatus !== "CLOSED") ?? [];
  const firstName = user.name.split(" ")[0] || user.name;

  return (
    <div className="bd-page">
      <header className="bd-hero">
        <div className="bd-hero__copy">
          <span className="bd-eyebrow">
            Buyer workspace <i aria-hidden="true" /> {formatDate(new Date())}
          </span>
          <h1>
            {greetingForNow()}, <em>{firstName}.</em>
          </h1>
          <p>
            Keep every quote, order and saved part in one calm place. Your sourcing team is ready
            whenever you need a hand.
          </p>
          <div className="bd-hero__actions">
            <Link to="/products/all" className="bd-btn bd-btn--accent">
              Browse catalogue <ArrowRight className="icon-16" />
            </Link>
            <Link to="/quote" className="bd-btn bd-btn--ghost-light">
              Request a custom quote <ArrowUpRight className="icon-16" />
            </Link>
          </div>
        </div>

        <aside className="bd-hero__card" aria-label="Account snapshot">
          <div className="bd-hero__card-top">
            <span className="bd-hero__card-label">Your workspace</span>
            <span className="bd-hero__role">Buyer account</span>
          </div>
          <div className="bd-hero__identity">
            <span className="bd-avatar">{initials(user.name)}</span>
            <div>
              <strong>{user.name}</strong>
              <span>{user.company ?? "Independent buyer"}</span>
              <small>{user.email}</small>
            </div>
          </div>
          <div className="bd-hero__stats">
            <div>
              <small>Orders placed</small>
              <strong>{data?.metrics.totalOrders ?? "—"}</strong>
            </div>
            <div>
              <small>Order value</small>
              <strong>{data ? formatPrice(data.metrics.totalSpend) : "—"}</strong>
            </div>
            <div>
              <small>Member since</small>
              <strong>{formatDate(user.createdAt)}</strong>
            </div>
          </div>
        </aside>
      </header>

      {error ? (
        <div className="bd-alert bd-alert--error" role="alert">
          <span>{error}</span>{" "}
          <button
            type="button"
            className="bd-btn bd-btn--outline bd-btn--sm"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Try again
          </button>
        </div>
      ) : !data ? (
        <BuyerLoading rows={4} />
      ) : (
        <>
          <section className="bd-kpis" aria-label="Account summary">
            <Link to="/account/inquiries" className="bd-kpi">
              <span className="bd-kpi__icon"><QuoteIcon /></span>
              <div className="bd-kpi__body">
                <span className="bd-kpi__label">Pending quotes</span>
                <strong>{data.metrics.openInquiries}</strong>
                <small>Awaiting admin pricing</small>
              </div>
              <ArrowUpRight className="bd-kpi__arrow" />
            </Link>
            <Link to="/account/quotations" className="bd-kpi bd-kpi--accent">
              <span className="bd-kpi__icon"><SendIcon /></span>
              <div className="bd-kpi__body">
                <span className="bd-kpi__label">Quotations ready</span>
                <strong>{data.metrics.respondedQuotes}</strong>
                <small>Review pricing or place an order</small>
              </div>
              <ArrowUpRight className="bd-kpi__arrow" />
            </Link>
            <Link to="/account/orders" className="bd-kpi">
              <span className="bd-kpi__icon"><OrdersIcon /></span>
              <div className="bd-kpi__body">
                <span className="bd-kpi__label">Active orders</span>
                <strong>{data.metrics.activeOrders}</strong>
                <small>{data.metrics.inTransit} moving through fulfilment</small>
              </div>
              <ArrowUpRight className="bd-kpi__arrow" />
            </Link>
            <Link to="/account/saved" className="bd-kpi">
              <span className="bd-kpi__icon"><CartIcon /></span>
              <div className="bd-kpi__body">
                <span className="bd-kpi__label">Saved parts</span>
                <strong>{count}</strong>
                <small>{items.length ? "Ready to request a quote" : "Build your next parts list"}</small>
              </div>
              <ArrowUpRight className="bd-kpi__arrow" />
            </Link>
          </section>

          <div className="bd-grid bd-grid--overview">
            <section className="bd-card">
              <div className="bd-card__head">
                <div>
                  <h2>Recent quote requests</h2>
                  <p>Track requests from submission through admin pricing and final outcome.</p>
                </div>
                <Link to="/account/inquiries" className="bd-link">
                  View all <ArrowUpRight className="icon-14" />
                </Link>
              </div>
              {data.recentInquiries.length ? (
                <ul className="bd-list">
                  {data.recentInquiries.slice(0, 4).map((inquiry) => (
                    <li key={inquiry.id}>
                      <Link to="/account/inquiries" className="bd-list__row">
                        <span className="bd-list__media">
                          {inquiry.product?.image ? (
                            <img src={inquiry.product.image} alt="" loading="lazy" />
                          ) : (
                            <QuoteIcon />
                          )}
                        </span>
                        <span className="bd-list__copy">
                          <strong>{inquiry.product?.name ?? "Part request"}</strong>
                          <small>
                            {inquiry.supplier?.supplierProfile?.companyName ?? inquiry.supplier?.company ?? "Supplier"} ·{" "}
                            {inquiry.quantity ? `${inquiry.quantity} units` : "Quantity on request"} ·{" "}
                            {timeAgo(inquiry.createdAt)}
                          </small>
                        </span>
                        <BuyerPill
                          status={inquiry.status}
                          label={inquiryStatusLabel[inquiry.status] ?? inquiry.status}
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <BuyerEmptyState
                  icon={<QuoteIcon />}
                  title="No quote requests yet"
                  description="Find a part in the catalogue and send your first request. Supplier replies will appear here."
                  action={
                    <Link to="/products/all" className="bd-btn bd-btn--primary bd-btn--sm">
                      Browse catalogue <ArrowRight className="icon-14" />
                    </Link>
                  }
                />
              )}
            </section>

            <div className="bd-stack">
              <section className="bd-card bd-card--accent">
                <div className="bd-card__head">
                  <div>
                    <h2>Quotations ready to review</h2>
                    <p>Pricing from our team is ready for your decision.</p>
                  </div>
                  <Link to="/account/quotations" className="bd-link">
                    Quote responses <ArrowUpRight className="icon-14" />
                  </Link>
                </div>
                {readyQuotes.length ? (
                  <ul className="bd-quote-mini">
                    {readyQuotes.slice(0, 3).map((quote) => (
                      <li key={quote.id}>
                        <Link to="/account/quotations">
                          <span className="bd-quote-mini__top">
                            <strong>{quote.productName}</strong>
                            <BuyerPill status="RESPONDED" label="Ready to order" />
                          </span>
                          <span className="bd-quote-mini__meta">
                            {quote.supplier.companyName} · {quote.reference}
                          </span>
                          <span className="bd-quote-mini__price">
                            {quote.pricing ? formatPrice(quote.pricing.total, quote.pricing.currency || "CAD") : "Price on request"}
                            {(quote.pricing?.deliveryTime || quote.quotedLeadTime) ? <small> · {quote.pricing?.deliveryTime || quote.quotedLeadTime}</small> : null}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="bd-mini-empty">
                    <CheckCircleIcon />
                    <div>
                      <strong>You are all caught up</strong>
                      <p>No quotations are waiting for a decision right now.</p>
                    </div>
                  </div>
                )}
              </section>

              <section className="bd-card bd-card--profile">
                <div className="bd-card__head">
                  <div>
                    <h2>Profile strength</h2>
                    <p>Complete details help suppliers quote accurately.</p>
                  </div>
                  <Link to="/account/profile" className="bd-link">
                    Edit <ArrowUpRight className="icon-14" />
                  </Link>
                </div>
                <div className="bd-progress">
                  <div className="bd-progress__bar">
                    <span style={{ width: `${finished}%` }} />
                  </div>
                  <span className="bd-progress__value">{finished}%</span>
                </div>
                <p className="bd-card__note">
                  Company, delivery city and phone on file make fitment and freight conversations faster.
                </p>
              </section>
            </div>
          </div>

          <section className="bd-card">
            <div className="bd-card__head">
              <div>
                <h2>Recent orders</h2>
                <p>Track fulfilment from confirmation to delivery.</p>
              </div>
              <Link to="/account/orders" className="bd-link">
                View all orders <ArrowUpRight className="icon-14" />
              </Link>
            </div>
            {data.recentOrders.length ? (
              <div className="bd-order-list">
                {data.recentOrders.slice(0, 4).map((order) => (
                  <Link to="/account/orders" className="bd-order-row" key={order.id}>
                    <span className="bd-order-row__media">
                      {order.productImage ? (
                        <img src={order.productImage} alt="" loading="lazy" />
                      ) : (
                        <OrdersIcon />
                      )}
                    </span>
                    <span className="bd-order-row__copy">
                      <strong>{order.productName}</strong>
                      <small>
                        {order.orderNumber} · {order.supplier.companyName} · {order.quantity} unit
                        {order.quantity === 1 ? "" : "s"}
                      </small>
                    </span>
                    <span className="bd-order-row__date">{formatDate(order.placedAt)}</span>
                    <span className="bd-order-row__total">{formatPrice(order.total, order.currency)}</span>
                    <BuyerPill
                      status={order.status}
                      label={orderStatusLabel[order.status] ?? order.status}
                    />
                    <ArrowUpRight className="bd-order-row__arrow icon-16" />
                  </Link>
                ))}
              </div>
            ) : (
              <BuyerEmptyState
                icon={<OrdersIcon />}
                title="No orders yet"
                description="When you place an order from a priced quotation, your orders and tracking will appear here."
                action={
                  <Link to="/account/quotations" className="bd-btn bd-btn--primary bd-btn--sm">
                    View quote responses <ArrowRight className="icon-14" />
                  </Link>
                }
              />
            )}
          </section>

          <section className="bd-recommend" aria-label="Recommended parts">
            <div className="bd-card__head">
              <div>
                <h2>Recommended for your fleet</h2>
                <p>Popular approved parts from verified suppliers.</p>
              </div>
              <Link to="/products/all" className="bd-link">
                Explore catalogue <ArrowUpRight className="icon-14" />
              </Link>
            </div>
            <div className="bd-products">
              {data.recommendedProducts.map((product) => (
                <ProductCardMini
                  key={product.id}
                  product={product}
                  saved={has(product.id)}
                  onSave={() => add(product, 1)}
                />
              ))}
            </div>
          </section>

          <section className="bd-support">
            <div className="bd-support__icon"><HeadsetIcon /></div>
            <div>
              <h2>Not sure which part fits your machine?</h2>
              <p>Send a part number or machine serial and our parts specialists will confirm fitment for you.</p>
            </div>
            <Link to="/quote" className="bd-btn bd-btn--primary">
              Request a quote <ArrowRight className="icon-16" />
            </Link>
          </section>
        </>
      )}
    </div>
  );
}

function ProductCardMini({
  product,
  saved,
  onSave,
}: {
  product: Product;
  saved: boolean;
  onSave: () => void;
}) {
  const image = parseJson<string[]>(product.images, [])[0];
  return (
    <article className="bd-product">
      <Link to={`/products/${product.slug}`} className="bd-product__media">
        {image ? <img src={image} alt={product.name} loading="lazy" /> : <span className="bd-product__fallback">Hammer Industrial</span>}
        {product.featured && <span className="bd-product__featured">Featured</span>}
      </Link>
      <div className="bd-product__body">
        <span className="bd-product__kicker">
          {product.category?.name ?? "Parts"}
          {product.partNumber ? ` · ${product.partNumber}` : ""}
        </span>
        <h3>
          <Link to={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        <p className="bd-product__supplier">{product.supplier?.supplierProfile?.companyName ?? product.supplier?.company ?? "Verified supplier"}</p>
        <div className="bd-product__foot">
          <strong>{product.price > 0 ? formatPrice(product.price, product.currency) : "Price on request"}</strong>
          <button
            type="button"
            className={`bd-save-btn${saved ? " is-saved" : ""}`}
            onClick={onSave}
            disabled={saved}
            aria-label={saved ? `${product.name} is in your saved parts` : `Save ${product.name} to your parts list`}
          >
            {saved ? (
              <>
                <CheckCircleIcon className="icon-14" /> Saved
              </>
            ) : (
              <>
                <CartIcon className="icon-14" /> Save
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
