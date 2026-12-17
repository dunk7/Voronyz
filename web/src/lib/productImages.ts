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
import {
  LATTICE_INSOLES_SLUG,
  LATTICE_INSOLES_THUMBNAIL_URL,
} from "@/lib/latticeInsoles";
import { getApparelItem } from "@/lib/apparel";

/** Matches footwear `V3_SLIDES_*` — string literals avoid a footwear↔productImages cycle. */
const V3_SLIDES_HERO = "/products/v3-slides/studio-hero.jpg";
const V3_SLIDES_DETAIL_LATTICE = "/products/v3-slides/studio-detail-lattice.jpg";

export function getProductThumbnail(input: { slug?: string; images?: unknown }): string {
  // Special-case: canonical cover assets for known products
  // V3 detail lattice is full-bleed — never use it as a main/thumbnail.
  if (input.slug === "v3-slides") return V3_SLIDES_HERO;
  if (input.slug === "dragonfly") return "/products/dragonfly/InShot_20260212_153903491.jpg";
  if (input.slug === "slip-ons") return "/products/slip-ons/InShot_20260405_203151152.jpg";
  if (input.slug === "antioxidant-trail-mix") return TRAIL_MIX_THUMBNAIL_URL;
  const celticMist = getCelticMistProduct(input.slug);
  if (celticMist) return celticMist.thumbnail;
  if (input.slug === GATORS_SLUG) return GATORS_THUMBNAIL_URL;
  if (input.slug === FILAMENT_SLUG) return FILAMENT_THUMBNAIL_URL;
  if (input.slug === STL_FILES_SLUG) return STL_FILES_THUMBNAIL_URL;
  if (input.slug === LATTICE_INSOLES_SLUG) return LATTICE_INSOLES_THUMBNAIL_URL;
  const apparel = getApparelItem(input.slug);
  if (apparel) return apparel.image;

  const images = normalizeProductImages(input.images).filter(
    (src) => src !== V3_SLIDES_DETAIL_LATTICE,
  );
  return images[0] ?? V3_SLIDES_HERO;
}


