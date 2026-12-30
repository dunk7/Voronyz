import { getApparelItem } from "@/lib/apparel";
import {
  FILAMENT_NAME,
  FILAMENT_PRICE_CENTS,
  FILAMENT_SLUG,
  FILAMENT_THUMBNAIL_URL,
  filamentSoldOut,
} from "@/lib/filament";
import { FOOTWEAR_CATALOG, FOOTWEAR_SLUGS } from "@/lib/footwear";
import { getProductThumbnail } from "@/lib/productImages";
import {
  STL_FILES_NAME,
  STL_FILES_PRICE_CENTS,
  STL_FILES_SLUG,
  STL_FILES_THUMBNAIL_URL,
} from "@/lib/stlFiles";

export const OVERSIZED_TEE_SLUG = "voronyz-oversized-tee";
export const ATELIER_HOODIE_SLUG = "voronyz-core-hoodie";
export const SLIP_ONS_SLUG = "slip-ons";

export type RecommendationLine = {
  productSlug?: string | null;
  name?: string | null;
  productName?: string | null;
};

export type ComplementaryRecommendation = {
  slug: string;
  name: string;
  priceCents: number;
  image: string;
  reason: string;
  href: string;
};

const NAME_SLUG_HINTS: Array<[RegExp, string]> = [
  [/slip[\s-]?on\s*stl|\bstl\b.*slip[\s-]?on|\bstl\b.*sport\s*clogs?/i, STL_FILES_SLUG],
  [/tpu-?90a|\bfilament\b/i, FILAMENT_SLUG],
  [/sport\s*clogs?/i, SLIP_ONS_SLUG],
  [/slip[\s-]?on/i, SLIP_ONS_SLUG],
  [/\bloafers?\b/i, "loafers"],
  [/v3 slide/i, "v3-slides"],
  [/dragonfly/i, "dragonfly"],
  [/\bgators?\b/i, "gators"],
  [/voronyz tee|heavyweight tee|oversized tee|\bnice shirt\b/i, OVERSIZED_TEE_SLUG],
  [/atelier hoodie|core hoodie/i, ATELIER_HOODIE_SLUG],
];

function normalizeSlug(value: string | null | undefined): string {
  return (value || "").trim().toLowerCase();
}

function lineLabel(line: RecommendationLine): string {
  return `${line.productName || ""} ${line.name || ""}`.trim();
}

export function inferProductSlug(line: RecommendationLine): string | null {
  const fromField = normalizeSlug(line.productSlug);
  if (fromField) return fromField;

  const label = lineLabel(line);
  if (!label) return null;
  // Historical order line name — never treat as a product for recommendations.
  if (label === "Shipping Insurance") return null;

  for (const [pattern, slug] of NAME_SLUG_HINTS) {
    if (pattern.test(label)) return slug;
  }
  return null;
}

export function purchasedSlugs(lines: RecommendationLine[]): Set<string> {
  const slugs = new Set<string>();
  for (const line of lines) {
    const slug = inferProductSlug(line);
    if (slug) slugs.add(slug);
  }
  return slugs;
}

function isListedFootwear(slug: string): boolean {
  return FOOTWEAR_SLUGS.includes(slug);
}

function isShoeSlug(slug: string): boolean {
  return isListedFootwear(slug);
}

function catalogCard(
  slug: string,
  reason: string
): ComplementaryRecommendation | null {
  const footwear = FOOTWEAR_CATALOG.find((item) => item.slug === slug);
  if (footwear) {
    return {
      slug: footwear.slug,
      name: footwear.name,
      priceCents: footwear.priceCents,
      image: getProductThumbnail({ slug: footwear.slug, images: footwear.images }),
      reason,
      href: `/products/${footwear.slug}`,
    };
  }

  const apparel = getApparelItem(slug);
  if (apparel && !apparel.comingSoon) {
    return {
      slug: apparel.slug,
      name: apparel.name,
      priceCents: apparel.priceCents,
      image: getProductThumbnail({ slug: apparel.slug }),
      reason,
      href: `/products/${apparel.slug}`,
    };
  }

  if (slug === FILAMENT_SLUG) {
    return {
      slug: FILAMENT_SLUG,
      name: FILAMENT_NAME,
      priceCents: FILAMENT_PRICE_CENTS,
      image: FILAMENT_THUMBNAIL_URL,
      reason,
      href: `/products/${FILAMENT_SLUG}`,
    };
  }

  if (slug === STL_FILES_SLUG) {
    return {
      slug: STL_FILES_SLUG,
      name: STL_FILES_NAME,
      priceCents: STL_FILES_PRICE_CENTS,
      image: STL_FILES_THUMBNAIL_URL,
      reason,
      href: `/products/${STL_FILES_SLUG}`,
    };
  }

  return null;
}

/**
 * Complementary add-ons for cart and post-checkout.
 * Footwear → tee/hoodie to complete the look; STL ↔ filament pairing.
 */
export function getComplementaryRecommendations(
  lines: RecommendationLine[],
  limit = 2
): ComplementaryRecommendation[] {
  const owned = purchasedSlugs(lines);
  if (owned.size === 0 && lines.length === 0) return [];

  const hasShoe = [...owned].some(isShoeSlug);
  const hasTee = owned.has(OVERSIZED_TEE_SLUG);
  const hasHoodie = owned.has(ATELIER_HOODIE_SLUG);
  const hasFootwear = hasShoe;
  const hasFilament = owned.has(FILAMENT_SLUG);
  const hasStl = owned.has(STL_FILES_SLUG);

  const ranked: Array<{ slug: string; reason: string }> = [];

  if (hasStl && !hasFilament && !filamentSoldOut()) {
    ranked.push({
      slug: FILAMENT_SLUG,
      reason: "TPU-90A filament to print the file you just got.",
    });
  }

  if (hasFilament && !hasStl) {
    ranked.push({
      slug: STL_FILES_SLUG,
      reason: "Printable files — pick a shoe file to print with that filament.",
    });
  }

  if (hasTee && !hasHoodie) {
    ranked.push({
      slug: ATELIER_HOODIE_SLUG,
      reason: "Pair the tee with The Atelier Hoodie.",
    });
  } else if (hasHoodie && !hasTee) {
    ranked.push({
      slug: OVERSIZED_TEE_SLUG,
      reason: "Layer a Heavyweight Tee under the hoodie.",
    });
  } else if (hasFootwear && !hasTee) {
    ranked.push({
      slug: OVERSIZED_TEE_SLUG,
      reason: "Throw on a Heavyweight Tee to finish the look.",
    });
  }

  if (!hasFootwear && !hasTee && !hasHoodie) {
    ranked.push({
      slug: OVERSIZED_TEE_SLUG,
      reason: "A Heavyweight Tee is an easy add.",
    });
  }

  const seen = new Set<string>(owned);
  const recs: ComplementaryRecommendation[] = [];
  for (const candidate of ranked) {
    if (seen.has(candidate.slug)) continue;
    const card = catalogCard(candidate.slug, candidate.reason);
    if (!card) continue;
    seen.add(candidate.slug);
    recs.push(card);
    if (recs.length >= limit) break;
  }
  return recs;
}
