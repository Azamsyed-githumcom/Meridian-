import { FormEvent, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/auth.js";
import { useCart } from "@/hooks/cart.js";
import { api } from "@/utils/api.js";
import { siteNav } from "@/utils/siteData.js";
import {
  ArrowRight,
  BagIcon,
  ChevronDown,
  CloseIcon,
  SearchIcon,
  ProfileIcon,
  MenuIcon,
} from "./Icons.js";

export function SiteHeader() {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { items } = useCart();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);

  const workspaceHref = user?.role === "ADMIN" ? "/admin" : user?.role === "SUPPLIER" ? "/dashboard" : "/account";
  const isHome = location.pathname === "/";

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
    setOpenGroup(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSearchOpen(false);
    navigate(`/products/all${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`);
  };

  const logout = async () => {
    await api.post("/auth/logout");
    await refresh();
    navigate("/");
  };

  return (
    <header className={`ns-header ${isHome ? "ns-header--overlay" : ""} ${scrolled ? "ns-header--scrolled" : ""}`}>
      <div className="ns-header__inner">
        <Link to="/" className="ns-brand" aria-label="Northstar home">
          <img className="ns-brand__logo" src="/images/logo.png" alt="Northstar — Industrial Parts & Supply" />
        </Link>

        <span className="ns-header__sep" aria-hidden="true" />

        <nav className="ns-nav" aria-label="Primary navigation">
          {siteNav.map((item) => (
            <div className="ns-navitem" key={item.label}>
              <NavLink
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) => `ns-nav__link ${isActive ? "is-active" : ""}`}
              >
                {item.label}
                {item.children && <ChevronDown className="ns-nav__chevron" />}
              </NavLink>
              {item.children && (
                <div className={`ns-dropdown ${item.label === "Products" ? "ns-dropdown--wide" : ""}`}>
                  {item.children.map((child) => (
                    <Link key={child.to} to={child.to} className="ns-dropdown__item">
                      <span className="ns-dropdown__label">{child.label}</span>
                      {child.description && <span className="ns-dropdown__desc">{child.description}</span>}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="ns-actions">
          <span className="ns-actions__sep" aria-hidden="true" />

          <button
            type="button"
            className="ns-icon-btn"
            aria-label="Search products"
            aria-expanded={searchOpen}
            onClick={() => { setSearchOpen((open) => !open); setMenuOpen(false); }}
          >
            <SearchIcon />
          </button>

          <Link
            to={user ? workspaceHref : "/login"}
            className="ns-icon-btn ns-icon-btn--account"
            aria-label={user ? "Account" : "Sign in"}
          >
            <ProfileIcon />
          </Link>

          <Link to="/cart" className="ns-icon-btn" aria-label="Quote list">
            <BagIcon />
            {items.length > 0 && <b className="ns-cart-badge">{items.length}</b>}
          </Link>

          <Link to="/quote" className="ns-header-cta">
            Request a quote <ArrowRight />
          </Link>

          <button
            type="button"
            className="ns-menu-toggle"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => { setMenuOpen((open) => !open); setSearchOpen(false); }}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      <div className={`ns-mobile ${menuOpen ? "is-open" : ""}`} aria-hidden={!menuOpen}>
        <div className="ns-mobile__inner">
          {siteNav.map((item) => (
            <div className="ns-mobile__group" key={item.label}>
              <div className="ns-mobile__row">
                <Link
                  to={item.to}
                  className={`ns-mobile__link ${
                    location.pathname === item.to ||
                    (item.to !== "/" && location.pathname.startsWith(`${item.to}/`))
                      ? "is-active"
                      : ""
                  }`}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </Link>
                {item.children && (
                  <button
                    type="button"
                    className="ns-mobile__expand"
                    aria-label={`${openGroup === item.label ? "Collapse" : "Expand"} ${item.label}`}
                    aria-expanded={openGroup === item.label}
                    onClick={() => setOpenGroup((current) => (current === item.label ? null : item.label))}
                  >
                    <ChevronDown />
                  </button>
                )}
              </div>
              {item.children && openGroup === item.label && (
                <div className="ns-mobile__sub">
                  {item.children.map((child) => (
                    <Link key={child.to} to={child.to} onClick={() => setMenuOpen(false)}>
                      {child.label}
                      <ArrowRight className="icon-16" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}

          <div className="ns-mobile__foot">
            <Link to="/quote" onClick={() => setMenuOpen(false)}>Request a quote</Link>
            <Link to={user ? workspaceHref : "/login"} onClick={() => setMenuOpen(false)}>{user ? "My account" : "Sign in"}</Link>
            <Link to="/cart" onClick={() => setMenuOpen(false)}>Quote list ({items.length})</Link>
            <a href="tel:18005550148">1 800 555 0148</a>
            {user && <button type="button" className="ns-mobile__signout" onClick={logout}>Sign out</button>}
          </div>
        </div>
      </div>

      {searchOpen && (
        <div className="ns-search" role="dialog" aria-modal="true" aria-label="Search products">
          <button className="ns-search__scrim" type="button" onClick={() => setSearchOpen(false)} aria-label="Close search" />
          <div className="ns-search__panel">
            <div className="ns-search__head">
              <p>Product search</p>
              <button className="ns-search__close" type="button" onClick={() => setSearchOpen(false)} aria-label="Close search">
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={submit} className="ns-search__form">
              <SearchIcon />
              <label htmlFor="ns-global-search" className="sr-only">Search products</label>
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
    </header>
  );
}
