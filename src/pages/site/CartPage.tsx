import { Link } from "react-router-dom";
import { ArrowRight } from "../../components/Icons.js";
import { useCart } from "@/hooks/cart.js";
import { formatPrice } from "@/utils/utils.js";

export function CartPage() {
  const { items, remove } = useCart();
  return <div className="cart-page">
    <header className="utility-hero"><span className="section-number">Sourcing list / {String(items.length).padStart(2, "0")} lines</span><h1>Plan your<br /><em>next order.</em></h1><p>Keep promising products together, then open each dossier to send a direct inquiry to its supplier.</p></header>
    {items.length ? <section className="cart-list">{items.map((product, index) => <article className="cart-row" key={product.id}><span>{String(index + 1).padStart(2, "0")}</span><div><small>{product.category.name} · {product.supplier.supplierProfile?.companyName ?? product.supplier.company ?? "Independent supplier"}</small><h2><Link to={`/products/${product.slug}`}>{product.name}</Link></h2><p>{formatPrice(product.price, product.currency)} / unit · MOQ {product.moq}</p></div><Link className="text-link" to={`/products/${product.slug}#inquiry`}>Inquire <ArrowRight className="icon-16" /></Link><button className="cart-remove" onClick={() => remove(product.id)} aria-label={`Remove ${product.name}`}>Remove</button></article>)}</section> : <section className="empty-state"><span>00</span><h2>Your sourcing list is open.</h2><p>Save products here while you compare suppliers and order terms.</p><Link to="/marketplace" className="button-dark">Browse the catalogue <ArrowRight className="icon-16" /></Link></section>}
  </div>;
}
