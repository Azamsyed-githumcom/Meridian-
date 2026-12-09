import { Link } from "react-router-dom";
import { CtaBand, PageHero, SectionHead } from "@/components/site/PageKit.js";
import { ArrowRight } from "@/components/Icons.js";
import { brands } from "@/utils/siteData.js";

export function BrandsPage() {
  const equipmentBrands = brands.filter((brand) => brand.kind === "Equipment");
  const componentBrands = brands.filter((brand) => brand.kind === "Component");

  return (
    <div className="pg-page">
      <PageHero
        eyebrow="Brands"
        title={<>Parts for the names <em>you rely on.</em></>}
        intro="Search our inventory by equipment brand, then request a fitment review from a specialist. We also supply trusted component manufacturers and rebuilders."
        crumbs={[{ label: "Brands" }]}
      >
        <Link to="/products/all" className="ns-btn ns-btn--primary ns-btn--lg">Search by brand <ArrowRight /></Link>
        <Link to="/quote" className="ns-btn ns-btn--ghost ns-btn--lg">Request a quote</Link>
      </PageHero>

      <section className="pg-section">
        <div className="ns-container">
          <SectionHead
            eyebrow="Equipment brands"
            title={<>Compatibility you can <em>count on.</em></>}
            intro="Replacement parts supplied for the equipment brands that crews depend on in construction, mining and forestry."
          />
          <div className="pg-brand-grid">
            {equipmentBrands.map((brand) => (
              <div className="pg-brand" key={brand.name}>
                <strong>{brand.name}</strong>
                <span>Equipment</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pg-section pg-section--tint">
        <div className="ns-container">
          <SectionHead
            eyebrow="Component manufacturers"
            title={<>Trusted <em>replacement names.</em></>}
            intro="Hydraulic, undercarriage, engine and sealing components from established manufacturers and rebuilders."
          />
          <div className="pg-brand-grid">
            {componentBrands.map((brand) => (
              <div className="pg-brand" key={brand.name}>
                <strong>{brand.name}</strong>
                <span>Component</span>
              </div>
            ))}
          </div>
          <p className="pg-form__note" style={{ marginTop: 22 }}>
            Brand names are shown for identification only. Their use does not imply affiliation, partnership or endorsement.
          </p>
        </div>
      </section>

      <CtaBand
        title={<>Not sure it fits? <em>We&apos;ll confirm.</em></>}
        intro="Send your equipment brand, model and serial number. Our specialists will verify the correct replacement before dispatch."
        primary={{ to: "/quote", label: "Request a quote" }}
        secondary={{ to: "/contact", label: "Contact us" }}
      />
    </div>
  );
}
