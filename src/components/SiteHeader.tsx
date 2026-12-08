import { FormEvent, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/auth.js";
import { useCart } from "@/hooks/cart.js";
import { api } from "@/utils/api.js";
import {
  ArrowRight,
  BagIcon,
  ChevronDown,
  CloseIcon,
  GlobeIcon,
  MenuIcon,
  ProfileIcon,
  SearchIcon,
} from "./Icons.js";

const navItems = [
  { to: "/", label: "Home" },
  { to: "/products", label: "Products" },
  { to: "/parts-search", label: "Parts Search" },
  { to: "/markets", label: "Markets" },
  { to: "/services", label: "Services" },
  { to: "/about", label: "Company" },
  { to: "/contact", label: "Contact" },
];

const regions = [
  { code: "CA", label: "Canada", currency: "CAD" },
  { code: "US", label: "United States", currency: "USD" },
  { code: "GL", label: "Global", currency: "USD" },
];

export function SiteHeader() {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { items } = useCart();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [globalOpen, setGlobalOpen] = useState(false);
  const [region, setRegion] = useState(regions[0]);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);

  const workspaceHref = user?.role === "ADMIN" ? "/admin" : user?.role === "SUPPLIER" ? "/dashboard" : "/account";
  const isHome = location.pathname === "/";

  useEffect(() => { setMenuOpen(false); setSearchOpen(false); setGlobalOpen(false); }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSearchOpen(false);
    navigate(`/parts-search${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`);
  };

  const logout = async () => { await api.post("/auth/logout"); await refresh(); navigate("/"); };

  return <header className={`ns-header ${isHome ? "ns-header--overlay" : ""} ${scrolled ? "ns-header--scrolled" : ""}`}>
    <div className="ns-header__inner">
      <Link to="/" className="ns-brand" aria-label="Northstar home">
        <img className="ns-brand__logo" src="/images/logo.png" alt="Northstar — Industrial Parts & Supply" />
      </Link>

      <span className="ns-header__sep" aria-hidden="true" />

      <nav className="ns-nav" aria-label="Primary navigation">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) => `ns-nav__link ${isActive ? "is-active" : ""}`}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="ns-actions">
        <span className="ns-actions__sep" aria-hidden="true" />
        <div className="ns-global">
          <button
            type="button"
            className="ns-global__btn"
            aria-haspopup="true"
            aria-expanded={globalOpen}
            aria-label={`Region: ${region.label} (${region.currency})`}
            onClick={() => { setGlobalOpen((open) => !open); setMenuOpen(false); }}
          >
            <GlobeIcon />
            <span>{region.currency}</span>
            <ChevronDown />
          </button>
          {globalOpen && (
            <div className="ns-global__menu" role="menu">
              {regions.map((option) => (
                <button
                  key={option.code}
                  type="button"
                  role="menuitem"
                  className={option.code === region.code ? "is-selected" : ""}
                  onClick={() => { setRegion(option); setGlobalOpen(false); }}
                >
                  <span>{option.label}</span>
                  <em>{option.currency}</em>
                </button>
              ))}
            </div>
          )}
        </div>
        <span className="ns-actions__sep" aria-hidden="true" />

        <button
          type="button"
          className="ns-icon-btn"
          aria-label="Search parts"
          aria-expanded={searchOpen}
          onClick={() => { setSearchOpen((open) => !open); setMenuOpen(false); setGlobalOpen(false); }}
        >
          <SearchIcon />
        </button>

        <Link to={user ? workspaceHref : "/login"} className="ns-icon-btn ns-icon-btn--account" aria-label={user ? "Account" : "Sign in"}>
          <ProfileIcon />
        </Link>

        <Link to="/cart" className="ns-icon-btn" aria-label="Cart">
          <BagIcon />
          {items.length > 0 && <b className="ns-cart-badge">{items.length}</b>}
        </Link>

        <button
          type="button"
          className="ns-menu-toggle"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => { setMenuOpen((open) => !open); setSearchOpen(false); setGlobalOpen(false); }}
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
    </div>

    <div className={`ns-mobile ${menuOpen ? "is-open" : ""}`} aria-hidden={!menuOpen}>
      <div className="ns-mobile__inner">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `ns-mobile__link ${isActive ? "is-active" : ""}`}
            onClick={() => setMenuOpen(false)}
          >
            {item.label}
            <ArrowRight className="icon-16" />
          </NavLink>
        ))}
        <div className="ns-mobile__foot">
          <Link to={user ? workspaceHref : "/login"} onClick={() => setMenuOpen(false)}>{user ? "My account" : "Sign in"}</Link>
          <Link to="/cart" onClick={() => setMenuOpen(false)}>Cart ({items.length})</Link>
          <a href="tel:18005550148">1 800 555 0148</a>
          {user && <button type="button" className="ns-mobile__signout" onClick={logout}>Sign out</button>}
        </div>
      </div>
    </div>

    {searchOpen && (
      <div className="ns-search" role="dialog" aria-modal="true" aria-label="Search parts">
        <button className="ns-search__scrim" type="button" onClick={() => setSearchOpen(false)} aria-label="Close search" />
        <div className="ns-search__panel">
          <div className="ns-search__head">
            <p>Parts search</p>
            <button className="ns-search__close" type="button" onClick={() => setSearchOpen(false)} aria-label="Close search">
              <CloseIcon />
            </button>
          </div>
          <form onSubmit={submit} className="ns-search__form">
            <SearchIcon />
            <label htmlFor="ns-global-search" className="sr-only">Search parts</label>
            <input
              id="ns-global-search"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Part number, brand, machine model, or keyword..."
            />
            <button type="submit">Search <ArrowRight /></button>
          </form>
        </div>
      </div>
    )}
  </header>;
}
