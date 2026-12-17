import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/auth.js";
import { useCart } from "@/hooks/cart.js";
import { api } from "@/utils/api.js";
import {
  ArrowRight,
  ArrowUpRight,
  BoxesIcon,
  CartIcon,
  CheckIcon,
  CloseIcon,
  GoogleIcon,
  HeadsetIcon,
  ProfileIcon,
  QuoteIcon,
  ShieldCheck,
  TagIcon,
  UserIcon,
} from "./Icons.js";

const initialsFor = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "HI";

export function AccountMenu({ onOpen }: { onOpen?: () => void }) {
  const { user, refresh, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const [error, setError] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const isAuthPage = location.pathname === "/login" || location.pathname === "/register";
  const nextParam = new URLSearchParams(location.search).get("next");
  const nextTarget = isAuthPage
    ? nextParam ?? ""
    : location.pathname === "/"
      ? ""
      : `${location.pathname}${location.search}`;
  const authQuery = nextTarget ? `?next=${encodeURIComponent(nextTarget)}` : "";
  const loginHref = `/login${authQuery}`;
  const registerHref = `/register${authQuery}`;

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    setError("");
    if (next) onOpen?.();
  };

  const close = () => setOpen(false);

  const handleGoogle = async () => {
    setGooglePending(true);
    setError("");
    try {
      const res = await api.post<{ status: string; redirect: string }>("/auth/google");
      await refresh();
      const dest = isAuthPage
        ? nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
          ? nextParam
          : res.redirect
        : `${location.pathname}${location.search}`;
      setOpen(false);
      navigate(dest);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Google sign-in is unavailable right now. Please try again.",
      );
    } finally {
      setGooglePending(false);
    }
  };

  const handleSignOut = async () => {
    setOpen(false);
    await logout();
    navigate("/");
  };

  const roleLabel =
    user?.role === "ADMIN" ? "Administrator" : user?.role === "SUPPLIER" ? "Supplier" : "Buyer";

  const accountLinks =
    user?.role === "ADMIN"
      ? [
          { to: "/admin", label: "Admin overview", icon: <ShieldCheck /> },
          { to: "/admin/reviews", label: "Review queue", icon: <TagIcon /> },
          { to: "/admin/products", label: "Manage products", icon: <BoxesIcon /> },
        ]
      : user?.role === "SUPPLIER"
        ? [
            { to: "/dashboard", label: "Dashboard", icon: <ShieldCheck /> },
            { to: "/dashboard/products", label: "My products", icon: <BoxesIcon /> },
            { to: "/dashboard/inquiries", label: "Inquiries", icon: <HeadsetIcon /> },
            { to: "/dashboard/profile", label: "Company profile", icon: <UserIcon /> },
          ]
        : [
            { to: "/account", label: "Account overview", icon: <UserIcon /> },
            { to: "/account/inquiries", label: "Quote requests", icon: <QuoteIcon /> },
          ];

  return (
    <div className={`ns-account${open ? " is-open" : ""}`} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`ns-icon-btn ns-icon-btn--account${user ? " has-user" : ""}`}
        aria-label={
          user ? `Account menu for ${user.name}` : "Account — sign in or create an account"
        }
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="account-menu-panel"
        onClick={toggle}
      >
        {user ? (
          <>
            <span className="ns-account__avatar" aria-hidden="true">{initialsFor(user.name)}</span>
            <span className="ns-account__online" aria-hidden="true" />
          </>
        ) : (
          <ProfileIcon />
        )}
      </button>

      {open && (
        <div id="account-menu-panel" className="ns-account__panel" aria-label="Account menu">
          {user ? (
            <>
              <div className="ns-account__profile">
                <span className="ns-account__avatar ns-account__avatar--lg" aria-hidden="true">
                  {initialsFor(user.name)}
                </span>
                <div className="ns-account__identity">
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                  <span className="ns-account__role">{roleLabel}</span>
                </div>
                <button
                  type="button"
                  className="ns-account__close"
                  aria-label="Close account menu"
                  onClick={close}
                >
                  <CloseIcon />
                </button>
              </div>

              <div className="ns-account__links">
                {accountLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="ns-account__link"
                    onClick={close}
                  >
                    {link.icon}
                    <span>{link.label}</span>
                    <ArrowRight className="ns-account__link-arrow" />
                  </Link>
                ))}
              </div>

              <div className="ns-account__divider" />

              <div className="ns-account__links ns-account__links--quick">
                <Link to="/quote" className="ns-account__link" onClick={close}>
                  <ArrowUpRight />
                  <span>Request a quote</span>
                  <ArrowRight className="ns-account__link-arrow" />
                </Link>
                <Link to="/cart" className="ns-account__link" onClick={close}>
                  <CartIcon />
                  <span>Parts list</span>
                  <span className="ns-account__meta">
                    {count} item{count === 1 ? "" : "s"}
                  </span>
                </Link>
              </div>

              <button type="button" className="ns-account__signout" onClick={handleSignOut}>
                <CloseIcon /> Sign out
              </button>
            </>
          ) : (
            <>
              <div className="ns-account__welcome">
                <p className="ns-account__eyebrow">Your account</p>
                <h3>Welcome to <em>Hammer Industrial</em></h3>
                <p>
                  Sign in to track quotes, save parts lists and keep fitment details in one place.
                </p>
              </div>

              <div className="ns-account__auth-actions">
                <Link to={loginHref} className="ns-btn ns-btn--primary ns-account__btn" onClick={close}>
                  Sign in <ArrowRight />
                </Link>
                <Link to={registerHref} className="ns-btn ns-btn--ghost ns-account__btn" onClick={close}>
                  Create an account
                </Link>
              </div>

              <div className="ns-account__or"><span>or</span></div>

              <button
                type="button"
                className="ns-account__google"
                onClick={handleGoogle}
                disabled={googlePending}
                aria-busy={googlePending}
              >
                <GoogleIcon />
                {googlePending ? "Connecting to Google…" : "Continue with Google"}
              </button>

              {error && <p className="ns-account__error" role="alert">{error}</p>}

              <ul className="ns-account__perks">
                <li><CheckIcon /> Track quote requests and specialist replies</li>
                <li><CheckIcon /> Save parts lists and reorder faster</li>
                <li><CheckIcon /> Keep equipment and fitment notes on file</li>
              </ul>

              <div className="ns-account__foot">
                <Link to="/quote" onClick={close}>Request a quote</Link>
                <Link to="/contact" onClick={close}>Need help?</Link>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
