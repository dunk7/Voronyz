import { LATTICE_INSOLES_SLUG } from "@/lib/latticeInsoles";
import { GATORS_SLUG } from "@/lib/gators";

/** Customer-facing name for the limited Skin/TPU peach-beige footwear color. */
export const BISQUE_DISPLAY_NAME = "Bisque";

/** Catalog / variant color key (never show "Tan" on the site). */
export const BISQUE_COLOR = "bisque";

/** Legacy color key still present on older paid orders — counts toward the shared limit. */
export const BISQUE_LEGACY_COLOR = "tan";

/** Swatch for Bisque — pale warm peach-beige from the Skin TPU 90A filament. */
export const BISQUE_SWATCH_HEX = "#d6b698";

export function isBisqueColorKey(color: string | null | undefined): boolean {
  const key = (color || "").trim().toLowerCase();
  return key === BISQUE_COLOR || key === BISQUE_LEGACY_COLOR;
}

export function bisqueDisplayName(color: string | null | undefined): string {
  return isBisqueColorKey(color) ? BISQUE_DISPLAY_NAME : (color || "");
}

/**
 * Per-product Bisque studio heroes — same Skin filament color across the lineup
 * so the option never looks mismatched between slides / slip-ons / sneakers / etc.
 */
export const BISQUE_FOOTWEAR_IMAGES: Record<string, readonly string[]> = {
  "v3-slides": ["/products/v3-slides/color-bisque.jpg"],
  "slip-ons": ["/products/slip-ons/color-bisque.jpg"],
  dragonfly: ["/products/dragonfly/color-bisque.jpg"],
  [GATORS_SLUG]: ["/products/gators/color-bisque.jpg"],
  [LATTICE_INSOLES_SLUG]: [
    "/products/lattice-insoles/color-bisque.jpg",
    "/products/lattice-insoles/color-bisque-side.jpg",
  ],
};

export function bisqueImagesForSlug(slug: string | null | undefined): string[] {
  const key = (slug || "").trim().toLowerCase();
  return [...(BISQUE_FOOTWEAR_IMAGES[key] ?? [])];
}

/** Merge Bisque (and optional other) color heroes into a PDP colorImages map. */
export function withBisqueColorImages(
  slug: string,
  base?: Record<string, string[]> | null
): Record<string, string[]> {
  const next: Record<string, string[]> = { ...(base ?? {}) };
  const shots = bisqueImagesForSlug(slug);
  if (shots.length > 0) {
    next[BISQUE_COLOR] = shots;
  }
  return next;
}
