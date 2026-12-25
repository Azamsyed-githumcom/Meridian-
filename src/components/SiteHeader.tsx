import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/auth.js";
import { useCart } from "@/hooks/cart.js";
import { CatalogueSearch } from "@/components/CatalogueSearch.js";
import { api } from "@/utils/api.js";
import { companyInfo, siteNav } from "@/utils/siteData.js";
import { useCatalogueCategories } from "@/hooks/catalogueCategories.js";
import { BrandLogo } from "./BrandLogo.js";
import { AccountMenu } from "./AccountMenu.js";
import {
  ArrowRight,
  ArrowUpRight,
  CartIcon,
  ChevronDown,
  ClockIcon,
  CloseIcon,
  MailIcon,
  MenuIcon,
  PhoneIcon,
  SearchIcon,
} from "./Icons.js";

export function SiteHeader() {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { count } = useCart();
  const categories = useCatalogueCategories();
  const navItems = useMemo(() => siteNav.map((item) => item.label === "Products"
    ? {
        ...item,
        children: [
          ...categories.map((category) => ({
            label: category.name,
            to: `/products/category/${category.slug}`,
            description: category.tags.join(" · "),
          })),
          { label: "All products", to: "/products/all", description: "Search the full catalogue" },
        ],
      }
    : item), [categories]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchToggleRef = useRef<HTMLButtonElement>(null);

  const workspaceHref = user?.role === "ADMIN" ? "/admin" : user?.role === "SUPPLIER" ? "/dashboard" : "/account";

  useEffect(() => {
    setMenuOpen(false);
    setOpenGroup(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileSearchOpen) return;

    const desktopViewport = window.matchMedia("(min-width: 641px)");
    if (desktopViewport.matches) {
      setMobileSearchOpen(false);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusFrame = window.requestAnimationFrame(() => mobileSearchInputRef.current?.focus());
    const onDesktopViewport = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileSearchOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileSearchOpen(false);
        mobileSearchToggleRef.current?.focus();
      }
    };
    desktopViewport.addEventListener("change", onDesktopViewport);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      desktopViewport.removeEventListener("change", onDesktopViewport);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileSearchOpen]);

  const submitSearch = (value: string) => {
    setMenuOpen(false);
    setMobileSearchOpen(false);
    setQuery(value);
    navigate(`/products/all${value.trim() ? `?q=${encodeURIComponent(value.trim())}` : ""}`);
  };

  const closeMobileSearch = () => {
    setMobileSearchOpen(false);
    mobileSearchToggleRef.current?.focus();
  };

  const logout = async () => {
    await api.post("/auth/logout");
    await refresh();
    navigate("/");
  };

  return (
    <>
      <div className="ns-topbar">
        <div className="ns-topbar__inner">
          <div className="ns-topbar__side ns-topbar__side--start">
            <a className="ns-topbar__link" href={companyInfo.phoneHref}>
              <PhoneIcon />
              <span>{companyInfo.phone}</span>
            </a>
            <a className="ns-topbar__link ns-topbar__link--email" href={companyInfo.emailHref}>
              <MailIcon />
              <span>{companyInfo.email}</span>
            </a>
            <button
              ref={mobileSearchToggleRef}
              type="button"
              className="ns-topsearch-toggle"
              aria-label="Open product search"
              aria-expanded={mobileSearchOpen}
              aria-controls="mobile-product-search"
              onClick={() => setMobileSearchOpen(true)}
            >
              <SearchIcon />
            </button>
          </div>

          <CatalogueSearch
            value={query}
            onChange={setQuery}
            onSubmit={submitSearch}
            variant="header"
            className="ns-topsearch-wrap"
            formClassName="ns-topsearch"
            placeholder="Search part number, name or brand"
          />

          <div className="ns-topbar__side ns-topbar__side--end">
            <span className="ns-topbar__hours">
              <ClockIcon />
              <span>{companyInfo.hours}</span>
            </span>
            <span className="ns-topbar__note">
              <span className="ns-topbar__dot" aria-hidden="true" />
              <strong>Global parts network</strong>
            </span>
          </div>
        </div>
        {mobileSearchOpen && (
          <div
            className="ns-mobile-search-overlay"
            onClick={(event) => {
              if (event.target === event.currentTarget) closeMobileSearch();
            }}
          >
            <CatalogueSearch
              value={query}
              onChange={setQuery}
              onSubmit={submitSearch}
              variant="mobile"
              formClassName="ns-mobile-search"
              formId="mobile-product-search"
              inputRef={mobileSearchInputRef}
              onClose={closeMobileSearch}
              placeholder="Search part number, name or brand"
            />
          </div>
        )}
      </div>

      <header className={`ns-header${scrolled ? " ns-header--scrolled" : ""}`}>
        <div className="ns-header__inner">
          <Link to="/" className="ns-brand" aria-label="Hammer Industrial — home">
            <BrandLogo className="ns-brand__logo" />
          </Link>

          <span className="ns-header__sep" aria-hidden="true" />

          <nav className="ns-nav" aria-label="Primary navigation">
            {navItems.map((item) => (
              <div className={`ns-navitem${item.label === "Products" ? " ns-navitem--wide" : ""}`} key={item.label}>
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
                      <Link
                        key={child.to}
                        to={child.to}
                        className={`ns-dropdown__item${child.to === "/products/all" ? " ns-dropdown__item--all" : ""}`}
                      >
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
            <AccountMenu onOpen={() => setMenuOpen(false)} />

            <Link
              to="/cart"
              className="ns-icon-btn ns-icon-btn--cart"
              aria-label={count > 0 ? `Cart, ${count} item${count === 1 ? "" : "s"}` : "Cart"}
            >
              <CartIcon />
              {count > 0 && <b className="ns-cart-badge">{count}</b>}
            </Link>

            <Link to="/quote" className="ns-header-cta">
              <span className="ns-header-cta__icon"><ArrowUpRight /></span>
              <span>Request a quote</span>
            </Link>

            <button
              type="button"
              className="ns-menu-toggle"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        <div className={`ns-mobile ${menuOpen ? "is-open" : ""}`} aria-hidden={!menuOpen}>
          <div className="ns-mobile__inner">
            {navItems.map((item) => (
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
              <Link to="/cart" onClick={() => setMenuOpen(false)}>Cart ({count})</Link>
              <a href="tel:18005550148">1 800 555 0148</a>
              {user && <button type="button" className="ns-mobile__signout" onClick={logout}>Sign out</button>}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
