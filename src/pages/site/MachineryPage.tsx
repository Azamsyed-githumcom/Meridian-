import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CtaBand, SectionHead, SiteHero } from "@/components/site/PageKit.js";
import { ArrowRight, ArrowUpRight, CheckIcon, SearchIcon } from "@/components/Icons.js";
import { machinery, productCategories } from "@/utils/siteData.js";

const machineSegments: Record<string, string> = {
  excavators: "earthmoving",
  dozers: "earthmoving",
  "wheel-loaders": "earthmoving",
  graders: "earthmoving",
  "compact-equipment": "earthmoving",
  "haul-trucks": "haulage",
  "material-handling": "haulage",
  "crushers-screens": "processing",
};

const segmentFilters = [
  { value: "all", label: "All equipment" },
  { value: "earthmoving", label: "Earthmoving" },
  { value: "haulage", label: "Haulage & handling" },
  { value: "processing", label: "Processing" },
];

const partFamilies = new Set(machinery.flatMap((machine) => machine.parts)).size;

const steps = [
  {
    title: "Identify",
    text: "Share a serial plate photo, model number or part number — we confirm exactly what you run.",
  },
  {
    title: "Compare",
    text: "OEM, aftermarket and rebuilt options weighed against your duty cycle and budget.",
  },
  {
    title: "Replenish",
    text: "Planned supply for critical part numbers, kits and repeat maintenance schedules.",
  },
];

