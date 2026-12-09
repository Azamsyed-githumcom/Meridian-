import { Link, useSearchParams } from "react-router-dom";
import { CtaBand, PageHero } from "@/components/site/PageKit.js";
import { QuoteRequestForm } from "@/components/site/QuoteRequestForm.js";
import { CheckIcon, PhoneIcon, MailIcon, MapPinIcon, ClockIcon, ArrowRight } from "@/components/Icons.js";
import { companyInfo } from "@/utils/siteData.js";

const steps = [
  "Send your part number, machine model or a photo.",
  "A specialist confirms fitment and compares options.",
  "You receive availability, pricing and lead time.",
  "We dispatch and follow up after delivery.",
];

export function QuotePage() {
  const [params] = useSearchParams();
  const part = params.get("part") ?? params.get("partNumber") ?? "";
  const machine = params.get("machine") ?? "";
  const productId = params.get("product") ?? "general-quote";

  return (
    <div className="pg-page">
      <PageHero
        eyebrow="Request a quote"
        title={<>Get the right part <em>at the right price.</em></>}
        intro="Send a part number, equipment model, serial number or photos. A parts specialist will respond with availability, fitment notes and options — usually the same business day."
        crumbs={[{ label: "Request a quote" }]}
      >
        <a href={companyInfo.phoneHref} className="ns-btn ns-btn--primary ns-btn--lg">
          Call {companyInfo.phone}
        </a>
        <Link to="/products/all" className="ns-btn ns-btn--ghost ns-btn--lg">Search products</Link>
      </PageHero>

      <section className="pg-section">
        <div className="ns-container">
          <div className="pg-contact-grid">
            <div>
              <p className="ns-eyebrow"><span />Quote request</p>
              <h2 className="ns-h2" style={{ marginBottom: 22 }}>Tell us what <em>you need.</em></h2>
              {(part || machine) && (
                <div className="pg-form__success" style={{ marginBottom: 20 }}>
                  {part && <>Part: <strong>{part}</strong>. </>}
                  {machine && <>Machine: <strong>{machine}</strong>. </>}
                  Add the details below so we can confirm fitment.
                </div>
              )}
              <QuoteRequestForm
                productId={productId}
                partNumber={part || undefined}
                machine={machine || undefined}
                submitLabel="Send quote request"
              />
            </div>

            <aside className="pg-contact-card">
              <h2>What happens next</h2>
              <p>A real person reviews every request. No automated pricing — just a confirmed, practical answer.</p>
              <ul className="pg-check-list" style={{ marginTop: 4 }}>
                {steps.map((step) => <li key={step}><CheckIcon /> {step}</li>)}
              </ul>
              <div style={{ marginTop: 24 }}>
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
                <div className="pg-contact-item">
                  <ClockIcon />
                  <span><strong>Same-day quotes</strong><span>Request a callback</span></span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <CtaBand
        title={<>Prefer to browse first? <em>Start with parts.</em></>}
        intro="Explore categories and product details, then add a part or two to your quote request when you're ready."
        primary={{ to: "/products", label: "Browse products", }}
        secondary={{ to: "/contact", label: "Contact us" }}
      />
    </div>
  );
}
