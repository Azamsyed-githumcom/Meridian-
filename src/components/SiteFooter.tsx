import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Mark } from "./Icons.js";

const productLinks = [
  { to: "/products?category=hydraulics", label: "Hydraulic Systems" },
  { to: "/products?category=undercarriage", label: "Undercarriage" },
  { to: "/products?category=ground-engaging", label: "Ground Engaging Tools" },
  { to: "/products?category=engine", label: "Engine Components" },
  { to: "/products?category=drivetrain", label: "Drivetrain & Final Drive" },
];

const companyLinks = [
  { to: "/about", label: "About Northstar" },
  { to: "/services", label: "Services" },
  { to: "/markets", label: "Markets & Applications" },
  { to: "/brands", label: "Brands" },
  { to: "/industry", label: "Industry Insights" },
  { to: "/contact", label: "Contact" },
];

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="site-footer-cta">
      <div className="site-footer-cta-copy">
        <p className="h-eyebrow h-eyebrow--light"><span className="h-eyebrow-line" />Keep your fleet moving</p>
        <h2>Need a hard-to-find part?<br /><em>We&apos;ll help you track it down.</em></h2>
      </div>
      <div className="site-footer-cta-actions">
        <Link to="/contact" className="h-btn h-btn--primary">Request a quote <ArrowRight className="icon-16" /></Link>
        <a href="tel:18005550148" className="site-footer-phone">
          <span>Or call us directly</span>
          <strong>1 800 555 0148</strong>
        </a>
      </div>
    </div>

    <div className="site-footer-main">
      <div className="site-footer-brand">
        <Link to="/" className="site-brand site-brand--footer" aria-label="Northstar Parts home">
          <span className="site-brand-mark"><Mark /></span>
          <span className="site-brand-name">
            <b>Northstar</b>
            <small>Industrial Parts &amp; Supply</small>
          </span>
        </Link>
        <p className="site-footer-about">A dependable Canadian source for replacement parts and equipment support - helping construction, mining, forestry, and industrial crews reduce downtime and get back to work.</p>
        <div className="site-footer-badges">
          <span>Fitment support</span>
          <span>Canada-wide shipping</span>
          <span>OEM &amp; aftermarket</span>
        </div>
      </div>

      <div className="site-footer-col">
        <h3>Parts</h3>
        <ul>
          {productLinks.map((l) => <li key={l.to}><Link to={l.to}>{l.label}</Link></li>)}
          <li><Link to="/parts-search" className="site-footer-col-featured">All parts search <ArrowUpRight className="icon-14" /></Link></li>
        </ul>
      </div>

      <div className="site-footer-col">
        <h3>Company</h3>
        <ul>
          {companyLinks.map((l) => <li key={l.to}><Link to={l.to}>{l.label}</Link></li>)}
        </ul>
      </div>

      <div className="site-footer-col site-footer-col--contact">
        <h3>Talk to a specialist</h3>
        <p className="site-footer-contact-note">Real people, practical answers. Reach out for quotes, fitment help, or sourcing requests.</p>
        <a className="site-footer-contact-item" href="tel:18005550148">
          <span className="site-footer-contact-label">Phone</span>
          <strong>1 800 555 0148</strong>
        </a>
        <a className="site-footer-contact-item" href="mailto:parts@northstarcomponents.ca">
          <span className="site-footer-contact-label">Email</span>
          <strong>parts@northstarcomponents.ca</strong>
        </a>
        <div className="site-footer-contact-item">
          <span className="site-footer-contact-label">Hours / Location</span>
          <strong>Mon - Fri, 7:00 AM - 6:00 PM MST</strong>
          <span className="site-footer-contact-sub">Edmonton, Alberta, Canada</span>
        </div>
      </div>
    </div>

    <div className="site-footer-bottom">
      <p>Ac {new Date().getFullYear()} Northstar Industrial Parts &amp; Supply. All rights reserved.</p>
      <div className="site-footer-bottom-links">
        <Link to="/privacy">Privacy Policy</Link>
        <Link to="/terms">Terms</Link>
        <span className="site-footer-note">OEM names are used for identification only.</span>
      </div>
    </div>
  </footer>;
}
