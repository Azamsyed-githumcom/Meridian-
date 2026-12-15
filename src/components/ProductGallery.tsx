import { useState } from "react";

export function ProductGallery({
  images,
  name,
  compact = false,
}: {
  images: string[];
  name: string;
  compact?: boolean;
}) {
  const [active, setActive] = useState(0);
  const validImages = images.length > 0;
  const activeImage = validImages ? images[Math.min(active, images.length - 1)] : null;

  return (
    <div className="product-gallery">
      <div className="gallery-main">
        {activeImage ? (
          <img
            src={activeImage}
            alt={`${name} — view ${active + 1}`}
            loading={compact ? "lazy" : "eager"}
            style={{ objectFit: "cover", width: "100%", height: "100%" }}
          />
        ) : (
          <span className="image-fallback">Hammer Industrial</span>
        )}
        {validImages && (
          <span className="gallery-counter">
            {String(active + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
          </span>
        )}
      </div>
      {images.length > 1 && (
        <div className="gallery-thumbs" role="group" aria-label="Product images">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              className={index === active ? "active" : ""}
              onClick={() => setActive(index)}
              aria-label={`Show image ${index + 1}`}
              aria-pressed={index === active}
            >
              <img src={image} alt="" loading="lazy" style={{ objectFit: "cover", width: "100%", height: "100%" }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
