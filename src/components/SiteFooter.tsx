import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ClockIcon,
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  SendIcon,
  WhatsAppIcon,
  YouTubeIcon,
} from "./Icons.js";

const productLinks = [
  { to: "/products?category=hydraulics", label: "Hydraulic Systems" },
  { to: "/products?category=undercarriage", label: "Undercarriage" },
  { to: "/products?category=ground-engaging", label: "Ground Engaging Tools" },
  { to: "/products?category=engine", label: "Engine Components" },
  { to: "/products?category=drivetrain", label: "Drivetrain & Final Drive" },
  { to: "/parts-search", label: "All parts search" },
];

const companyLinks = [
  { to: "/about", label: "About Northstar" },
  { to: "/services", label: "Services" },
  { to: "/markets", label: "Markets & Applications" },
  { to: "/brands", label: "Brands" },
  { to: "/industry", label: "Industry Insights" },
  { to: "/contact", label: "Contact" },
];

const socials = [
  { label: "Facebook", href: "#", Icon: FacebookIcon },
  { label: "LinkedIn", href: "#", Icon: LinkedInIcon },
  { label: "Instagram", href: "#", Icon: InstagramIcon },
  { label: "YouTube", href: "#", Icon: YouTubeIcon },
  { label: "WhatsApp", href: "#", Icon: WhatsAppIcon },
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
            {subscribed && (
              <p className="ns-footer__thanks">Thanks — you&apos;re on the list.</p>
            )}
          </form>
        </div>
      </div>

      <div className="ns-footer__inner">
        <div className="ns-footer__brand">
          <img
            className="ns-footer__logo"
            src="/images/logo-light.png"
            alt="Northstar — Industrial Parts & Supply"
          />
          <p className="ns-footer__desc">
            A dependable Canadian source for replacement parts and equipment
            support — helping construction, mining, forestry and industrial crews
            reduce downtime and get back to work.
          </p>
          <div className="ns-footer__badges">
            <span>Fitment support</span>
            <span>Canada-wide shipping</span>
            <span>OEM &amp; aftermarket</span>
          </div>
          <div className="ns-footer__social">
            {socials.map(({ label, href, Icon }) => (
              <a key={label} href={href} aria-label={label}>
                <Icon />
              </a>
            ))}
          </div>
        </div>

        <div className="ns-footer__col">
          <h4>Parts</h4>
          <ul>
            {productLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="ns-footer__col">
          <h4>Company</h4>
          <ul>
            {companyLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="ns-footer__col">
          <h4>Talk to a specialist</h4>
          <div className="ns-footer__contact">
            <a className="ns-footer__contact-item" href="tel:18005550148">
              <PhoneIcon />
              <span>
                <strong>1 800 555 0148</strong>
                Mon–Fri, 7:00 AM – 6:00 PM MST
              </span>
            </a>
            <a
              className="ns-footer__contact-item"
              href="mailto:parts@northstarcomponents.ca"
            >
              <MailIcon />
              <span>
                <strong>parts@northstarcomponents.ca</strong>
                Quotes &amp; fitment help
              </span>
            </a>
            <div className="ns-footer__contact-item">
              <MapPinIcon />
              <span>
                <strong>Edmonton, Alberta</strong>
                Canada-wide shipping
              </span>
            </div>
            <div className="ns-footer__contact-item">
              <ClockIcon />
              <span>
                <strong>Same-day quotes</strong>
                Request a callback
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="ns-footer__bottom">
        <div className="ns-footer__bottom-inner">
          <p>
            © {new Date().getFullYear()} Northstar Industrial Parts &amp; Supply.
            All rights reserved.
          </p>
          <div className="ns-footer__bottom-links">
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/shipping-returns">
              Shipping &amp; Returns <ArrowUpRight />
            </Link>
            <span className="ns-footer__note">
              OEM names are used for identification only.
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
