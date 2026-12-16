import { Link } from "react-router-dom";
import { CtaBand, SectionHead, SiteHero } from "@/components/site/PageKit.js";
import { ArrowRight } from "@/components/Icons.js";
import { industries } from "@/utils/siteData.js";

export function IndustriesPage() {
  return (
    <div className="pg-page pg-page--industries">
      <SiteHero
        eyebrow="Industries served"
        title={<>One parts partner for <em>every tough environment.</em></>}
        intro="From mines and mills to fleets and treatment plants, we source fitment-checked components for the equipment your operation depends on."
        image="/images/industries/mining.webp"
        imageAlt="Excavators and haul trucks working in an open-pit mine"
        imageWidth={640}
        imageHeight={420}
        badge={{
          kicker: "Sector coverage",
          title: `${industries.length} industries served`,
          text: "Mining, construction, marine, power & more",
        }}
        crumbs={[{ label: "Industries" }]}
      >
        <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">Request a quote <ArrowRight /></Link>
        <Link to="/machinery" className="ns-btn ns-btn--outline-light ns-btn--lg">Explore machinery</Link>
      </SiteHero>

      <section className="pg-section pg-industry-library">
        <div className="ns-container">
          <SectionHead
            eyebrow="The environments we support"
            title={<>Coverage across <em>{industries.length} industries.</em></>}
            intro="Every operation has different duty cycles, materials, and uptime demands. Explore the sectors we help keep moving."
          />

          <div className="pg-industry-grid">
            {industries.map((industry, index) => {
              const IndustryIcon = industry.icon;

              return (
                <article className="pg-industry-card" key={industry.slug}>
                  <div className="pg-industry-card__image">
                    <img
                      src={industry.image}
                      alt={industry.imageAlt}
                      width="640"
                      height="420"
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="pg-industry-card__index">{String(index + 1).padStart(2, "0")}</span>
                    <span className="pg-industry-card__icon" aria-hidden="true"><IndustryIcon /></span>
                  </div>
                  <div className="pg-industry-card__body">
                    <h3>{industry.name}</h3>
                    <p>{industry.description}</p>
                    <div className="pg-industry-card__highlights" aria-label={`${industry.name} support areas`}>
                      {industry.highlights.map((highlight) => <span key={highlight}>{highlight}</span>)}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="pg-section pg-industry-support">
        <div className="ns-container pg-industry-support__inner">
          <div className="pg-industry-support__copy">
            <p className="ns-eyebrow"><span />Application-first sourcing</p>
            <h2 className="ns-h2">Parts matched to <em>your operation.</em></h2>
            <p className="pg-body-copy">
              Tell us what you run, where it works, and what needs replacing. Our team helps confirm fitment and compare practical supply options.
            </p>
            <Link to="/services" className="ns-btn ns-btn--primary">Explore services <ArrowRight /></Link>
          </div>
          <div className="pg-industry-support__points">
            <article>
              <span>01</span>
              <div>
                <h3>Fitment checked</h3>
                <p>Application guidance before parts are dispatched.</p>
              </div>
            </article>
            <article>
              <span>02</span>
              <div>
                <h3>Options compared</h3>
                <p>OEM, replacement, or rebuilt supply to suit the job.</p>
              </div>
            </article>
            <article>
              <span>03</span>
              <div>
                <h3>Built for uptime</h3>
                <p>Clear lead times and responsive sourcing support.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <CtaBand
        title={<>Keep your operation <em>moving.</em></>}
        intro="Share your machine details or part number. We'll help find a dependable option for your application."
        primary={{ to: "/quote", label: "Request a quote" }}
        secondary={{ to: "/contact", label: "Contact us" }}
      />
    </div>
  );
}
