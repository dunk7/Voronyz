import { catalogSeedListedAt } from "@/lib/newListing";

/** Partner brand formerly listed as Áine & Fern. */
export const CELTIC_MIST_BRAND = "Celtic Mist";

export const CELTIC_MIST_SIZE_2OZ = "2 fl oz";
export const CELTIC_MIST_SIZE_4OZ = "4 fl oz";
export const CELTIC_MIST_SIZES = [CELTIC_MIST_SIZE_2OZ, CELTIC_MIST_SIZE_4OZ] as const;

export const CELTIC_MIST_PRICE_2OZ_CENTS = 950; // $9.50
export const CELTIC_MIST_PRICE_4OZ_CENTS = 1450; // $14.50

export const CELTIC_MIST_SIZE_PRICE_CENTS: Record<string, number> = {
  [CELTIC_MIST_SIZE_2OZ]: CELTIC_MIST_PRICE_2OZ_CENTS,
  [CELTIC_MIST_SIZE_4OZ]: CELTIC_MIST_PRICE_4OZ_CENTS,
};

/** Buy 2, Get 1 Free on any 3 bottles — mix & match scents, same size. */
export const CELTIC_MIST_BOGO_BUY = 2;
export const CELTIC_MIST_BOGO_GET = 1;
export const CELTIC_MIST_BOGO_GROUP = CELTIC_MIST_BOGO_BUY + CELTIC_MIST_BOGO_GET; // 3

/** Retired Áine & Fern listing — redirect to Emerald Rain (peppermint). */
export const LEGACY_AINE_FERN_SLUG = "aine-fern-peppermint-freshening-mist";

export const EMERALD_RAIN_SLUG = "emerald-rain-freshening-mist";
export const AMETHYST_STARLIGHT_SLUG = "amethyst-starlight-freshening-mist";
export const AMBER_SUNSHOWER_SLUG = "amber-sunshower-freshening-mist";

/** Footwear-first order: Emerald Rain (peppermint for shoes) leads. */
export const CELTIC_MIST_SLUGS = [
  EMERALD_RAIN_SLUG,
  AMETHYST_STARLIGHT_SLUG,
  AMBER_SUNSHOWER_SLUG,
] as const;

export type CelticMistSlug = (typeof CELTIC_MIST_SLUGS)[number];

export type CelticMistProduct = {
  slug: CelticMistSlug;
  name: string;
  noteLabel: string;
  note: string;
  descriptionShort: string;
  description: string;
  howItsMade: string;
  metaDescription: string;
  thumbnail: string;
  images: readonly string[];
  primaryColors: readonly string[];
  variants: readonly { color: string; sku: string; stock: number }[];
};

const brandFolder = "/products/celtic-mist";

/**
 * Homepage / Collaborative / Dragonflies lifestyle — GB-91 Celtic Mist spray
 * hero (1280×720): full mist bottle spraying Dragonflies. Always display with
 * object-contain so the bottle + spray are never cropped.
 * Cache-bust when the composite is replaced.
 */
export const CELTIC_MIST_LIFESTYLE_SHOES =
  "/images/celtic-mist-spray.webp?v=20261223";
/** Same full spray hero for desktop — object-contain (never object-cover crop). */
export const CELTIC_MIST_LIFESTYLE_SHOES_WIDE =
  "/images/celtic-mist-spray.webp?v=20261223";
export const CELTIC_MIST_LIFESTYLE_GYM_BAG = `${brandFolder}/use-gym-bag.jpg`;
export const CELTIC_MIST_LIFESTYLE_ON_THE_GO = `${brandFolder}/use-on-the-go.jpg`;
/** Studio trio still available for gallery/PDP — homepage no longer shows it. */
export const CELTIC_MIST_BOTTLES_TRIO = `${brandFolder}/bottles-trio.jpg?v=20261220`;
export const CELTIC_MIST_OG_IMAGE = `${brandFolder}/og-image.jpg?v=20261220`;

