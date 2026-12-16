import { useState } from "react";
import { Link } from "react-router-dom";
import { CtaBand, SectionHead, SiteHero } from "@/components/site/PageKit.js";
import { api, ApiError } from "@/utils/api.js";
import { ArrowRight, ArrowUpRight, MailIcon, PhoneIcon, WrenchIcon } from "@/components/Icons.js";
import { companyInfo } from "@/utils/siteData.js";

const roles = [
  {
    title: "Parts Specialist",
    location: "Edmonton, AB",
    type: "Full-time",
    summary: "Identify, specify and quote replacement components for heavy equipment customers across Canada.",
  },
  {
    title: "Sourcing Coordinator",
    location: "Edmonton, AB",
    type: "Full-time",
    summary: "Track down hard-to-find parts through our manufacturer and rebuilder network, and keep lead times moving.",
  },
  {
    title: "Warehouse & Logistics Associate",
    location: "Edmonton, AB",
    type: "Full-time",
    summary: "Receive, verify and dispatch parts accurately so the right component reaches the right crew on time.",
  },
];

const benefits = [
  { title: "Work with real machines", text: "Solve practical problems for crews who depend on uptime every shift." },
  { title: "Learn from specialists", text: "Grow your parts, fitment and application knowledge alongside experienced people." },
  { title: "Canada-wide impact", text: "Support customers from coast to coast and export projects across key markets." },
  { title: "Room to grow", text: "We invest in people who take ownership and want to build a career in the industry." },
];

export function CareersPage() {
  const [state, setState] = useState<{ status: "idle" | "success" | "error"; message?: string }>({ status: "idle" });
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setState({ status: "idle" });
    const data = new FormData(form);
    data.set("productId", "careers");
    try {
      await api.postForm("/inquiries", data);
      setState({ status: "success", message: "Thanks — your application has been received. Our team will be in touch." });
      form.reset();
    } catch (err) {
      setState({ status: "error", message: err instanceof ApiError ? err.message : "Something went wrong. Please try again." });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="pg-page">
      <SiteHero
        eyebrow="Careers"
        title={<>Build your career <em>with us.</em></>}
        intro="We are always looking for people who understand heavy equipment, care about customers and want to solve real problems. Join a team built around uptime and practical expertise."
        image="/images/industries/mobile-equipment.webp"
        imageAlt="Operator working in a heavy equipment loader on site"
        badge={{
          kicker: "Now hiring",
          title: `${roles.length} open roles in Edmonton`,
          text: "Plus general applications year-round",
        }}
        crumbs={[{ label: "Company", to: "/about" }, { label: "Careers" }]}
      >
        <a href="#openings" className="ns-btn ns-btn--primary ns-btn--lg">View openings <ArrowRight /></a>
        <a href={companyInfo.emailHref} className="ns-btn ns-btn--outline-light ns-btn--lg">Introduce yourself</a>
      </SiteHero>

      <section className="pg-section">
        <div className="ns-container">
          <SectionHead
            eyebrow="Why Hammer Industrial"
            title={<>Do work that <em>keeps industry moving.</em></>}
            intro="Our team combines sourcing, technical knowledge and customer care. If that sounds like you, we would like to hear from you."
          />
          <div className="pg-grid pg-grid--4">
            {benefits.map((benefit) => (
              <article className="pg-card" key={benefit.title}>
                <div className="pg-card__body">
                  <span className="pg-card__icon"><WrenchIcon /></span>
                  <h3 className="pg-card__title">{benefit.title}</h3>
                  <p className="pg-card__text">{benefit.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pg-section pg-section--tint" id="openings">
        <div className="ns-container">
          <SectionHead
            eyebrow="Current openings"
            title={<>Open <em>roles.</em></>}
            intro="Don't see the right fit? Send a general application below and tell us how you can help."
          />
          <div className="pg-service-list">
            {roles.map((role, index) => (
              <article className="pg-service" key={role.title}>
                <span className="pg-service__num">0{index + 1}</span>
                <div className="pg-service__body">
                  <h3>{role.title}</h3>
                  <p>{role.summary}</p>
                  <ul className="pg-service__points">
                    <li>{role.location}</li>
                    <li>{role.type}</li>
                  </ul>
                </div>
                <a href={`mailto:careers@hammerindustrial.com?subject=${encodeURIComponent(`Application — ${role.title}`)}`} className="pg-card__link">
                  Apply <ArrowUpRight />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pg-section" id="apply">
        <div className="ns-container">
          <div className="pg-contact-grid">
            <div>
              <p className="ns-eyebrow"><span />General application</p>
              <h2 className="ns-h2" style={{ marginBottom: 22 }}>Tell us about <em>yourself.</em></h2>
              <form className="pg-form" onSubmit={submit}>
                {state.message && (
                  <div className={`pg-form__${state.status === "success" ? "success" : "error"}`} role="status">{state.message}</div>
                )}
                <div className="pg-row">
                  <label className="pg-field"><span>Name</span><input name="name" required /></label>
                  <label className="pg-field"><span>Email</span><input name="email" type="email" required /></label>
                </div>
                <label className="pg-field"><span>Role of interest</span><input name="partNumber" placeholder="e.g. Parts Specialist" /></label>
                <label className="pg-field"><span>Message</span><textarea name="message" rows={5} required placeholder="Tell us about your experience and why you'd like to join." /></label>
                <label className="pg-field"><span>Attach résumé (optional)</span><input name="attachment" type="file" accept=".pdf,.doc,.docx" /></label>
                <button type="submit" className="pg-form__submit" disabled={pending} aria-busy={pending}>
                  {pending ? "Sending…" : "Send application"} <ArrowRight className="icon-16" />
                </button>
              </form>
            </div>
            <aside className="pg-contact-card">
              <h2>Questions?</h2>
              <p>Our team is happy to talk about current and future opportunities.</p>
              <a className="pg-contact-item" href={companyInfo.emailHref}>
                <MailIcon />
                <span><strong>{companyInfo.email}</strong><span>Careers &amp; applications</span></span>
              </a>
              <a className="pg-contact-item" href={companyInfo.phoneHref}>
                <PhoneIcon />
                <span><strong>{companyInfo.phone}</strong><span>{companyInfo.hours}</span></span>
              </a>
              <p className="pg-form__note">{companyInfo.address}</p>
            </aside>
          </div>
        </div>
      </section>

      <CtaBand
        title={<>Not the right role <em>today?</em></>}
        intro="We keep applications on file. Introduce yourself and we will reach out when a fit opens up."
        primary={{ to: "/contact", label: "Contact us" }}
        secondary={{ to: "/about", label: "About Hammer Industrial" }}
      />
    </div>
  );
}
