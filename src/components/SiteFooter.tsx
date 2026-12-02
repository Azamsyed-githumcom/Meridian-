import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/auth.js";
import { ArrowUpRight, Mark } from "./Icons.js";

export function SiteFooter() {
  const { user } = useAuth();
  const ctaHref = user
    ? user.role === "BUYER"
      ? "/account"
      : user.role === "SUPPLIER"
        ? "/dashboard"
        : "/admin"
    : "/register";

  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Mark className="footer-mark" />
          <h2>A better way to<br /><em>source the world.</em></h2>
          <Link to={ctaHref} className="footer-cta">
            {user ? "Go to your workspace" : "Create an account"} <ArrowUpRight className="icon-16" />
          </Link>
        </div>
        <div className="footer-columns">
          <div>
            <h3>Marketplace</h3>
            <Link to="/marketplace">Browse catalogue</Link>
            <Link to="/suppliers">Supplier directory</Link>
            <Link to="/cart">Sourcing list</Link>
            <Link to="/marketplace?category=lighting">Lighting</Link>
            <Link to="/marketplace?category=furniture">Furniture</Link>
          </div>
          <div>
            <h3>For suppliers</h3>
            <Link to="/register?role=SUPPLIER">Become a supplier</Link>
            <Link to="/login">Supplier sign in</Link>
            <Link to="/#how-it-works">Review process</Link>
          </div>
          <div>
            <h3>For buyers</h3>
            <Link to="/register?role=BUYER">Create a buyer account</Link>
            <Link to="/marketplace">Start sourcing</Link>
            <Link to="/#journal">Trade notes</Link>
          </div>
          <div>
            <h3>Meridian</h3>
            <p>34 Bishopsgate<br />London EC2N 4AJ</p>
            <a href="mailto:hello@meridian.trade">hello@meridian.trade</a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 Meridian Trade Index</span>
        <span>Curated. Verified. Directly sourced.</span>
        <a href="mailto:hello@meridian.trade">Contact the desk</a>
      </div>
    </footer>
  );
}
