import type { Product } from "@/utils/types.js";

export type GalleryEntry = { product: Product; image: string; key: string };

export function CategoryGallery({
  entries,
  activeIndex,
  onSelect,
  categoryName,
}: {
  entries: GalleryEntry[];
  activeIndex: number;
  onSelect: (index: number) => void;
  categoryName: string;
}) {
  const active = entries[activeIndex] ?? entries[0];

  if (!active) {
    return (
      <div className="product-gallery">
        <div className="gallery-main">
          <span className="image-fallback">Hammer Industrial</span>
        </div>
      </div>
    );
  }

  return (
    <div className="product-gallery">
      <div className="gallery-main" aria-live="polite">
        <img src={active.image} alt={active.product.name} loading="eager" />
        <span className="gallery-counter">
          {String(activeIndex + 1).padStart(2, "0")} / {String(entries.length).padStart(2, "0")}
        </span>
      </div>

      <div className="gallery-caption">
        <strong>{active.product.name}</strong>
        <span>{active.product.partNumber ?? active.product.partType ?? categoryName}</span>
      </div>

      <p className="gallery-thumbs-label">Parts in {categoryName}</p>
      <div className="gallery-thumbs" role="group" aria-label={`Parts in ${categoryName}`}>
        {entries.map((entry, index) => (
          <button
            key={entry.key}
            type="button"
            className={index === activeIndex ? "active" : ""}
            onClick={() => onSelect(index)}
            aria-label={`View ${entry.product.name}`}
            aria-pressed={index === activeIndex}
            title={entry.product.name}
          >
            <img src={entry.image} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}