export const CELTIC_MIST_PRODUCTS: readonly CelticMistProduct[] = [
  {
    slug: EMERALD_RAIN_SLUG,
    name: "Emerald Rain Freshening Spray",
    noteLabel: "Peppermint",
    note: "Bright peppermint with a crisp green finish.",
    descriptionShort:
      "Peppermint freshening spray for shoes, bags, body & everyday spaces. 2 fl oz $9.50 · 4 fl oz $14.50.",
    description:
      "Bright peppermint with a crisp green finish — a botanical freshening spray for shoes, gym bags, clothes, body, the car, and everyday spaces. Made with natural peppermint oil. 2 fl oz or 4 fl oz.",
    howItsMade:
      "From our partner brand Celtic Mist. Botanical freshening spray with natural peppermint oil — for body, belongings, and everyday spaces, including shoes and sneakers. Shake well, spray lightly from 6–8 in., and allow to dry. Not for leather, silk, or delicate finishes. Spot-test skin and fabric first. Freshening spray for scent only — not a sanitizer, disinfectant, or medicine, and not intended to diagnose, treat, cure, or prevent fungal infections, athlete’s foot, or any disease.",
    metaDescription:
      "Celtic Mist Emerald Rain — peppermint freshening spray for footwear, bags & belongings. From $9.50 on Voronyz Collaborative.",
    thumbnail: `/products/${EMERALD_RAIN_SLUG}/2oz-front.png`,
    images: [
      `/products/${EMERALD_RAIN_SLUG}/2oz-front.png`,
      `/products/${EMERALD_RAIN_SLUG}/lifestyle.webp`,
      CELTIC_MIST_LIFESTYLE_SHOES,
      CELTIC_MIST_BOTTLES_TRIO,
      `/products/${EMERALD_RAIN_SLUG}/2oz-left.png`,
      `/products/${EMERALD_RAIN_SLUG}/2oz-right.png`,
      `/products/${EMERALD_RAIN_SLUG}/4oz-front.png`,
    ],
    primaryColors: ["peppermint"],
    variants: [{ color: "peppermint", sku: "MIST-PEP", stock: 999 }],
  },
  {
    slug: AMETHYST_STARLIGHT_SLUG,
    name: "Amethyst Starlight Freshening Spray",
    noteLabel: "Lavender",
    note: "Soft lavender with a floral, herbal edge.",
    descriptionShort:
      "Lavender freshening spray for shoes, bags, body & everyday spaces. 2 fl oz $9.50 · 4 fl oz $14.50.",
    description:
      "Soft lavender with a floral, herbal edge — a botanical freshening spray for shoes, gym bags, clothes, body, the car, and everyday spaces. Made with natural lavender oil. 2 fl oz or 4 fl oz.",
    howItsMade:
      "From our partner brand Celtic Mist. Botanical freshening spray with natural lavender oil — for body, belongings, and everyday spaces, including shoes. Shake well, spray lightly from 6–8 in., and allow to dry. Not for leather, silk, or delicate finishes. Spot-test skin and fabric first. Freshening spray for scent only — not a sanitizer, disinfectant, or medicine, and not intended to diagnose, treat, cure, or prevent fungal infections, athlete’s foot, or any disease.",
    metaDescription:
      "Celtic Mist Amethyst Starlight — lavender freshening spray for footwear, bags & belongings. From $9.50 on Voronyz Collaborative.",
    thumbnail: `/products/${AMETHYST_STARLIGHT_SLUG}/2oz-front.png`,
    images: [
      `/products/${AMETHYST_STARLIGHT_SLUG}/2oz-front.png`,
      `/products/${AMETHYST_STARLIGHT_SLUG}/lifestyle.webp`,
      CELTIC_MIST_LIFESTYLE_SHOES,
      CELTIC_MIST_BOTTLES_TRIO,
      `/products/${AMETHYST_STARLIGHT_SLUG}/2oz-left.png`,
      `/products/${AMETHYST_STARLIGHT_SLUG}/2oz-right.png`,
      `/products/${AMETHYST_STARLIGHT_SLUG}/4oz-front.png`,
    ],
    primaryColors: ["lavender"],
    variants: [{ color: "lavender", sku: "MIST-LAV", stock: 999 }],
  },
  {
    slug: AMBER_SUNSHOWER_SLUG,
    name: "Amber Sunshower Freshening Spray",
    noteLabel: "Red Mandarin",
    note: "Bright red mandarin with a warm, sweet finish.",
    descriptionShort:
      "Red mandarin freshening spray for shoes, bags, body & everyday spaces. 2 fl oz $9.50 · 4 fl oz $14.50.",
    description:
      "Bright red mandarin with a warm, sweet finish — a botanical freshening spray for shoes, gym bags, clothes, body, the car, and everyday spaces. Made with natural pure red mandarin oil. 2 fl oz or 4 fl oz.",
    howItsMade:
      "From our partner brand Celtic Mist. Botanical freshening spray with natural pure red mandarin oil — for body, belongings, and everyday spaces, including shoes. Shake well, spray lightly from 6–8 in., and allow to dry. Not for leather, silk, or delicate finishes. Spot-test skin and fabric first. Freshening spray for scent only — not a sanitizer, disinfectant, or medicine, and not intended to diagnose, treat, cure, or prevent fungal infections, athlete’s foot, or any disease.",
    metaDescription:
      "Celtic Mist Amber Sunshower — red mandarin freshening spray for footwear, bags & belongings. From $9.50 on Voronyz Collaborative.",
    thumbnail: `/products/${AMBER_SUNSHOWER_SLUG}/2oz-front.png`,
    images: [
      `/products/${AMBER_SUNSHOWER_SLUG}/2oz-front.png`,
      `/products/${AMBER_SUNSHOWER_SLUG}/lifestyle.webp`,
      CELTIC_MIST_LIFESTYLE_SHOES,
      CELTIC_MIST_BOTTLES_TRIO,
      `/products/${AMBER_SUNSHOWER_SLUG}/2oz-left.png`,
      `/products/${AMBER_SUNSHOWER_SLUG}/2oz-right.png`,
      `/products/${AMBER_SUNSHOWER_SLUG}/4oz-front.png`,
    ],
    primaryColors: ["red-mandarin"],
    variants: [{ color: "red-mandarin", sku: "MIST-MANDARIN", stock: 999 }],
  },
];

