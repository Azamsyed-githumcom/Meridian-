import { Link } from "react-router-dom";
import { CtaBand, PageHero, SectionHead } from "@/components/site/PageKit.js";
import { ArrowRight } from "@/components/Icons.js";
import { industries } from "@/utils/siteData.js";

export function IndustriesPage() {
  return (
    <div className="pg-page">
      <PageHero
        eyebrow="Industries"
        title={<>Proven where <em>the work is hardest.</em></>}
        intro="From pit floor to field, our parts support the machines that keep critical industries moving. We understand severe-duty cycles and abrasive conditions."
        crumbs={[{ label: "Industries" }]}
      >
        <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
        <Link to="/machinery" className="ns-btn ns-btn--ghost ns-btn--lg">Explore machinery</Link>
      </PageHero>

      <section className="pg-section">
        <div className="ns-container">
          <SectionHead
            eyebrow="Industries we serve"
            title={<>Built for <em>severe duty.</em></>}
            intro="Each industry brings its own duty cycle, ground conditions and uptime priorities. Our sourcing and fitment support is built around them."
          />

          <div className="pg-ind-grid">
            {industries.map((industry) => (
              <article className="pg-ind" key={industry.slug}>
                <img src={industry.image} alt={industry.name} loading="lazy" />
                <span className="pg-ind__icon"><industry.icon /></span>
                <h3 className="pg-ind__title">{industry.name}</h3>
                <p className="pg-ind__text">{industry.description}</p>
                <div className="pg-ind__tags">
                  {industry.highlights.map((highlight) => <span key={highlight}>{highlight}</span>)}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pg-section pg-section--tint">
        <div className="ns-container">
          <div className="pg-split">
            <div>
              <p className="ns-eyebrow"><span />Industry support</p>
              <h2 className="ns-h2">Reduce unplanned <em>downtime.</em></h2>
              <p className="pg-body-copy">
                Plan key component replacements and keep critical part numbers on file before failure occurs. Our
                specialists help you compare OEM, replacement and rebuilt options against your application and timeline.
              </p>
              <ul className="pg-check-list">
                <li><ArrowRight /> Critical spares planning for fleets and sites</li>
                <li><ArrowRight /> Wear-part programs for abrasive ground</li>
                <li><ArrowRight /> Application guidance from experienced specialists</li>
              </ul>
              <div className="pg-hero__actions">
                <Link to="/services" className="ns-btn ns-btn--dark">Explore services <ArrowRight /></Link>
              </div>
            </div>
            <div className="pg-split__media">
              <img
                src="https://images.pexels.com/photos/29300854/pexels-photo-29300854.jpeg?auto=compress&cs=tinysrgb&w=1200"
                alt="Ground engaging tools in the field"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        title={<>Parts that keep <em>production moving.</em></>}
        intro="Tell us your industry and application. We will recommend the right components and keep your critical part numbers on file."
        primary={{ to: "/quote", label: "Request a quote" }}
        secondary={{ to: "/contact", label: "Contact us" }}
      />
    </div>
  );
}
