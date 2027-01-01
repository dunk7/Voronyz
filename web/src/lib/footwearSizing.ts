/**
 * Footwear US size grids + Men’s↔Women’s conversion for Voronyz.
 *
 * Max’s rule: women’s US = men’s US + 1.5
 * (e.g. Women’s 8 = Men’s 6.5). Stored cart/order size stays the labeled
 * gender size the shopper picked so historical Women’s 8 / Women’s 10
 * orders keep displaying correctly.
 */

export type FootwearGender = "men" | "women" | "kids";

export const FOOTWEAR_GENDER_STORAGE_KEY = "voronyz-footwear-gender";

/** Men's US sizes for most footwear — Kids 1–3 live under Kids'; adults start at 4, never above 13. */
export const MENS_US_SIZES = ["4", "5", "6", "7", "8", "9", "10", "11", "12", "13"] as const;
/** Boots (Apocalypse Boots, etc.) also cap at Men's 13 — never Men's 14+. */
export const BOOT_MENS_US_SIZES = MENS_US_SIZES;
export const BOOT_MENS_US_MAX = 13;
export const WOMENS_US_SIZES = ["4", "5", "6", "7", "8", "9", "10", "11"] as const;
export const KIDS_US_SIZES = ["1", "2", "3", "4", "5", "6", "7"] as const;

export function isBootProductSlug(slug: string | null | undefined): boolean {
  const key = (slug || "").trim().toLowerCase();
  return key.includes("boot") || key === "apocalypse-boots";
}

/** Size grid for a footwear product — boots never offer Men's 14+. */
export function sizesForFootwearProduct(
  slug: string | null | undefined,
  gender: FootwearGender,
): readonly string[] {
  if (gender === "women") return WOMENS_US_SIZES;
  if (gender === "kids") return KIDS_US_SIZES;
  if (isBootProductSlug(slug)) return BOOT_MENS_US_SIZES;
  return MENS_US_SIZES;
}

export function parseFootwearGender(
  value: string | null | undefined,
): FootwearGender | null {
  const key = (value || "").trim().toLowerCase();
  if (key === "men" || key === "women" || key === "kids") return key;
  return null;
}

export function sizesForFootwearGender(gender: FootwearGender): readonly string[] {
  if (gender === "women") return WOMENS_US_SIZES;
  if (gender === "kids") return KIDS_US_SIZES;
  return MENS_US_SIZES;
}

export function footwearGenderLabel(gender: string | null | undefined): string {
  const parsed = parseFootwearGender(gender);
  if (parsed === "men") return "Men's";
  if (parsed === "women") return "Women's";
  if (parsed === "kids") return "Kids'";
  return "";
}

/** Short printer-friendly label: W10 / M12 / K5 */
export function footwearSizeShortLabel(
  size: string | null | undefined,
  gender: string | null | undefined,
): string {
  const sizeKey = (size || "").trim();
  if (!sizeKey) return "";
  const parsed = parseFootwearGender(gender);
  if (parsed === "women") return `W${sizeKey}`;
  if (parsed === "kids") return `K${sizeKey}`;
  if (parsed === "men") return `M${sizeKey}`;
  return sizeKey;
}

/**
 * Customer / cart / admin display: "Women's 10" or "Men's 12".
 * Falls back to "Size 10" when gender is missing (legacy lines).
 */
export function footwearSizeDisplayLabel(
  size: string | null | undefined,
  gender: string | null | undefined,
): string {
  const sizeKey = (size || "").trim();
  if (!sizeKey) return "";
  if (sizeKey === "OWB") return "OWB — Outside the Waistband";
  if (sizeKey === "IWB") return "IWB — Inside the Waistband";
  const label = footwearGenderLabel(gender);
  if (label) return `${label} ${sizeKey}`;
  return `Size ${sizeKey}`;
}

/** Parse a US size string like "8" or "6.5" into a number. */
export function parseUsSize(size: string | null | undefined): number | null {
  const raw = (size || "").trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function formatUsSizeNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
}

/** Women's US → Men's US (women's = men's + 1.5). */
export function womensToMensUsSize(womensSize: string | null | undefined): string | null {
  const n = parseUsSize(womensSize);
  if (n == null) return null;
  return formatUsSizeNumber(n - 1.5);
}

/** Men's US → Women's US. */
export function mensToWomensUsSize(mensSize: string | null | undefined): string | null {
  const n = parseUsSize(mensSize);
  if (n == null) return null;
  return formatUsSizeNumber(n + 1.5);
}

/**
 * Helper under the size grid, e.g. "Women's 8 = Men's 6.5".
 * Empty for kids / missing size.
 */
export function footwearSizeConversionHint(
  size: string | null | undefined,
  gender: FootwearGender,
): string {
  const sizeKey = (size || "").trim();
  if (!sizeKey) return "";
  if (gender === "women") {
    const mens = womensToMensUsSize(sizeKey);
    return mens ? `Women's ${sizeKey} = Men's ${mens}` : "";
  }
  if (gender === "men") {
    const womens = mensToWomensUsSize(sizeKey);
    return womens ? `Men's ${sizeKey} = Women's ${womens}` : "";
  }
  return "";
}

export function readStoredFootwearGender(): FootwearGender | null {
  if (typeof window === "undefined") return null;
  try {
    return parseFootwearGender(window.localStorage.getItem(FOOTWEAR_GENDER_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeStoredFootwearGender(gender: FootwearGender): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FOOTWEAR_GENDER_STORAGE_KEY, gender);
  } catch {
    /* private mode */
  }
}

/**
 * When switching gender, keep the numeric size if it exists in the new grid;
 * otherwise pick the first available size in that grid.
 */
export function resolveSizeAfterGenderChange(
  nextGender: FootwearGender,
  currentSize: string | null | undefined,
  unavailableSizes: readonly string[] = [],
): string {
  const sizes = sizesForFootwearGender(nextGender);
  const current = (currentSize || "").trim();
  if (current && sizes.includes(current) && !unavailableSizes.includes(current)) {
    return current;
  }
  const firstAvailable =
    sizes.find((size) => !unavailableSizes.includes(size)) ?? sizes[0] ?? "";
  return firstAvailable;
}