/** Homepage + Collaborative partner copy. */
export const CELTIC_MIST_PARTNER_HEADLINE = "Celtic Mist";
export const CELTIC_MIST_PARTNER_LEDE =
  "Keeps your shoes smelling fresh after every wear.";
export const CELTIC_MIST_PARTNER_SUPPORT =
  "Natural oils. Three scents. Buy 2, get 1 free.";
export const CELTIC_MIST_HERO_EYEBROW = "Made for footwear";
export const CELTIC_MIST_HERO_LINE = "Keep every pair fresh";

export function getCelticMistProduct(
  slug: string | null | undefined,
): CelticMistProduct | null {
  const key = (slug || "").trim().toLowerCase();
  return CELTIC_MIST_PRODUCTS.find((p) => p.slug === key) ?? null;
}

export function isCelticMistSlug(slug: string | null | undefined): boolean {
  return Boolean(getCelticMistProduct(slug));
}

export function isCelticMistProductName(name: string | null | undefined): boolean {
  const n = (name || "").toLowerCase();
  return (
    n.includes("celtic mist") ||
    n.includes("emerald rain") ||
    n.includes("amethyst starlight") ||
    n.includes("amber sunshower") ||
    n.includes("freshening spray") ||
    n.includes("freshening mist")
  );
}

export function normalizeCelticMistSize(
  size: string | null | undefined,
): string | null {
  const raw = (size || "").trim().toLowerCase();
  if (!raw) return null;
  if (raw === "2 fl oz" || raw === "2oz" || raw === "2 oz" || raw.includes("2 fl")) {
    return CELTIC_MIST_SIZE_2OZ;
  }
  if (raw === "4 fl oz" || raw === "4oz" || raw === "4 oz" || raw.includes("4 fl")) {
    return CELTIC_MIST_SIZE_4OZ;
  }
  return null;
}

/** Unit price for a Celtic Mist size selection. */
export function celticMistUnitPriceCents(
  size: string | null | undefined,
  fallbackCents = CELTIC_MIST_PRICE_2OZ_CENTS,
): number {
  const normalized = normalizeCelticMistSize(size);
  if (normalized && typeof CELTIC_MIST_SIZE_PRICE_CENTS[normalized] === "number") {
    return CELTIC_MIST_SIZE_PRICE_CENTS[normalized]!;
  }
  return fallbackCents;
}

export type CelticMistListProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  images: string[] | null;
  thumbnail?: string;
  createdAt: string | Date;
  updatedAt: string | Date;
};

export function celticMistCatalogProduct(slug: CelticMistSlug) {
  const item = getCelticMistProduct(slug)!;
  const now = new Date(0);
  return {
    id: item.slug,
    slug: item.slug,
    name: item.name,
    description: item.descriptionShort,
    priceCents: CELTIC_MIST_PRICE_2OZ_CENTS,
    currency: "usd",
    images: [...item.images],
    primaryColors: [...item.primaryColors],
    secondaryColors: [] as string[],
    sizes: [...CELTIC_MIST_SIZES],
    variants: item.variants.map((v) => ({
      id: v.sku,
      color: v.color,
      sku: v.sku,
      stock: v.stock,
      priceCents: null as number | null,
    })),
    createdAt: now,
    updatedAt: now,
  };
}

