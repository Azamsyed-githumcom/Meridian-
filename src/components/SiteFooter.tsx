import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, MailIcon, MapPinIcon, PhoneIcon, SendIcon } from "./Icons.js";
import { companyInfo, productCategories } from "@/utils/siteData.js";

const companyLinks = [
  { to: "/about", label: "About us" },
  { to: "/services", label: "Services" },
  { to: "/careers", label: "Careers" },
];

const exploreLinks = [
  { to: "/machinery", label: "Machinery" },
  { to: "/industries", label: "Industries" },
  { to: "/brands", label: "Brands" },
  { to: "/contact", label: "Contact" },
  { to: "/quote", label: "Request a quote" },
];

export function SiteFooter() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  function handleSubscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  }

  return (
    <footer className="ns-footer">
      <div className="ns-footer__news">
        <div className="ns-footer__news-inner">
          <div>
            <h3>Parts availability, straight to your inbox.</h3>
            <p>New arrivals, sourcing updates and maintenance guides — no noise.</p>
          </div>
          <form className="ns-footer__form" onSubmit={handleSubscribe}>
            <MailIcon />
            <input
              type="email"
              required
              placeholder="Your work email"
              aria-label="Email address"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <button type="submit">
              Subscribe <SendIcon />
            </button>
            {subscribed && <p className="ns-footer__thanks">Thanks — you&apos;re on the list.</p>}
          </form>
        </div>
      </div>

      <div className="ns-footer__inner">
        <div className="ns-footer__brand">
          <img className="ns-footer__logo" src="/images/logo-light.png" alt="Northstar — Industrial Parts & Supply" />
          <p className="ns-footer__desc">
            A dependable Canadian source for replacement parts and equipment support — helping construction, mining,
            forestry and industrial crews reduce downtime and get back to work.
          </p>
          <div className="ns-footer__badges">
            <span>Fitment support</span>
            <span>Canada-wide shipping</span>
            <span>OEM &amp; aftermarket</span>
          </div>
          <div className="ns-footer__contact">
            <a className="ns-footer__contact-item" href={companyInfo.phoneHref}>
              <PhoneIcon />
              <span><strong>{companyInfo.phone}</strong>{companyInfo.hours}</span>
            </a>
            <a className="ns-footer__contact-item" href={companyInfo.emailHref}>
              <MailIcon />
              <span><strong>{companyInfo.email}</strong>Quotes &amp; fitment help</span>
            </a>
            <div className="ns-footer__contact-item">
              <MapPinIcon />
              <span><strong>{companyInfo.address}</strong>Canada-wide shipping</span>
            </div>
          </div>
        </div>

        <div className="ns-footer__col">
          <h4>Products</h4>
          <ul>
            {productCategories.map((category) => (
              <li key={category.slug}>
                <Link to={`/products/category/${category.slug}`}>{category.short}</Link>
              </li>
            ))}
            <li><Link to="/products/all">All products</Link></li>
          </ul>
        </div>

        <div className="ns-footer__col">
          <h4>Company</h4>
          <ul>
            {companyLinks.map((link) => (
              <li key={link.to}><Link to={link.to}>{link.label}</Link></li>
            ))}
          </ul>
        </div>

        <div className="ns-footer__col">
          <h4>Explore</h4>
          <ul>
            {exploreLinks.map((link) => (
              <li key={link.to}><Link to={link.to}>{link.label}</Link></li>
            ))}
          </ul>
        </div>
      </div>

      <div className="ns-footer__bottom">
        <div className="ns-footer__bottom-inner">
          <p>© {new Date().getFullYear()} {companyInfo.name}. All rights reserved.</p>
          <div className="ns-footer__bottom-links">
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms &amp; Conditions</Link>
            <Link to="/contact">Contact <ArrowUpRight /></Link>
            <span className="ns-footer__note">OEM names are used for identification only.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
