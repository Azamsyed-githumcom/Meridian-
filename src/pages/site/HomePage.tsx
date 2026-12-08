import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, DumpTruckIcon, EngineIcon, GroundEngagingIcon, HydraulicIcon, SearchIcon, UndercarriageIcon } from "../../components/Icons.js";

const categories = [
  { label: "Ground Engaging Tools", href: "/products?category=ground-engaging", Icon: GroundEngagingIcon },
  { label: "Hydraulic Components", href: "/products?category=hydraulics", Icon: HydraulicIcon },
  { label: "Undercarriage Parts", href: "/products?category=undercarriage", Icon: UndercarriageIcon },
  { label: "Engine Parts", href: "/products?category=engine", Icon: EngineIcon },
  { label: "Dump Truck Parts", href: "/parts-search?q=Dump%20Truck", Icon: DumpTruckIcon },
];

export function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const search = (event: FormEvent) => {
    event.preventDefault();
    navigate(`/parts-search${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`);
  };

  return <div className="ns-home">
    <section className="ns-hero">
      <div className="ns-hero__media" aria-hidden="true">
        <img src="/images/northstar-hero-bg.png" alt="" />
      </div>

      <div className="ns-hero__inner">
        <div className="ns-hero__content">
          <p className="ns-hero__eyebrow">Global Industrial Parts Marketplace</p>
          <h1 className="ns-hero__title">The Marketplace of <span className="ns-accent">Parts.</span></h1>
          <p className="ns-hero__subtitle">Find. Source. Keep Moving.</p>
          <p className="ns-hero__desc">Quality replacement parts for construction, mining, forestry and industrial equipment — sourced fast and fitment-checked.</p>
          <form onSubmit={search} className="ns-searchbar">
            <SearchIcon className="ns-searchbar__icon" />
            <label htmlFor="ns-hero-search" className="sr-only">Search by part number, brand or machine model</label>
            <input
              id="ns-hero-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by part number, brand or machine model..."
            />
            <button type="submit">Search <ArrowRight className="ns-searchbar__arrow" /></button>
          </form>
        </div>

        <div className="ns-hero__aside">
          <p>Built for<br />Heavy Industry</p>
        </div>
      </div>

      <nav className="ns-cats" aria-label="Parts categories">
        <div className="ns-cats__inner">
          {categories.map(({ label, href, Icon }) => (
            <Link key={label} to={href} className="ns-cat">
              <span className="ns-cat__icon"><Icon /></span>
              <span className="ns-cat__label">{label}</span>
            </Link>
          ))}
          <Link to="/products" className="ns-cat ns-cat--browse">
            <span className="ns-cat__label">Browse All Categories</span>
            <ArrowRight />
          </Link>
        </div>
      </nav>
    </section>
  </div>;
}