export function celticMistHealthCatalogSeed(
  slug: CelticMistSlug = EMERALD_RAIN_SLUG,
): CelticMistListProduct {
  const item = getCelticMistProduct(slug)!;
  const listedAt = catalogSeedListedAt(item.slug);
  return {
    id: `catalog-${item.slug}`,
    slug: item.slug,
    name: item.name,
    description: item.descriptionShort,
    priceCents: CELTIC_MIST_PRICE_2OZ_CENTS,
    currency: "usd",
    images: [...item.images],
    thumbnail: item.thumbnail,
    createdAt: listedAt,
    updatedAt: listedAt,
  };
}

export function getCelticMistCatalogSeeds(): CelticMistListProduct[] {
  return CELTIC_MIST_SLUGS.map((slug) => celticMistHealthCatalogSeed(slug));
}

type QtyPricedLine = {
  quantity: number;
  unitCents: number;
  productSlug?: string | null;
  productName?: string | null;
  size?: string | null;
};

function lineIsCelticMist(line: {
  productSlug?: string | null;
  productName?: string | null;
}): boolean {
  return (
    isCelticMistSlug(line.productSlug) ||
    isCelticMistProductName(line.productName)
  );
}

/**
 * Free bottles earned under Buy 2 Get 1 Free, grouped by size.
 * Mix & match scents within the same size only.
 */
export function countCelticMistBogoFreeUnits(
  lines: readonly {
    productSlug?: string | null;
    productName?: string | null;
    size?: string | null;
    quantity?: number | null;
  }[],
): { totalFree: number; freeBySize: Record<string, number> } {
  const qtyBySize: Record<string, number> = {};
  for (const line of lines) {
    if (!lineIsCelticMist(line)) continue;
    const size = normalizeCelticMistSize(line.size) ?? CELTIC_MIST_SIZE_2OZ;
    const qty = line.quantity;
    if (typeof qty !== "number" || !Number.isFinite(qty) || qty <= 0) continue;
    qtyBySize[size] = (qtyBySize[size] ?? 0) + Math.floor(qty);
  }
  const freeBySize: Record<string, number> = {};
  let totalFree = 0;
  for (const [size, qty] of Object.entries(qtyBySize)) {
    const free = Math.floor(qty / CELTIC_MIST_BOGO_GROUP) * CELTIC_MIST_BOGO_GET;
    if (free > 0) {
      freeBySize[size] = free;
      totalFree += free;
    }
  }
  return { totalFree, freeBySize };
}

/** Dollar savings from Celtic Mist Buy 2 Get 1 Free (sum of freed unit prices). */
export function getCelticMistBogoOffCents(
  lines: readonly {
    productSlug?: string | null;
    productName?: string | null;
    size?: string | null;
    quantity?: number | null;
    unitCents?: number | null;
  }[],
): number {
  const { freeBySize } = countCelticMistBogoFreeUnits(lines);
  if (Object.keys(freeBySize).length === 0) return 0;

  // Collect unit prices per size (all same within a size on the Celtic Mist catalog).
  const unitsBySize: Record<string, number[]> = {};
  for (const line of lines) {
    if (!lineIsCelticMist(line)) continue;
    const size = normalizeCelticMistSize(line.size) ?? CELTIC_MIST_SIZE_2OZ;
    const unit = line.unitCents;
    const qty = line.quantity;
    if (typeof unit !== "number" || !Number.isFinite(unit) || unit < 0) continue;
    if (typeof qty !== "number" || !Number.isFinite(qty) || qty <= 0) continue;
    const bucket = (unitsBySize[size] ??= []);
    for (let i = 0; i < Math.floor(qty); i++) bucket.push(Math.floor(unit));
  }

  let off = 0;
  for (const [size, freeCount] of Object.entries(freeBySize)) {
    const units = (unitsBySize[size] ?? []).slice().sort((a, b) => a - b);
    for (let i = 0; i < freeCount && i < units.length; i++) {
      off += units[i] ?? 0;
    }
  }
  return off;
}

