import { Link } from "react-router-dom";
import { ArrowUpRight, MailIcon, PhoneIcon } from "./Icons.js";
import { companyInfo } from "@/utils/siteData.js";
import { useCatalogueCategories } from "@/hooks/catalogueCategories.js";
import { BrandLogo } from "./BrandLogo.js";

const companyLinks = [
  { to: "/about", label: "About us" },
  { to: "/services", label: "Services" },
  { to: "/machinery", label: "Machinery" },
  { to: "/industries", label: "Industries" },
  { to: "/brands", label: "Brands" },
  { to: "/careers", label: "Careers" },
  { to: "/contact", label: "Contact" },
];

export function SiteFooter() {
  const categories = useCatalogueCategories();
  return (
    <footer className="ns-footer ns-footer--compact">
      <div className="ns-footer__inner">
        <div className="ns-footer__brand">
          <BrandLogo variant="light" className="ns-footer__logo" />
          <p className="ns-footer__desc">
            Replacement parts and fitment support for heavy equipment teams across Canada.
          </p>
          <div className="ns-footer__contact">
            <a className="ns-footer__contact-item" href={companyInfo.phoneHref}>
              <PhoneIcon />
              <span>{companyInfo.phone}</span>
            </a>
            <a className="ns-footer__contact-item" href={companyInfo.emailHref}>
              <MailIcon />
              <span>{companyInfo.email}</span>
            </a>
          </div>
        </div>

        <div className="ns-footer__link-groups">
          <nav className="ns-footer__col" aria-label="Product categories">
            <h4>Parts</h4>
            <ul>
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link to={`/products/category/${category.slug}`}>{category.name}</Link>
                </li>
              ))}
              <li><Link to="/products/all">All products</Link></li>
            </ul>
          </nav>

          <nav className="ns-footer__col" aria-label="Company pages">
            <h4>Company</h4>
            <ul>
              {companyLinks.map((link) => (
                <li key={link.to}><Link to={link.to}>{link.label}</Link></li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="ns-footer__action">
          <p className="ns-footer__action-label">Parts support</p>
          <h3>Need help finding the right part?</h3>
          <p>Share a part number or machine details. We&apos;ll help confirm fitment.</p>
          <div className="ns-footer__actions">
            <Link to="/quote" className="ns-footer__button ns-footer__button--primary">
              Request a quote <ArrowUpRight />
            </Link>
            <Link to="/contact" className="ns-footer__button">
              Contact us
            </Link>
          </div>
        </div>
      </div>

      <div className="ns-footer__bottom">
        <div className="ns-footer__bottom-inner">
          <p>© {new Date().getFullYear()} {companyInfo.name}. All rights reserved.</p>
          <div className="ns-footer__bottom-links">
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <span className="ns-footer__note">OEM names are used for identification only.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
