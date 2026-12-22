import type { CatalogueBrandOption } from "@/utils/catalogue.js";

type CatalogueBrandFilterProps = {
  brands: CatalogueBrandOption[];
  selected: string;
  totalCount: number;
  onSelect: (brand: string) => void;
};

export function CatalogueBrandFilter({
  brands,
  selected,
  totalCount,
  onSelect,
}: CatalogueBrandFilterProps) {
  return (
    <section className="catalogue-brand-section" aria-label="Filter parts by brand">
      <div className="catalogue-brand-section__heading">
        <div>
          <span className="catalogue-brand-section__eyebrow">Refine your results</span>
          <h2>Browse by brand</h2>
        </div>
        <p>
          {brands.length} {brands.length === 1 ? "brand" : "brands"}
          {" "}<span aria-hidden="true">·</span>{" "}
          {totalCount.toLocaleString()} {totalCount === 1 ? "part" : "parts"}
        </p>
      </div>
      <div className="catalogue-brand-filter" role="group" aria-label="Available brands">
        <button
          type="button"
          className={`catalogue-brand-filter__chip${selected ? "" : " is-active"}`}
          aria-pressed={!selected}
          onClick={() => onSelect("")}
        >
          All brands <span>{totalCount.toLocaleString()}</span>
        </button>
        {brands.map((brand) => (
          <button
            type="button"
            key={brand.name}
            className={`catalogue-brand-filter__chip${selected === brand.name ? " is-active" : ""}`}
            aria-label={`${brand.name}, ${brand.count} ${brand.count === 1 ? "part" : "parts"}`}
            aria-pressed={selected === brand.name}
            title={brand.name}
            onClick={() => onSelect(brand.name)}
          >
            <span className="catalogue-brand-filter__name">{brand.name}</span>
            <span>{brand.count.toLocaleString()}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
