import { Link } from "react-router-dom";
import { CtaBand, SectionHead, SiteHero } from "@/components/site/PageKit.js";
import { CheckIcon, CompassIcon, HeadsetIcon, ShieldCheck, TagIcon, ArrowRight } from "@/components/Icons.js";
import { companyStats } from "@/utils/siteData.js";

const values = [
  { title: "Application-first support", text: "We work from part numbers, models and serial numbers to confirm the right fit before anything ships.", Icon: CompassIcon },
  { title: "Quality assurance", text: "Every part is checked against OEM fitment and durability standards by people who know the equipment.", Icon: ShieldCheck },
  { title: "A dependable network", text: "Our manufacturer and rebuilder relationships give fleets options when OEM lead times are not practical.", Icon: TagIcon },
  { title: "Real people, fast answers", text: "Dedicated specialists follow through on every quote, order and fitment question.", Icon: HeadsetIcon },
];

export function AboutPage() {
  return (
    <div className="pg-page">
      <SiteHero
        eyebrow="About Hammer Industrial"
        title={<>A parts partner, <em>not just a supplier.</em></>}
        intro="Hammer Industrial helps construction, mining, forestry and industrial crews reduce downtime with dependable replacement parts and practical technical support."
        image="/images/ground-engaging.webp"
        imageAlt="Excavator digging on a heavy equipment worksite"
        badge={{
          kicker: "Edmonton, Alberta",
          title: "Shipping Canada-wide",
          text: "Export support across 50+ global markets",
        }}
        crumbs={[{ label: "Company", to: "/about" }, { label: "About us" }]}
      >
        <Link to="/services" className="ns-btn ns-btn--primary ns-btn--lg">Explore services <ArrowRight /></Link>
        <Link to="/contact" className="ns-btn ns-btn--outline-light ns-btn--lg">Talk to us</Link>
      </SiteHero>

      <section className="pg-section">
        <div className="ns-container">
          <div className="pg-split">
            <div>
              <p className="ns-eyebrow"><span />Our story</p>
              <h2 className="ns-h2">Deep catalogue. <em>Real-world knowledge.</em></h2>
              <p className="pg-body-copy">
                We combine a deep catalogue with application knowledge gained in the field. Whether it is a single wear
                part or a planned overhaul, our team helps you specify the right component, confirm fitment and get it
                moving.
              </p>
              <p className="pg-body-copy">
                Based in Edmonton, Alberta, we ship Canada-wide and support export projects across key markets. Our goal
                is simple: be the parts partner that crews call first when uptime is on the line.
              </p>
              <ul className="pg-check-list">
                <li><CheckIcon /> OEM and aftermarket options</li>
                <li><CheckIcon /> Canada-wide shipping and export support</li>
                <li><CheckIcon /> Application guidance from specialists</li>
              </ul>
            </div>
            <div className="pg-split__media">
              <img
                src="/images/hydraulics.webp"
                alt="Hydraulic components in a workshop"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="pg-section pg-section--tint">
        <div className="ns-container">
          <div className="pg-stats">
            {companyStats.map((stat) => (
              <div className="pg-stat" key={stat.label}>
                <strong>{stat.value}{stat.suffix}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pg-section">
        <div className="ns-container">
          <SectionHead
            eyebrow="What we stand for"
            title={<>The difference is <em>in the details.</em></>}
            intro="More than a parts catalogue — a team built around uptime, fitment and long-term fleet support."
          />
          <div className="pg-grid pg-grid--4">
            {values.map((value) => (
              <article className="pg-card" key={value.title}>
                <div className="pg-card__body">
                  <span className="pg-card__icon"><value.Icon /></span>
                  <h3 className="pg-card__title">{value.title}</h3>
                  <p className="pg-card__text">{value.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title={<>Let&apos;s get your fleet <em>back to work.</em></>}
        intro="Talk to a specialist about a single part, a planned overhaul or a managed supply program."
        primary={{ to: "/contact", label: "Contact us" }}
        secondary={{ to: "/quote", label: "Request a quote" }}
      />
    </div>
  );
}
