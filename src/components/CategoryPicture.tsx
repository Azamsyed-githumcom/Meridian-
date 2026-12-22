import type { ProductCategory } from "@/utils/siteData.js";
import { categoryImageMeta } from "@/utils/categoryImages.js";

type CategoryLike = Pick<ProductCategory, "slug" | "name" | "image">;

export function CategoryPicture({
  category,
  alt,
  sizes,
  loading = "lazy",
  fetchPriority,
}: {
  category: CategoryLike;
  alt?: string;
  sizes: string;
  loading?: "lazy" | "eager";
  fetchPriority?: "high" | "low" | "auto";
}) {
  const meta = categoryImageMeta[category.slug];
  const label = alt ?? category.name;

  if (!meta) {
    return (
      <img
        src={category.image}
        alt={label}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
      />
    );
  }

  return (
    <picture style={{ display: "contents" }}>
      <source type="image/avif" srcSet={meta.avifSrcSet} sizes={sizes} />
      <source type="image/webp" srcSet={meta.webpSrcSet} sizes={sizes} />
      <img
        src={meta.src}
        alt={label}
        width={meta.width}
        height={meta.height}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding="async"
      />
    </picture>
  );
}
