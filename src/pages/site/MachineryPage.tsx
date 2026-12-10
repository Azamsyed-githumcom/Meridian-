import { Link } from "react-router-dom";
import { CtaBand, PageHero, SectionHead } from "@/components/site/PageKit.js";
import { ArrowRight, ArrowUpRight } from "@/components/Icons.js";
import { machinery } from "@/utils/siteData.js";

export function MachineryPage() {
  return (
    <div className="pg-page">
      <PageHero
        eyebrow="Machinery"
        title={<>Parts support by <em>machine type.</em></>}
        intro="Tell us what you run and we will help you specify the right replacement components. Our team supports excavators, dozers, loaders, haul trucks, graders and more."
        crumbs={[{ label: "Machinery" }]}
      >
        <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
        <Link to="/products" className="ns-btn ns-btn--ghost ns-btn--lg">Browse products</Link>
      </PageHero>

      <section className="pg-section">
        <div className="ns-container">
          <SectionHead
            eyebrow="Equipment we support"
            title={<>Keep the <em>equipment moving.</em></>}
            intro="Explore parts support by machine type, then send your model and serial number for a tailored parts recommendation."
          />

          <div className="pg-grid pg-grid--4">
            {machinery.map((machine) => (
              <article className="pg-card" key={machine.slug}>
                <div className="pg-card__body">
                  <span className="pg-card__icon"><machine.icon /></span>
                  <h3 className="pg-card__title">{machine.name}</h3>
                  <p className="pg-card__text">{machine.description}</p>
                  <div className="pg-card__tags">
                    {machine.parts.map((part) => <span key={part}>{part}</span>)}
                  </div>
                  <Link to={`/quote?machine=${encodeURIComponent(machine.name)}`} className="pg-card__link">
                    Request parts <ArrowUpRight />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pg-section pg-section--tint">
        <div className="ns-container">
          <div className="pg-split">
            <div className="pg-split__media">
              <img
                src="https://images.pexels.com/photos/34100276/pexels-photo-34100276.jpeg?auto=compress&cs=tinysrgb&w=1200"
                alt="Heavy equipment on site"
                loading="lazy"
              />
            </div>
            <div>
              <p className="ns-eyebrow"><span />Mixed fleets welcome</p>
              <h2 className="ns-h2">One partner for <em>every machine.</em></h2>
              <p className="pg-body-copy">
                Running several brands and machine types should not mean juggling suppliers. We consolidate sourcing,
                fitment checks and delivery so your maintenance team deals with one point of contact.
              </p>
              <ul className="pg-check-list">
                <li><ArrowRight /> Parts identification from serial plates and photos</li>
                <li><ArrowRight /> OEM, aftermarket and rebuilt options compared</li>
                <li><ArrowRight /> Planned replenishment for critical part numbers</li>
              </ul>
              <div className="pg-hero__actions">
                <Link to="/quote" className="ns-btn ns-btn--dark">Talk to a specialist <ArrowRight /></Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        title={<>Tell us what you run. <em>We&apos;ll find the parts.</em></>}
        intro="Send your machine model, serial number and the components you need. Our specialists will confirm fitment and availability."
        primary={{ to: "/quote", label: "Request a quote" }}
        secondary={{ to: "/contact", label: "Contact us" }}
      />
    </div>
  );
}
