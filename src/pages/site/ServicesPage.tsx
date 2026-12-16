import { Link } from "react-router-dom";
import { CtaBand, SectionHead, SiteHero } from "@/components/site/PageKit.js";
import { ArrowRight, ArrowUpRight } from "@/components/Icons.js";
import { services } from "@/utils/siteData.js";

export function ServicesPage() {
  return (
    <div className="pg-page">
      <SiteHero
        eyebrow="Services"
        title={<>Support beyond <em>the part.</em></>}
        intro="From urgent breakdown sourcing to planned maintenance support, our services are built around your equipment uptime. Whether you need one replacement or a managed program, we build the solution around your schedule."
        image="/images/service-tools.webp"
        imageAlt="Replacement bucket, teeth and wear parts laid out in a workshop"
        badge={{
          kicker: "End-to-end support",
          title: "Sourcing to field repair",
          text: "Fitment-checked, planned and delivered",
        }}
        crumbs={[{ label: "Company", to: "/about" }, { label: "Services" }]}
      >
        <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
        <Link to="/contact" className="ns-btn ns-btn--outline-light ns-btn--lg">Talk to a specialist</Link>
      </SiteHero>

      <section className="pg-section">
        <div className="ns-container">
          <SectionHead
            eyebrow="How we help"
            title={<>From one part <em>to full programs.</em></>}
            intro="A practical set of services covering sourcing, supply, custom work and field support for heavy equipment owners and distributors."
          />

          <div className="pg-service-list">
            {services.map((service, index) => (
              <article className="pg-service" key={service.slug}>
                <span className="pg-service__num">0{index + 1}</span>
                <div className="pg-service__body">
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <ul className="pg-service__points">
                    {service.points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                </div>
                <span className="pg-service__icon"><service.icon /></span>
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
                src="/images/hydraulics.webp"
                alt="Hydraulic pumps and components on a workshop bench"
                loading="lazy"
              />
            </div>
            <div>
              <p className="ns-eyebrow"><span />How it works</p>
              <h2 className="ns-h2">Four steps to <em>the right part.</em></h2>
              <ul className="pg-check-list">
                <li><ArrowRight /> Share the part number, machine model or a photo</li>
                <li><ArrowRight /> We identify fitment and compare options</li>
                <li><ArrowRight /> You receive availability, pricing and lead time</li>
                <li><ArrowRight /> We dispatch and follow up after delivery</li>
              </ul>
              <div className="pg-hero__actions">
                <Link to="/quote" className="ns-btn ns-btn--dark">Start a request <ArrowRight /></Link>
                <Link to="/products" className="ns-btn ns-btn--ghost">Browse products</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        title={<>Build a supply plan <em>around your fleet.</em></>}
        intro="Volume programs, kits and planned replenishment keep critical parts on the shelf before you need them."
        primary={{ to: "/quote", label: "Request a quote" }}
        secondary={{ to: "/contact", label: "Contact us" }}
      />
    </div>
  );
}
