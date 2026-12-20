import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/auth.js";
import { ProfileForm } from "@/components/forms/AccountForms.js";
import { BuyerPageHeader } from "@/components/buyer/BuyerUI.js";
import { CheckCircleIcon, ShieldCheck, UserIcon } from "@/components/Icons.js";
import { formatDate, initials } from "@/utils/utils.js";

const completionFor = (user: {
  name: string;
  email: string;
  company: string | null;
  country: string | null;
  city: string | null;
  phone: string | null;
  bio: string | null;
}) => {
  const fields = [user.name, user.email, user.company, user.country, user.city, user.phone, user.bio];
  return Math.round((fields.filter((value) => value && String(value).trim()).length / fields.length) * 100);
};

export function BuyerProfilePage() {
  const { user } = useAuth();
  if (!user) return null;
  const completion = completionFor(user);

  return (
    <div className="bd-page">
      <BuyerPageHeader
        eyebrow="Buyer workspace / Profile"
        title="The details"
        accent="suppliers see."
        intro="Keep your contact and company information current so suppliers can confirm fitment, freight and quotes without delays."
        meta={
          <div className="bd-head-stat">
            <span>Profile strength</span>
            <strong>{completion}% complete</strong>
          </div>
        }
      />

      <div className="bd-profile-layout">
        <section className="bd-card bd-form-card">
          <div className="bd-card__head">
            <div>
              <h2>Buyer profile</h2>
              <p>These details are shared with suppliers when you request a quote.</p>
            </div>
            <span className="bd-card__icon"><UserIcon /></span>
          </div>
          <ProfileForm
            values={{
              name: user.name,
              company: user.company ?? "",
              country: user.country ?? "",
              city: user.city ?? "",
              phone: user.phone ?? "",
              bio: user.bio ?? "",
            }}
          />
        </section>

        <aside className="bd-stack">
          <section className="bd-card bd-identity-card">
            <span className="bd-avatar bd-avatar--lg">{initials(user.name)}</span>
            <h2>{user.name}</h2>
            <p>{user.company ?? "Independent buyer"}</p>
            <div className="bd-identity-card__meta">
              <div><span>Email</span><strong>{user.email}</strong></div>
              <div><span>Member since</span><strong>{formatDate(user.createdAt)}</strong></div>
              <div><span>Account type</span><strong>Buyer</strong></div>
            </div>
          </section>

          <section className="bd-card bd-card--profile">
            <div className="bd-card__head">
              <div>
                <h2>Profile strength</h2>
                <p>A complete profile helps suppliers quote faster.</p>
              </div>
            </div>
            <div className="bd-progress">
              <div className="bd-progress__bar">
                <span style={{ width: `${completion}%` }} />
              </div>
              <span className="bd-progress__value">{completion}%</span>
            </div>
            <ul className="bd-checklist">
              <li className={user.company ? "is-done" : ""}>
                <CheckCircleIcon /> Company name
              </li>
              <li className={user.phone ? "is-done" : ""}>
                <CheckCircleIcon /> Phone number
              </li>
              <li className={user.city || user.country ? "is-done" : ""}>
                <CheckCircleIcon /> Delivery location
              </li>
              <li className={user.bio ? "is-done" : ""}>
                <CheckCircleIcon /> Sourcing notes
              </li>
            </ul>
          </section>

          <section className="bd-card bd-card--soft">
            <div className="bd-card__head">
              <div>
                <h2>Account security</h2>
                <p>Manage your sign-in password and session.</p>
              </div>
              <ShieldCheck className="bd-card__glyph" />
            </div>
            <Link to="/account/security" className="bd-link">
              Review security settings
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
