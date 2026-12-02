import { FormEvent, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/auth.js";
import { BagIcon, CloseIcon, CommandSearchIcon, Mark, MenuIcon, ProfileIcon } from "./Icons.js";
import { api } from "@/utils/api.js";
import { useCart } from "@/hooks/cart.js";

const navItems = [
  { to: "/marketplace", label: "Catalogue" },
  { to: "/suppliers", label: "Suppliers" },
];

export function SiteHeader() {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const { items } = useCart();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const closeMenu = () => setMenuOpen(false);
  const openMobileSearch = () => {
    closeMenu();
    setSearchOpen(true);
  };

  const handleLogout = async () => {
    await api.post("/auth/logout");
    await refresh();
    closeMenu();
    navigate("/");
  };
  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = query.trim();
    setSearchOpen(false);
    navigate(value ? `/marketplace?q=${encodeURIComponent(value)}` : "/marketplace");
  };

  const workspaceHref = user?.role === "ADMIN" ? "/admin" : user?.role === "SUPPLIER" ? "/dashboard" : "/account";
  const workspaceLabel = user?.role === "ADMIN" ? "Review desk" : user?.role === "SUPPLIER" ? "Supplier studio" : "My account";

  return (
    <header className="site-header">
      <div className="nav-aurora" aria-hidden="true" />
      <div className="nav-shell">
        <Link to="/" className="brand" aria-label="Meridian home">
          <Mark className="brand-mark" />
          <span className="brand-word">MERIDIAN</span>
          <span className="brand-sub">trade index</span>
        </Link>

        <nav className="desktop-nav nav-links" aria-label="Primary navigation">
          {navItems.map((item) => <NavLink key={item.to} to={item.to} className={({ isActive }) => isActive ? "is-active" : undefined}>{item.label}</NavLink>)}
          <Link to="/#how-it-works">Method</Link>
          <Link to="/#journal">Journal</Link>
        </nav>

        <div className="header-actions nav-actions">
          <button className="header-icon nav-icon-button" type="button" aria-label="Search catalogue" aria-expanded={searchOpen} onClick={() => setSearchOpen(true)}><CommandSearchIcon /></button>
          <Link to={user ? workspaceHref : "/login"} className="header-icon nav-icon-button" aria-label={user ? workspaceLabel : "Sign in"}><ProfileIcon /></Link>
          <Link to="/cart" className="header-icon nav-icon-button nav-cart" aria-label={`Sourcing list, ${items.length} items`}><BagIcon />{items.length > 0 && <b>{items.length}</b>}</Link>
          <Link to="/register" className="nav-join">Join the index <span aria-hidden="true">↗</span></Link>
        </div>

        <button className="mobile-nav-toggle" type="button" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen}>
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      {menuOpen && <div className="mobile-nav-panel" role="dialog" aria-label="Navigation menu">
        <div className="mobile-nav-heading"><span>Navigate</span><small>Meridian / 2030</small></div>
        {navItems.map((item, index) => <NavLink key={item.to} to={item.to} onClick={closeMenu}><span>0{index + 1}</span>{item.label}<i>↗</i></NavLink>)}
        <Link to="/#how-it-works" onClick={closeMenu}><span>03</span>Method<i>↗</i></Link>
        <Link to="/#journal" onClick={closeMenu}><span>04</span>Journal<i>↗</i></Link>
        <div className="mobile-menu-tools" aria-label="Quick actions">
          <button type="button" onClick={openMobileSearch}><CommandSearchIcon /><span>Search</span></button>
          <Link to={user ? workspaceHref : "/login"} onClick={closeMenu}><ProfileIcon /><span>{user ? "Account" : "Sign in"}</span></Link>
          <Link to="/cart" onClick={closeMenu}><BagIcon /><span>List</span>{items.length > 0 && <b>{items.length}</b>}</Link>
        </div>
        <div className="mobile-nav-utility">
          <Link to={user ? workspaceHref : "/login"} onClick={closeMenu}>{user ? workspaceLabel : "Sign in"}</Link>
          {user ? <button type="button" onClick={handleLogout}>Sign out</button> : <Link to="/register" onClick={closeMenu}>Create account</Link>}
        </div>
      </div>}

      {searchOpen && <div className="search-panel" role="dialog" aria-modal="true" aria-label="Search the catalogue">
        <button className="search-scrim" type="button" aria-label="Close search" onClick={() => setSearchOpen(false)} />
        <form onSubmit={handleSearch} className="search-dialog">
          <div className="search-dialog-head"><span>Search the index</span><button className="search-close" type="button" onClick={() => setSearchOpen(false)}>Esc <CloseIcon /></button></div>
          <label htmlFor="site-search" className="sr-only">Search Meridian</label>
          <div className="search-input-wrap"><CommandSearchIcon /><input id="site-search" autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Products, materials, suppliers" /><button className="button-dark" type="submit">Search</button></div>
          <small>Search across approved product dossiers and supplier studios.</small>
        </form>
      </div>}
    </header>
  );
}
