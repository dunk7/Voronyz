import { FOOTWEAR_SLUGS } from "@/lib/footwear";
import {
  FOOTWEAR_COLOR_SWATCHES,
  FOOTWEAR_PRIMARY_COLORS,
} from "@/lib/footwearColors";
import { GATORS_PRIMARY_COLORS, GATORS_SLUG } from "@/lib/gators";
import { recolorTargetForColor } from "@/lib/footwearRecolor";

export const FOOTWEAR_RANK_TABS = ["trending", "all-time", "new-in"] as const;
export type FootwearRankTab = (typeof FOOTWEAR_RANK_TABS)[number];

export const FOOTWEAR_TOP_COUNT = 5;

/** Body colors shown as ranking-card dots — live Black / Alien Green / White only. */
export const FOOTWEAR_SWATCH_COLORS: Record<string, readonly string[]> = {
  "v3-slides": FOOTWEAR_PRIMARY_COLORS,
  dragonfly: FOOTWEAR_PRIMARY_COLORS,
  "slip-ons": FOOTWEAR_PRIMARY_COLORS,
  loafers: FOOTWEAR_PRIMARY_COLORS,
  "apocalypse-boots": FOOTWEAR_PRIMARY_COLORS,
  "alien-runners": FOOTWEAR_PRIMARY_COLORS,
  [GATORS_SLUG]: GATORS_PRIMARY_COLORS,
};

const NAMED_SWATCH: Record<string, string> = { ...FOOTWEAR_COLOR_SWATCHES };

export function footwearBrandLabel(_slug: string): string {
  return "VORONYZ";
}

export function footwearSwatches(slug: string): readonly string[] {
  return FOOTWEAR_SWATCH_COLORS[slug.trim().toLowerCase()] ?? [];
}

export function colorToCss(color: string): string {
  const key = color.trim();
  if (key.startsWith("#")) return key;
  return NAMED_SWATCH[key.toLowerCase()] ?? "#d4d4d4";
}

/** True when the swatch is the natural black product photo (no CSS tint). */
export function isBlackFootwearColor(color: string | undefined | null): boolean {
  if (!color) return true;
  const key = color.trim().toLowerCase();
  if (!key || key === "black") return true;
  if (!key.startsWith("#")) return false;
  const hex = key.length === 4
    ? `#${key[1]}${key[1]}${key[2]}${key[2]}${key[3]}${key[3]}`
    : key;
  if (!/^#[0-9a-f]{6}$/.test(hex)) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  // Near-black studio shoes — leave the photo alone.
  return r < 40 && g < 40 && b < 40;
}

/**
 * Live gallery / 360 recolor for black studio masters.
 * Real per-color photos skip this via PdpGalleryBuyBox `hasColorPhotos`.
 */
export type FootwearImageRecolor =
  | { kind: "none" }
  | { kind: "recolor"; color: string }
  /** @deprecated Legacy CSS path — treated as recolor. */
  | { kind: "lighten"; color: string }
  /** @deprecated Legacy CSS path — treated as recolor to white. */
  | { kind: "whiten" };

export function footwearImageRecolor(
  color?: string | null,
): FootwearImageRecolor {
  if (!color || isBlackFootwearColor(color)) return { kind: "none" };
  if (!recolorTargetForColor(color)) return { kind: "none" };
  // Keep the named color (or original token) so chalkWhite / neon targets resolve
  // — do not pre-expand to hex here or white becomes a generic near-white tint.
  return { kind: "recolor", color: color.trim() };
}

/** @deprecated Prefer footwearImageRecolor — tint overlays are disabled. */
export function footwearImageTint(
  _color?: string | null,
): string | undefined {
  return undefined;
}

export function formatUsdFromCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function catalogIndex(slug: string): number {
  const key = slug.trim().toLowerCase();
  const index = FOOTWEAR_SLUGS.indexOf(key);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

function isComingSoonGators(slug: string): boolean {
  return slug.trim().toLowerCase() === GATORS_SLUG;
}

/** Gators stay the bottom listing while the product image is still a coming-soon placeholder. */
function pinComingSoonLast<T extends { slug: string }>(products: T[]): T[] {
  const ready = products.filter((product) => !isComingSoonGators(product.slug));
  const comingSoon = products.filter((product) => isComingSoonGators(product.slug));
  return [...ready, ...comingSoon];
}

/**
 * Trending = catalog order.
 * All time = higher price first (flagship stand-ins without sales data).
 * New in = reverse catalog (newest listings otherwise sit at the end of FOOTWEAR_CATALOG).
 * Gators are pinned last on every tab while they are coming soon.
 */
export function sortFootwearForTab<T extends { slug: string; priceCents: number }>(
  products: T[],
  tab: FootwearRankTab,
): T[] {
  const copy = [...products];
  if (tab === "trending") {
    copy.sort((a, b) => catalogIndex(a.slug) - catalogIndex(b.slug));
  } else if (tab === "new-in") {
    copy.sort((a, b) => catalogIndex(b.slug) - catalogIndex(a.slug));
  } else {
    copy.sort(
      (a, b) => b.priceCents - a.priceCents || catalogIndex(a.slug) - catalogIndex(b.slug),
    );
  }
  return pinComingSoonLast(copy);
}
