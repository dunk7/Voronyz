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
