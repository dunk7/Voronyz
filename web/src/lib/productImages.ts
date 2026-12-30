export function normalizeProductImages(images: unknown): string[] {
  if (!images) return [];

  // Prisma `Json` can come back as:
  // - string[] (desired)
  // - string (JSON-encoded array, or a single URL/path)
  // - other JSON shapes
  if (Array.isArray(images)) {
    return images.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
  }

  if (typeof images === "string") {
    const raw = images.trim();
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
      }
    } catch {
      // If it's not JSON, treat it as a single image path/url.
    }
    return [raw];
  }

  return [];
}

import { TRAIL_MIX_THUMBNAIL_URL } from "@/lib/trailMix";
import { getCelticMistProduct } from "@/lib/celticMist";
import { GATORS_SLUG, GATORS_THUMBNAIL_URL } from "@/lib/gators";
import { FILAMENT_SLUG, FILAMENT_THUMBNAIL_URL } from "@/lib/filament";
import { STL_FILES_SLUG, STL_FILES_THUMBNAIL_URL } from "@/lib/stlFiles";
import { getApparelItem } from "@/lib/apparel";

/** Matches footwear showroom heroes — string literals avoid a footwear↔productImages cycle. */
const V3_SLIDES_HERO = "/images/showroom/slides/black/side.webp";
const V3_SLIDES_DETAIL_LATTICE = "/products/v3-slides/studio-detail-lattice.jpg";

export function getProductThumbnail(input: { slug?: string; images?: unknown }): string {
  // Special-case: canonical cover assets for known products
  // V3 detail lattice is full-bleed — never use it as a main/thumbnail.
  if (input.slug === "v3-slides") return V3_SLIDES_HERO;
  if (input.slug === "dragonfly") {
    return "/images/showroom/dragonflies/black/side_lateral.webp";
  }
  if (input.slug === "slip-ons") {
    return "/images/showroom/slip-ons/black/hero-v659.webp";
  }
  if (input.slug === "apocalypse-boots") {
    return "/images/showroom/apocalypse-boots/black/side_lateral-v730.webp";
  }
  if (input.slug === "alien-runners") {
    return "/images/showroom/alien-runners/black/side_lateral-v730.webp";
  }
  if (input.slug === "t-rexes") {
    return "/images/showroom/t-rexes/black/side_medial-v730.webp";
  }
  if (input.slug === "loafers") {
    return "/images/showroom/loafers/black/side_lateral-v001.webp";
  }
  if (input.slug === "antioxidant-trail-mix") return TRAIL_MIX_THUMBNAIL_URL;
  const celticMist = getCelticMistProduct(input.slug);
  if (celticMist) return celticMist.thumbnail;
  if (input.slug === GATORS_SLUG) return GATORS_THUMBNAIL_URL;
  if (input.slug === FILAMENT_SLUG) return FILAMENT_THUMBNAIL_URL;
  if (input.slug === STL_FILES_SLUG) return STL_FILES_THUMBNAIL_URL;
  const apparel = getApparelItem(input.slug);
  if (apparel) return apparel.image;

  const images = normalizeProductImages(input.images).filter(
    (src) => src !== V3_SLIDES_DETAIL_LATTICE,
  );
  return images[0] ?? V3_SLIDES_HERO;
}


