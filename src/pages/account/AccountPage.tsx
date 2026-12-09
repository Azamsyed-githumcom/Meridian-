import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { ProfileForm, PasswordForm } from "../../components/forms/AccountForms.js";
import { ArrowRight, ArrowUpRight } from "../../components/Icons.js";
import { formatDate, initials, inquiryStatusLabel } from "@/utils/utils.js";
import type { Inquiry } from "@/utils/types.js";

export function AccountPage() {
  const { user } = useAuth();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);

  useEffect(() => {
    api.get<{ inquiries: Inquiry[] }>("/inquiries/buyer")
      .then((d) => setInquiries(d.inquiries.slice(0, 3)))
      .catch(console.error);
  }, []);

  if (!user) return null;

  return (
    <div className="account-page">
      <header className="account-header">
        <div>
          <span className="section-number">Buyer account / Profile</span>
          <h1>Good to see you,<br /><em>{user.name.split(" ")[0]}.</em></h1>
        </div>
        <div className="account-id">
          <span className="avatar-large">{initials(user.name)}</span>
          <div><small>Member since</small><strong>{formatDate(user.createdAt)}</strong></div>
        </div>
      </header>

      <div className="account-layout">
        <section className="account-main">
          <div className="workspace-block">
            <div className="block-heading">
              <span>01 / Profile</span>
              <h2>The details suppliers see.</h2>
            </div>
            <ProfileForm values={{
              name: user.name,
              company: user.company ?? "",
              country: user.country ?? "",
              city: user.city ?? "",
              phone: user.phone ?? "",
              bio: user.bio ?? "",
            }} />
          </div>
          <div className="workspace-block">
            <div className="block-heading">
              <span>02 / Security</span>
              <h2>Keep the account yours.</h2>
            </div>
            <PasswordForm />
          </div>
        </section>

        <aside className="account-side">
          <div className="side-card">
            <span className="section-number">Recent inquiries</span>
            {inquiries.length ? (
              <ul className="mini-list">
                {inquiries.map((inq) => (
                  <li key={inq.id}>
                    <Link to={`/products/${inq.product?.slug}`}>{inq.product?.name}</Link>
                    <span>{inquiryStatusLabel[inq.status] ?? inq.status} · {formatDate(inq.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : <p>You have not sent any inquiries yet.</p>}
            <Link to="/account/inquiries" className="text-link">All inquiries <ArrowRight className="icon-16" /></Link>
          </div>
          <div className="side-card side-card-dark">
            <span className="section-number">Next step</span>
            <h3>Find something worth sourcing.</h3>
            <p>Browse the approved catalogue and contact suppliers directly.</p>
            <Link to="/products/all" className="button-light">Open catalogue <ArrowUpRight className="icon-16" /></Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
