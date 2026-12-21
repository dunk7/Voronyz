import {
  CELTIC_MIST_PRICE_2OZ_CENTS,
  CELTIC_MIST_SIZE_2OZ,
  EMERALD_RAIN_SLUG,
  getCelticMistProduct,
  isCelticMistSlug,
} from "@/lib/celticMist";
import { FOOTWEAR_SLUGS } from "@/lib/footwear";
import {
  STL_FILES_NAME,
  STL_FILES_PRICE_CENTS,
  STL_FILES_SLUG,
  STL_SHOE_FILES,
  STL_SHOE_MEDIA,
  stlShoeById,
  stlShoeByName,
  type StlShoeId,
} from "@/lib/stlFiles";

export type CartUpsellLine = {
  productSlug?: string | null;
  productName?: string | null;
  name?: string | null;
  variantName?: string | null;
};

export type CelticMistUpsell = {
  kind: "celtic-mist";
  slug: string;
  name: string;
  reason: string;
  priceCents: number;
  size: string;
  image: string;
  variantSku: string;
  noteLabel: string;
};

export type StlRemainingUpsell = {
  kind: "stl-remaining";
  missingShoes: Array<{
    id: StlShoeId;
    name: string;
    image: string;
    priceCents: number;
  }>;
  reason: string;
  finishedPairsHref: string;
};

export type CartSmartUpsell = CelticMistUpsell | StlRemainingUpsell;

function normalizeSlug(value: string | null | undefined): string {
  return (value || "").trim().toLowerCase();
}

function lineHasFootwear(line: CartUpsellLine): boolean {
  const slug = normalizeSlug(line.productSlug);
  if ((FOOTWEAR_SLUGS as readonly string[]).includes(slug)) return true;
  return false;
}

function lineHasCelticMist(line: CartUpsellLine): boolean {
  if (isCelticMistSlug(line.productSlug)) return true;
  const label = `${line.productName || ""} ${line.name || ""} ${line.variantName || ""}`
    .trim()
    .toLowerCase();
  return (
    label.includes("celtic mist") ||
    label.includes("emerald rain") ||
    label.includes("freshening spray") ||
    label.includes("freshening mist")
  );
}

function lineIsStl(line: CartUpsellLine): boolean {
  return normalizeSlug(line.productSlug) === STL_FILES_SLUG;
}

function stlShoeIdFromLine(line: CartUpsellLine): StlShoeId | null {
  if (!lineIsStl(line)) return null;
  const shoe =
    stlShoeById(line.variantName) ||
    stlShoeByName(line.variantName) ||
    stlShoeById(line.name) ||
    stlShoeByName(line.name) ||
    stlShoeByName(line.productName);
  return shoe?.id ?? null;
}

/** Footwear in cart + no Celtic Mist → Emerald Rain 1-tap add-on. */
export function getCelticMistCartUpsell(
  lines: CartUpsellLine[],
): CelticMistUpsell | null {
  if (lines.length === 0) return null;
  const hasFootwear = lines.some(lineHasFootwear);
  if (!hasFootwear) return null;
  if (lines.some(lineHasCelticMist)) return null;

  const mist = getCelticMistProduct(EMERALD_RAIN_SLUG);
  if (!mist) return null;
  const sku = mist.variants[0]?.sku || "MIST-PEP";

  return {
    kind: "celtic-mist",
    slug: mist.slug,
    name: mist.name,
    reason: "Keep your pair fresh",
    priceCents: CELTIC_MIST_PRICE_2OZ_CENTS,
    size: CELTIC_MIST_SIZE_2OZ,
    image: mist.thumbnail,
    variantSku: sku,
    noteLabel: mist.noteLabel,
  };
}

/**
 * Partial $1 STL cart → remaining shoe files + link to finished pairs.
 * Only when at least one STL is present and not every shoe file is already in cart.
 */
export function getStlRemainingCartUpsell(
  lines: CartUpsellLine[],
): StlRemainingUpsell | null {
  const owned = new Set<StlShoeId>();
  let hasStl = false;
  for (const line of lines) {
    if (!lineIsStl(line)) continue;
    hasStl = true;
    const id = stlShoeIdFromLine(line);
    if (id) owned.add(id);
  }
  if (!hasStl) return null;

  const missing = STL_SHOE_FILES.filter((shoe) => !owned.has(shoe.id));
  if (missing.length === 0 || missing.length === STL_SHOE_FILES.length) {
    return null;
  }

  return {
    kind: "stl-remaining",
    missingShoes: missing.map((shoe) => ({
      id: shoe.id,
      name: shoe.name,
      image: STL_SHOE_MEDIA[shoe.id]?.images[0] || "/logo.png",
      priceCents: STL_FILES_PRICE_CENTS,
    })),
    reason: `Add remaining $${STL_FILES_PRICE_CENTS / 100} STL models`,
    finishedPairsHref: "/products",
  };
}

export function getCartSmartUpsells(lines: CartUpsellLine[]): CartSmartUpsell[] {
  const out: CartSmartUpsell[] = [];
  const mist = getCelticMistCartUpsell(lines);
  if (mist) out.push(mist);
  const stl = getStlRemainingCartUpsell(lines);
  if (stl) out.push(stl);
  return out;
}

export { STL_FILES_NAME, STL_FILES_SLUG, STL_FILES_PRICE_CENTS };
