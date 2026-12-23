/**
 * Shopper-facing footwear body colors.
 * Live: Black, Alien Green, White only (Pink / Bisque / Tan are hidden).
 */

export const FOOTWEAR_ACTIVE_COLORS = ["black", "green", "white"] as const;

/** Shown in selectors — live colorways only, in brand order. */
export const FOOTWEAR_PRIMARY_COLORS = ["black", "green", "white"] as const;

export type FootwearPrimaryColor = (typeof FOOTWEAR_PRIMARY_COLORS)[number];

/**
 * True rich Alien Green swatch — matches locked showroom green renders (#26a83e).
 * Mid-tone kept for canvas recolor blends on legacy studio masters.
 */
export const ALIEN_NEON_GREEN_SWATCH = "#26a83e";
export const ALIEN_GREEN_MID_SWATCH = "#B2ED6F";
export const ALIEN_NEON_GREEN_LABEL = "Alien Green";

export const FOOTWEAR_COLOR_LABELS: Record<string, string> = {
  black: "Black",
  white: "White",
  green: ALIEN_NEON_GREEN_LABEL,
  pink: "Pink",
  bisque: "Bisque",
  tan: "Bisque",
  grey: "Grey",
  gray: "Grey",
};

export const FOOTWEAR_COLOR_SWATCHES: Record<string, string> = {
  black: "#1a1a1c",
  white: "#f3f1ee",
  grey: "#a2a4aa",
  gray: "#a2a4aa",
  green: ALIEN_NEON_GREEN_SWATCH,
  pink: "#d67aa0",
  orange: "#cc763a",
  red: "#b83c3c",
  bisque: "#d6b698",
  tan: "#d6b698",
};

/** Hidden from selectors (legacy stock / retired colorways). */
export const FOOTWEAR_SOLD_OUT_COLORS = ["pink", "bisque", "tan"] as const;

export function isFootwearColorSoldOut(color: string | null | undefined): boolean {
  const key = (color || "").trim().toLowerCase();
  return (FOOTWEAR_SOLD_OUT_COLORS as readonly string[]).includes(key);
}

export function isFootwearColorActive(color: string | null | undefined): boolean {
  const key = (color || "").trim().toLowerCase();
  return (FOOTWEAR_ACTIVE_COLORS as readonly string[]).includes(key);
}

export function footwearColorLabel(color: string): string {
  const key = color.trim().toLowerCase();
  if (FOOTWEAR_COLOR_LABELS[key]) return FOOTWEAR_COLOR_LABELS[key];
  if (key.startsWith("#")) {
    if (
      key === "#26a83e" ||
      key === "#39c94a" ||
      key === "#c0ea57" ||
      key === "#b2ed6f" ||
      key === "#c6ff00" ||
      key === "#39ff14"
    ) {
      return ALIEN_NEON_GREEN_LABEL;
    }
    if (key === "#007fff") return "Azure Blue";
    return key.toUpperCase();
  }
  return color.charAt(0).toUpperCase() + color.slice(1);
}

export function footwearColorSwatch(color: string): string {
  const key = color.trim().toLowerCase();
  if (FOOTWEAR_COLOR_SWATCHES[key]) return FOOTWEAR_COLOR_SWATCHES[key];
  if (key.startsWith("#")) return color.trim();
  return "#d4d4d4";
}

/** Stock for a footwear body color in the live catalog. */
export function footwearCatalogStock(color: string): number {
  const key = color.trim().toLowerCase();
  if (key === "black" || key === "white" || key === "green") return 999;
  return 0;
}