export function MachineryPage() {
  const navigate = useNavigate();
  const [selectedMachine, setSelectedMachine] = useState("");
  const [activeSegment, setActiveSegment] = useState("all");
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  const visibleMachines = machinery.filter((machine) => {
    const matchesSegment =
      activeSegment === "all" || machineSegments[machine.slug] === activeSegment;
    if (!matchesSegment) return false;
    if (!query) return true;
    return `${machine.name} ${machine.description} ${machine.parts.join(" ")}`
      .toLowerCase()
      .includes(query);
  });

  const segmentCount = (value: string) =>
    value === "all"
      ? machinery.length
      : machinery.filter((machine) => machineSegments[machine.slug] === value).length;

  const handleLookup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedMachine) return;
    navigate(`/quote?machine=${encodeURIComponent(selectedMachine)}`);
  };

  const resetFilters = () => {
    setSearch("");
    setActiveSegment("all");
  };

  return (
    <div className="pg-page pg-page--machinery">
      <SiteHero
        eyebrow="Machinery"
        title={<>Parts support built around <em>your machine.</em></>}
        intro="Tell us what you run and we will help you specify the right replacement components. Our team supports excavators, dozers, loaders, haul trucks, graders and more."
        crumbs={[{ label: "Machinery" }]}
        asideLabel="Find parts by machine type"
        aside={
          <div className="pg-mach-lookup">
            <p className="pg-mach-lookup__kicker">Quick lookup</p>
            <h2 className="pg-mach-lookup__title">What are you running?</h2>
            <p className="pg-mach-lookup__text">
              Pick a machine type and we&apos;ll pre-fill your quote request.
            </p>
            <form className="pg-mach-lookup__form" onSubmit={handleLookup}>
              <label className="pg-mach-lookup__label" htmlFor="machine-lookup">
                Machine type
              </label>
              <select
                id="machine-lookup"
                value={selectedMachine}
                onChange={(event) => setSelectedMachine(event.target.value)}
                required
              >
                <option value="" disabled>Select a machine type</option>
                {machinery.map((machine) => (
                  <option key={machine.slug} value={machine.name}>
                    {machine.name}
                  </option>
                ))}
              </select>
              <button type="submit" className="ns-btn ns-btn--primary">
                Find parts <ArrowRight />
              </button>
            </form>
            <ul className="pg-mach-lookup__points">
              <li><CheckIcon /> Fitment verified before dispatch</li>
              <li><CheckIcon /> Same-day quotes on most requests</li>
            </ul>
          </div>
        }
        stats={[
          { value: String(machinery.length).padStart(2, "0"), label: "Machine groups supported" },
          { value: `${partFamilies}+`, label: "Part families across the range" },
          { value: String(productCategories.length), label: "Core product categories" },
        ]}
      >
        <Link to="/quote" className="ns-btn ns-btn--primary ns-btn--lg">
          Request a quote <ArrowRight />
        </Link>
        <a href="#machinery-directory" className="ns-btn ns-btn--outline-light ns-btn--lg">
          Browse machines
        </a>
      </SiteHero>

      <section className="pg-section pg-mach-directory" id="machinery-directory">
        <div className="ns-container">
          <SectionHead
            eyebrow="Equipment we support"
            title={<>Keep the <em>equipment moving.</em></>}
            intro="Explore parts support by machine type, then send your model and serial number for a tailored parts recommendation."
          />

          <div className="pg-mach-tools">
            <label className="pg-mach-search">
              <SearchIcon />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search machine type or part"
                aria-label="Search machinery"
              />
            </label>
            <div className="pg-mach-filters" role="group" aria-label="Filter machinery by application">
              {segmentFilters.map((filter) => (
                <button
                  type="button"
                  key={filter.value}
                  className={
                    activeSegment === filter.value
                      ? "pg-mach-filter is-active"
                      : "pg-mach-filter"
                  }
                  onClick={() => setActiveSegment(filter.value)}
                  aria-pressed={activeSegment === filter.value}
                >
                  {filter.label} <span>{segmentCount(filter.value)}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="pg-mach-count" aria-live="polite">
            Showing {visibleMachines.length} of {machinery.length} machine groups
          </p>

          {visibleMachines.length > 0 ? (
            <div className="pg-mach-grid">
              {visibleMachines.map((machine) => {
                const index = machinery.findIndex((item) => item.slug === machine.slug);
                return (
                  <article className="pg-mach-card" key={machine.slug}>
                    <div className="pg-mach-card__top">
                      <span className="pg-mach-card__num">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="pg-mach-card__icon" aria-hidden="true">
                        <machine.icon />
                      </span>
                    </div>
                    <h3 className="pg-mach-card__title">{machine.name}</h3>
                    <p className="pg-mach-card__text">{machine.description}</p>
                    <div className="pg-mach-card__parts">
                      <span className="pg-mach-card__parts-label">Common parts</span>
                      <div className="pg-mach-card__tags">
                        {machine.parts.map((part) => (
                          <span key={part}>{part}</span>
                        ))}
                      </div>
                    </div>
                    <Link
                      to={`/quote?machine=${encodeURIComponent(machine.name)}`}
                      className="pg-mach-card__link"
                    >
                      Request parts <ArrowUpRight />
                    </Link>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="pg-mach-empty">
              <p>No machines match “{search}”.</p>
              <button type="button" onClick={resetFilters}>
                Clear search and filters
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="pg-mach-systems" aria-labelledby="machinery-systems-title">
        <div className="ns-container">
          <div className="pg-mach-systems__head">
            <div>
              <p className="ns-eyebrow"><span />Parts by system</p>
              <h2 className="ns-h2 pg-mach-systems__title" id="machinery-systems-title">
                One catalogue, <em>every system.</em>
              </h2>
            </div>
            <p className="pg-mach-systems__lead">
              Jump straight into the component categories our specialists supply most.
            </p>
          </div>
          <div className="pg-mach-systems__grid">
            {productCategories.map((category) => (
              <Link
                key={category.slug}
                to={`/products/category/${category.slug}`}
                className="pg-mach-system"
              >
                <span className="pg-mach-system__icon" aria-hidden="true">
                  <category.icon />
                </span>
                <span className="pg-mach-system__name">{category.name}</span>
                <ArrowUpRight />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="pg-section pg-section--tint pg-mach-support">
        <div className="ns-container pg-mach-support__inner">
          <div className="pg-mach-support__media">
            <img
              src="/images/drivetrain.webp"
              alt="Heavy equipment drivetrain components ready for installation"
              width="800"
              height="640"
              loading="lazy"
              decoding="async"
            />
            <div className="pg-mach-support__badge">
              <span className="pg-mach-support__badge-icon" aria-hidden="true">
                <CheckIcon />
              </span>
              <div>
                <strong>Fitment checked</strong>
                <span>Serial number &amp; photo verification</span>
              </div>
            </div>
          </div>

          <div className="pg-mach-support__copy">
            <p className="ns-eyebrow"><span />Mixed fleets welcome</p>
            <h2 className="ns-h2">One partner for <em>every machine.</em></h2>
            <p className="pg-body-copy">
              Running several brands and machine types should not mean juggling suppliers.
              We consolidate sourcing, fitment checks and delivery so your maintenance team
              deals with one point of contact.
            </p>
            <ol className="pg-mach-steps">
              {steps.map((step, index) => (
                <li key={step.title}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link to="/quote" className="ns-btn ns-btn--dark">
              Talk to a specialist <ArrowRight />
            </Link>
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
