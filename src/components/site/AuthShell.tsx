import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo.js";
import {
  CheckIcon,
  ClockIcon,
  PhoneIcon,
  ShieldCheck,
} from "@/components/Icons.js";
import { companyInfo } from "@/utils/siteData.js";

const loginPerks = [
  "Track every quote request from one dashboard",
  "Save parts lists and reorder faster",
  "Keep equipment and fitment notes on file",
  "Same-day support from parts specialists",
];

const registerPerks = [
  "Buyers: source parts and track quotes",
  "Suppliers: list products and manage inquiries",
  "Verified supplier network across Canada",
  "One workspace for every part request",
];

export function AuthShell({
  mode,
  eyebrow,
  title,
  intro,
  children,
}: {
  mode: "login" | "register";
  eyebrow: string;
  title: ReactNode;
  intro: string;
  children: ReactNode;
}) {
  const isLogin = mode === "login";
  const perks = isLogin ? loginPerks : registerPerks;

  return (
    <div className="auth-v2">
      <div className="ns-container">
        <div className="auth-v2__grid">
          <aside className="auth-v2__aside">
            <div className="auth-v2__aside-top">
              <Link to="/" className="auth-v2__brand" aria-label="Hammer Industrial home">
                <BrandLogo variant="light" className="auth-v2__logo" />
              </Link>
              <span className="auth-v2__badge">
                <ShieldCheck /> {isLogin ? "Secure sign in" : "Free account"}
              </span>
            </div>

            <p className="auth-v2__eyebrow">
              {isLogin ? "Trusted by fleets & workshops" : "Join the network"}
            </p>
            <h1>
              {isLogin ? (
                <>Your parts desk, <em>always open.</em></>
              ) : (
                <>Source smarter. <em>Move faster.</em></>
              )}
            </h1>
            <p className="auth-v2__intro">
              {isLogin
                ? "Request quotes, track specialist replies and keep every part number, machine model and fitment note in one secure place."
                : "Create a free account to request quotes from verified suppliers, compare options and manage your fleet's parts in one place."}
            </p>

            <ul className="auth-v2__perks">
              {perks.map((perk) => (
                <li key={perk}>
                  <CheckIcon /> <span>{perk}</span>
                </li>
              ))}
            </ul>

            <div className="auth-v2__stats">
              <div><strong>Same-day</strong><span>quote turnaround</span></div>
              <div><strong>1 day</strong><span>specialist reply</span></div>
              <div><strong>Canada</strong><span>wide shipping</span></div>
            </div>

            <div className="auth-v2__contact">
              <a href={companyInfo.phoneHref}>
                <PhoneIcon /> {companyInfo.phone}
              </a>
              <span>
                <ClockIcon /> {companyInfo.hours}
              </span>
            </div>
          </aside>

          <section className="auth-v2__panel">
            <div className="auth-v2__panel-head">
              <p className="ns-eyebrow"><span />{eyebrow}</p>
              <h2>{title}</h2>
              <p>{intro}</p>
            </div>
            {children}
          </section>
        </div>
      </div>
    </div>
  );
}