/**
 * Apply Buy 2 Get 1 Free by zeroing free units (splits qty > 1 when needed).
 * Groups by size across Celtic Mist scents. Returns a new array.
 */
export function applyCelticMistBogoToQuantityPricedLines<T extends QtyPricedLine>(
  lines: T[],
): T[] {
  const { freeBySize } = countCelticMistBogoFreeUnits(lines);
  if (Object.keys(freeBySize).length === 0) return lines;

  const remainingFree = { ...freeBySize };

  // Prefer freeing cheaper Celtic Mist units first within each size.
  const order = lines
    .map((line, index) => ({ line, index }))
    .sort((a, b) => {
      const aMist = lineIsCelticMist(a.line);
      const bMist = lineIsCelticMist(b.line);
      if (aMist !== bMist) return aMist ? -1 : 1;
      const aSize = normalizeCelticMistSize(a.line.size) ?? "";
      const bSize = normalizeCelticMistSize(b.line.size) ?? "";
      if (aSize !== bSize) return aSize.localeCompare(bSize);
      return a.line.unitCents - b.line.unitCents || a.index - b.index;
    });

  const replacements = new Map<number, T[]>();

  for (const { line, index } of order) {
    if (!lineIsCelticMist(line)) continue;
    const size = normalizeCelticMistSize(line.size) ?? CELTIC_MIST_SIZE_2OZ;
    const freeLeft = remainingFree[size] ?? 0;
    if (freeLeft <= 0) continue;

    const qty = line.quantity > 0 ? line.quantity : 1;
    const freeTake = Math.min(freeLeft, qty);
    if (freeTake <= 0) continue;

    remainingFree[size] = freeLeft - freeTake;
    const paid = qty - freeTake;
    const pieces: T[] = [];
    if (paid > 0) pieces.push({ ...line, quantity: paid });
    pieces.push({ ...line, quantity: freeTake, unitCents: 0 });
    replacements.set(index, pieces);
  }

  const result: T[] = [];
  for (let i = 0; i < lines.length; i++) {
    const replace = replacements.get(i);
    if (replace) result.push(...replace);
    else result.push(lines[i]!);
  }
  return result;
}

type StripeLikePricedLine = {
  quantity?: number;
  price_data?: {
    unit_amount?: number;
    product_data?: {
      name?: string;
      description?: string;
      images?: string[];
    };
  };
  /** Checkout attaches these so BOGO can group by size across scents. */
  __celticMistSize?: string | null;
  __celticMistSlug?: string | null;
};

/** Stripe Checkout adapter for Celtic Mist Buy 2 Get 1 Free. */
export function applyCelticMistBogoToStripeLineItems<T extends StripeLikePricedLine>(
  lineItems: T[],
): T[] {
  type Row = QtyPricedLine & { src: number };
  const asQty: Row[] = lineItems.map((line, index) => {
    const name = line.price_data?.product_data?.name ?? null;
    return {
      quantity: line.quantity && line.quantity > 0 ? line.quantity : 1,
      unitCents: line.price_data?.unit_amount ?? 0,
      productSlug: line.__celticMistSlug ?? null,
      productName: name,
      size:
        line.__celticMistSize ??
        normalizeCelticMistSize(name) ??
        null,
      src: index,
    };
  });

  const applied = applyCelticMistBogoToQuantityPricedLines(asQty);
  const out: T[] = [];
  for (const row of applied) {
    const srcIndex = (row as Row).src;
    const src = lineItems[srcIndex];
    if (!src?.price_data) continue;
    const {
      __celticMistSize: _size,
      __celticMistSlug: _slug,
      ...stripeSafe
    } = src as T & {
      __celticMistSize?: string | null;
      __celticMistSlug?: string | null;
    };
    void _size;
    void _slug;
    if (row.unitCents === 0) {
      const productData = src.price_data.product_data
        ? { ...src.price_data.product_data }
        : {};
      out.push({
        ...stripeSafe,
        quantity: row.quantity,
        price_data: {
          ...src.price_data,
          unit_amount: 0,
          product_data: {
            ...productData,
            name: productData.name || "Celtic Mist",
            description: [productData.description, "Free with Buy 2 Get 1"]
              .filter(Boolean)
              .join(" — "),
          },
        },
      } as T);
    } else {
      out.push({
        ...stripeSafe,
        quantity: row.quantity,
        price_data: {
          ...src.price_data,
          unit_amount: row.unitCents,
        },
      } as T);
    }
  }
  return out;
}
