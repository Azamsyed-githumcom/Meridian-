import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/auth.js";
import { PasswordForm } from "@/components/forms/AccountForms.js";
import { BuyerPageHeader } from "@/components/buyer/BuyerUI.js";
import {
  ArrowUpRight,
  CheckCircleIcon,
  HeadsetIcon,
  ShieldCheck,
} from "@/components/Icons.js";
import { formatDate, initials } from "@/utils/utils.js";

export function BuyerSecurityPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="bd-page">
      <BuyerPageHeader
        eyebrow="Buyer workspace / Security"
        title="Keep your account"
        accent="locked down."
        intro="Update your password and review the details that protect your quote requests, orders and saved parts."
        meta={
          <div className="bd-head-stat">
            <span>Account status</span>
            <strong>Protected</strong>
          </div>
        }
      />

      <div className="bd-profile-layout">
        <section className="bd-card bd-form-card">
          <div className="bd-card__head">
            <div>
              <h2>Change password</h2>
              <p>Use at least 8 characters and avoid a password you use on other sites.</p>
            </div>
            <span className="bd-card__icon"><ShieldCheck /></span>
          </div>
          <PasswordForm />
        </section>

        <aside className="bd-stack">
          <section className="bd-card bd-identity-card">
            <span className="bd-avatar bd-avatar--lg">{initials(user.name)}</span>
            <h2>{user.name}</h2>
            <p>{user.email}</p>
            <div className="bd-identity-card__meta">
              <div><span>Account type</span><strong>Buyer</strong></div>
              <div><span>Member since</span><strong>{formatDate(user.createdAt)}</strong></div>
              <div><span>Sign-in protection</span><strong>Password enabled</strong></div>
            </div>
          </section>

          <section className="bd-card bd-card--soft">
            <div className="bd-card__head">
              <div>
                <h2>Security checklist</h2>
                <p>Simple habits that keep your sourcing data safe.</p>
              </div>
            </div>
            <ul className="bd-checklist">
              <li className="is-done"><CheckCircleIcon /> Password-protected account</li>
              <li className="is-done"><CheckCircleIcon /> Email on file for quote updates</li>
              <li className={user.phone ? "is-done" : ""}><CheckCircleIcon /> Phone number for delivery confirmations</li>
              <li className={user.company ? "is-done" : ""}><CheckCircleIcon /> Company details for supplier verification</li>
            </ul>
            <Link to="/account/profile" className="bd-link">
              Review profile details <ArrowUpRight className="icon-14" />
            </Link>
          </section>

          <section className="bd-card bd-card--accent">
            <div className="bd-card__head">
              <div>
                <h2>Need a hand?</h2>
                <p>Our team can help with account access or quote questions.</p>
              </div>
              <HeadsetIcon className="bd-card__glyph" />
            </div>
            <Link to="/contact" className="bd-btn bd-btn--outline bd-btn--sm">
              Contact support <ArrowUpRight className="icon-14" />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
