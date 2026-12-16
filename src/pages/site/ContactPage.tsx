import { useState } from "react";
import { Link } from "react-router-dom";
import { SiteHero, CtaBand } from "@/components/site/PageKit.js";
import { api, ApiError } from "@/utils/api.js";
import { ArrowRight, MailIcon, MapPinIcon, PhoneIcon } from "@/components/Icons.js";
import { Reveal } from "@/components/Reveal.js";
import { companyInfo } from "@/utils/siteData.js";

export function ContactPage() {
  const [state, setState] = useState<{ status: "idle" | "success" | "error"; message?: string }>({ status: "idle" });
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setState({ status: "idle" });
    const data = new FormData(form);
    data.set("productId", "general-contact");
    try {
      await api.postForm("/inquiries", data);
      setState({ status: "success", message: "Thanks — your message has been received. A specialist will get back to you shortly." });
      form.reset();
    } catch (err) {
      setState({ status: "error", message: err instanceof ApiError ? err.message : "Something went wrong. Please try again or call our team." });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="pg-page pg-page--contact">
      <SiteHero
        eyebrow="Contact Hammer Industrial"
        title={<>Let&apos;s start a <em>conversation.</em></>}
        intro="Ask about a part, a supply program or a project. Send a message and a parts specialist will respond with a practical answer — usually the same business day."
        image="/images/hydraulics.webp"
        imageAlt="Hydraulic pumps and replacement components ready for support"
        badge={{
          kicker: "Direct support",
          title: "Same-day response",
          text: "Fitment help, availability and quotes",
        }}
        crumbs={[{ label: "Contact" }]}
      >
        <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
        <a href={companyInfo.phoneHref} className="ns-btn ns-btn--outline-light ns-btn--lg">Call {companyInfo.phone}</a>
      </SiteHero>

      <section className="pg-section pg-section--tint pg-contact-section">
        <div className="ns-container">
          <div className="pg-contact-grid">
            <Reveal variant="up" className="pg-contact-primary">
              <p className="ns-eyebrow"><span />Send a message</p>
              <h2 className="ns-h2 pg-contact-form-title">How can we <em>help?</em></h2>
              <form className="pg-form" onSubmit={submit}>
                {state.message && (
                  <div className={`pg-form__${state.status === "success" ? "success" : "error"}`} role="status">{state.message}</div>
                )}
                <div className="pg-row">
                  <label className="pg-field"><span>Name</span><input name="name" autoComplete="name" required /></label>
                  <label className="pg-field"><span>Email</span><input name="email" type="email" autoComplete="email" required /></label>
                </div>
                <div className="pg-row">
                  <label className="pg-field"><span>Phone</span><input name="phone" type="tel" autoComplete="tel" /></label>
                  <label className="pg-field"><span>Company</span><input name="company" autoComplete="organization" /></label>
                </div>
                <label className="pg-field"><span>Subject</span><input name="partNumber" placeholder="Part enquiry, supply program, general question…" /></label>
                <label className="pg-field"><span>Message</span><textarea name="message" rows={5} required placeholder="Tell us what you need and the best way to reach you." /></label>
                <button type="submit" className="pg-form__submit" disabled={pending} aria-busy={pending}>
                  {pending ? "Sending…" : "Send message"} <ArrowRight className="icon-16" />
                </button>
                <p className="pg-form__note">For a part-specific request with photos and quantities, use the <Link to="/quote">quote form</Link>.</p>
              </form>
            </Reveal>

            <Reveal variant="right" delay={120} className="pg-contact-aside">
              <aside className="pg-contact-card">
                <p className="ns-eyebrow ns-eyebrow--light"><span />Direct support</p>
                <h2>Talk to a specialist</h2>
                <p className="pg-contact-card__intro">Parts, fitment and availability support for crews across Canada.</p>
                <div className="pg-contact-response">
                  <span className="pg-contact-response__dot" aria-hidden="true" />
                  <span><small>Typical response</small><strong>Usually the same business day</strong></span>
                </div>
                <a className="pg-contact-item" href={companyInfo.phoneHref}>
                  <PhoneIcon />
                  <span><strong>{companyInfo.phone}</strong><span>{companyInfo.hours}</span></span>
                </a>
                <a className="pg-contact-item" href={companyInfo.emailHref}>
                  <MailIcon />
                  <span><strong>{companyInfo.email}</strong><span>Quotes &amp; fitment help</span></span>
                </a>
                <div className="pg-contact-item">
                  <MapPinIcon />
                  <span><strong>{companyInfo.address}</strong><span>Canada-wide shipping</span></span>
                </div>
              </aside>
            </Reveal>
          </div>
        </div>
      </section>

      <CtaBand
        title={<>Need a part <em>quoted today?</em></>}
        intro="Send your part number, machine model or a photo and we will confirm fitment and availability."
        primary={{ to: "/quote", label: "Request a quote" }}
        secondary={{ to: "/products/all", label: "Search products" }}
      />
    </div>
  );
}
