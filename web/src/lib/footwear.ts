import {
  GATORS_DESCRIPTION_SHORT,
  GATORS_IMAGES,
  GATORS_NAME,
  GATORS_PRICE_CENTS,
  GATORS_SLUG,
} from "@/lib/gators";
import {
  FOOTWEAR_PRIMARY_COLORS,
  footwearCatalogStock,
} from "@/lib/footwearColors";
import { getProductThumbnail } from "@/lib/productImages";
import { catalogSeedListedAt } from "@/lib/newListing";

export const SLIP_ONS_PRICE_CENTS = 11000; // $110
export const DRAGONFLY_PRICE_CENTS = 16000; // $160

/** White Slip Ons product photo — only shown when White is selected. */
export const SLIP_ONS_WHITE_AD_IMAGE = "/products/slip-ons/white-ad.jpg";

/**
 * One strong hero per Slip On body color. Live Black / White / Alien Green use
 * locked-camera showroom heroes (no rotation jump). Legacy grey / orange / pink
 * keep their studio square shots.
 */
export const SLIP_ONS_COLOR_IMAGES: Record<string, string> = {
  black: "/images/showroom/slip-ons/black/hero.webp",
  grey: "/products/slip-ons/color-grey.jpg",
  gray: "/products/slip-ons/color-grey.jpg",
  white: "/images/showroom/slip-ons/white/hero.webp",
  green: "/images/showroom/slip-ons/green/hero.webp",
  orange: "/products/slip-ons/color-orange.jpg",
  pink: "/products/slip-ons/color-pink.jpg",
};

/** All Slip On color hero paths (including aliases) — strip these from studio lists. */
export const SLIP_ONS_COLOR_IMAGE_PATHS = new Set(Object.values(SLIP_ONS_COLOR_IMAGES));

export function isWhiteColor(color: string | undefined | null): boolean {
  return color?.trim().toLowerCase() === "white";
}

/** True for the default black Slip On swatch (studio gallery, scrollable). */
export function isBlackSlipOnColor(color: string | undefined | null): boolean {
  if (!color) return true;
  return color.trim().toLowerCase() === "black";
}

export function slipOnsHeroForColor(color?: string | null): string | undefined {
  if (!color) return undefined;
  return SLIP_ONS_COLOR_IMAGES[color.trim().toLowerCase()];
}

/** Studio product shots for Slip Ons (square) — used when Black is selected. */
export function slipOnsStudioImages(): string[] {
  const item = FOOTWEAR_CATALOG.find((entry) => entry.slug === "slip-ons");
  return item ? [...item.images] : [];
}

/**
 * Gallery for a Slip On color swatch:
 * - Live Black / White / Alien Green → locked showroom hero (no angle jump)
 * - Legacy grey / orange / pink → one square hero
 * - Unknown / missing → studio shots
 */
export function slipOnsImagesForColor(baseImages: string[], color?: string | null): string[] {
  const withoutColorHeroes = baseImages.filter(
    (src) => !SLIP_ONS_COLOR_IMAGE_PATHS.has(src) && src !== SLIP_ONS_WHITE_AD_IMAGE,
  );
  const key = (color || "black").trim().toLowerCase() || "black";
  if (key === "black" || key === "white" || key === "green") {
    const hero = slipOnsHeroForColor(key);
    if (hero) return [hero];
  }
  if (isBlackSlipOnColor(color)) return withoutColorHeroes;
  const hero = slipOnsHeroForColor(color);
  if (hero) return [hero];
  return withoutColorHeroes;
}

/**
 * PDP `colorImages` map — live colors use locked showroom heroes;
 * legacy swatches keep a single square hero.
 */
export function slipOnsColorImages(): Record<string, string[]> {
  return {
    black: [SLIP_ONS_COLOR_IMAGES.black],
    white: [SLIP_ONS_COLOR_IMAGES.white],
    green: [SLIP_ONS_COLOR_IMAGES.green],
    grey: [SLIP_ONS_COLOR_IMAGES.grey],
    orange: [SLIP_ONS_COLOR_IMAGES.orange],
    pink: [SLIP_ONS_COLOR_IMAGES.pink],
  };
}

/** PDP / listing copy — colors live on the swatches, not in this paragraph. */
export const SLIP_ONS_DESCRIPTION =
  "Engineered for easy everyday wear, built to last. Minimal 3D-printed slip-ons with a flexible lattice sole and a clean, easy-on silhouette.";

export const DRAGONFLY_DESCRIPTION =
  "Engineered for walking and active days, built to last. Lightweight, breathable 3D-printed sneakers featuring a custom lattice sole for unmatched cushioning and style.";

/**
 * Real-lattice Dragonflies studio set (GB-91 locked-camera showroom renders).
 * Black hero leads every listing / OG / cart thumbnail; green + white are
 * colorway heroes. Never use the retired InShot Dragonflies jpgs.
 */
export const DRAGONFLY_HERO_IMAGE =
  "/images/showroom/dragonflies/black/hero.webp";
export const DRAGONFLY_HOVER_IMAGE =
  "/images/showroom/dragonflies/black/angle-01.webp";
export const DRAGONFLY_COLOR_HEROES = {
  black: "/images/showroom/dragonflies/black/hero.webp",
  green: "/images/showroom/dragonflies/green/hero.webp",
  white: "/images/showroom/dragonflies/white/hero.webp",
} as const;
export const DRAGONFLY_IMAGES = [
  DRAGONFLY_HERO_IMAGE,
  "/images/showroom/dragonflies/black/angle-01.webp",
  "/images/showroom/dragonflies/black/angle-02.webp",
  "/images/showroom/dragonflies/black/angle-03.webp",
  "/images/showroom/dragonflies/black/angle-04.webp",
  "/images/showroom/dragonflies/black/angle-05.webp",
] as const;

/**
 * Visible Nike-style product name (no “Voronyz” prefix).
 * SEO / JSON-LD / alts still lead with Voronyz; URL slug stays `v3-slides`.
 */
export const RECOVERY_AIR_SLIDES_NAME = "Recovery Air Slides";
/** SEO-facing label: brand + visible product name. */
export const RECOVERY_AIR_SLIDES_SEO_NAME = `Voronyz ${RECOVERY_AIR_SLIDES_NAME}`;

/**
 * Recovery Air Slides studio listing set (2000×2000 white-background renders of the print model).
 * Gallery order: hero first; the PDP appends the 360 viewer at the end of this list.
 * Never use `V3_SLIDES_DETAIL_LATTICE_IMAGE` as the main/thumbnail — it is full-bleed.
 */
export const V3_SLIDES_HERO_IMAGE = "/products/v3-slides/studio-hero.jpg";
export const V3_SLIDES_HOVER_IMAGE = "/products/v3-slides/studio-side.jpg";
export const V3_SLIDES_DETAIL_LATTICE_IMAGE =
  "/products/v3-slides/studio-detail-lattice.jpg";
/** Social-only branded hero — never the site main/thumbnail. */
export const V3_SLIDES_HERO_BRANDED_IMAGE =
  "/products/v3-slides/studio-hero-branded.jpg";

export const V3_SLIDES_IMAGES = [
  V3_SLIDES_HERO_IMAGE,
  V3_SLIDES_HOVER_IMAGE,
  "/products/v3-slides/studio-top.jpg",
  "/products/v3-slides/studio-front.jpg",
  "/products/v3-slides/studio-back.jpg",
  "/products/v3-slides/studio-sole.jpg",
  V3_SLIDES_DETAIL_LATTICE_IMAGE,
  "/products/v3-slides/studio-pair.jpg",
  "/products/v3-slides/studio-rear-threequarter.jpg",
  "/products/v3-slides/studio-top-threequarter.jpg",
] as const;

/** Descriptive alts for gallery / OG — keep natural, keyword-aware copy. */
export const V3_SLIDES_IMAGE_ALTS: Record<string, string> = {
  [V3_SLIDES_HERO_IMAGE]:
    "Voronyz Recovery Air Slides — 3D-printed one-piece lattice slides, three-quarter front view on white",
  [V3_SLIDES_HOVER_IMAGE]:
    "Voronyz Recovery Air Slides side profile — 3D-printed footwear with foamed TPU lattice",
  "/products/v3-slides/studio-top.jpg":
    "Voronyz Recovery Air Slides top view — breathable lattice strap and contoured footbed",
  "/products/v3-slides/studio-front.jpg":
    "Voronyz Recovery Air Slides front view — 3D-printed slides toe and lattice upper",
  "/products/v3-slides/studio-back.jpg":
    "Voronyz Recovery Air Slides heel view — one-piece 3D-printed lattice slides",
  "/products/v3-slides/studio-sole.jpg":
    "Voronyz Recovery Air Slides sole — foamed TPU lattice underside of 3D-printed footwear",
  [V3_SLIDES_DETAIL_LATTICE_IMAGE]:
    "Close-up of the Voronyz Recovery Air Slides lattice strap — one-piece 3D-printed footwear texture",
  "/products/v3-slides/studio-pair.jpg":
    "Pair of Voronyz Recovery Air Slides — 3D-printed shoes on white studio background",
  "/products/v3-slides/studio-rear-threequarter.jpg":
    "Voronyz Recovery Air Slides rear three-quarter view showing the contoured footbed",
  "/products/v3-slides/studio-top-threequarter.jpg":
    "Voronyz Recovery Air Slides high three-quarter view — 3D-printed one-piece lattice slides",
};

export const V3_SLIDES_DESCRIPTION =
  "One-piece 3D-printed Recovery Air Slides with a foamed TPU lattice underfoot and a breathable upper. Engineered for comfort, built to last — Voronyz footwear from voronyz.com.";

export const V3_SLIDES_META_DESCRIPTION =
  "Voronyz Recovery Air Slides — 3D-printed one-piece lattice slides with foamed TPU cushioning. Shop 3D-printed footwear at voronyz.com. $75.";

export const V3_SLIDES_HOW_ITS_MADE =
  "Each pair is 3D-printed as one piece in foamed TPU — a continuous lattice from sole to strap — then finished light, cushioned, and ready to wear.";

/** Core footwear catalog — used as an immediate client seed when /api/search is slow or down. */
export type FootwearCatalogItem = {
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  images: string[];
};

/**
 * Display order for All Footwear:
 * Recovery Air Slides → Slip Ons → Sneakers (Dragonfly) → Gators.
 * Gators stay last while they still use a coming-soon placeholder image.
 * Lattice Insoles were removed from the live catalog.
 */
export const FOOTWEAR_CATALOG: FootwearCatalogItem[] = [
  {
    slug: "v3-slides",
    name: RECOVERY_AIR_SLIDES_NAME,
    description: V3_SLIDES_DESCRIPTION,
    priceCents: 7500,
    images: [...V3_SLIDES_IMAGES],
  },
  {
    slug: "slip-ons",
    name: "Slip Ons",
    description: SLIP_ONS_DESCRIPTION,
    priceCents: SLIP_ONS_PRICE_CENTS,
    images: [
      "/products/slip-ons/InShot_20260405_203151152.jpg",
      "/products/slip-ons/InShot_20260405_203425292.jpg",
      "/products/slip-ons/InShot_20260405_203601045.jpg",
      "/products/slip-ons/InShot_20260405_203736918.jpg",
      "/products/slip-ons/InShot_20260405_203930832.jpg",
      "/products/slip-ons/InShot_20260405_204113872.jpg",
      "/products/slip-ons/InShot_20260405_204333303.jpg",
      "/products/slip-ons/InShot_20260405_202911983.jpg",
    ],
  },
  {
    slug: "dragonfly",
    name: "The Dragonfly's",
    description: DRAGONFLY_DESCRIPTION,
    priceCents: DRAGONFLY_PRICE_CENTS,
    images: [...DRAGONFLY_IMAGES],
  },
  {
    slug: GATORS_SLUG,
    name: GATORS_NAME,
    description: GATORS_DESCRIPTION_SHORT,
    priceCents: GATORS_PRICE_CENTS,
    images: [...GATORS_IMAGES],
  },
];

export const FOOTWEAR_SLUGS = FOOTWEAR_CATALOG.map((item) => item.slug);

export type FootwearListProduct = {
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

/** Instant grid seed so home / All Footwear never flash empty while the API loads. */
export function getFootwearCatalogSeed(): FootwearListProduct[] {
  return FOOTWEAR_CATALOG.map((item) => {
    const listedAt = catalogSeedListedAt(item.slug);
    return {
      id: `catalog-${item.slug}`,
      slug: item.slug,
      name: item.name,
      description: item.description,
      priceCents: item.priceCents,
      currency: "usd",
      images: item.images,
      thumbnail: getProductThumbnail({ slug: item.slug, images: item.images }),
      createdAt: listedAt,
      updatedAt: listedAt,
    };
  });
}

/** Slip Ons variants — live Black / Alien Green / White; Pink + Tan stay hidden (stock 0). */
export const SLIP_ONS_VARIANTS = [
  { color: "black", sku: "SO-BLK", stock: footwearCatalogStock("black") },
  { color: "grey", sku: "SO-GRY", stock: 0 },
  { color: "white", sku: "SO-WHT", stock: footwearCatalogStock("white") },
  { color: "orange", sku: "SO-ORG", stock: 0 },
  { color: "green", sku: "SO-GRN", stock: footwearCatalogStock("green") },
  { color: "pink", sku: "SO-PNK", stock: footwearCatalogStock("pink") },
  { color: "bisque", sku: "SO-TAN", stock: footwearCatalogStock("bisque") },
] as const;

export const SLIP_ONS_SIZES = ["5", "6", "7", "8", "9", "10", "11", "12"] as const;
/** Colors shoppers can pick — Black, White, Alien Green only. */
export const SLIP_ONS_PRIMARY_COLORS = FOOTWEAR_PRIMARY_COLORS;

/** Shared live body colors for catalog footwear fallbacks. */
const FOOTWEAR_LIVE_VARIANTS = [
  { color: "black", skuSuffix: "BLK", stock: footwearCatalogStock("black") },
  { color: "white", skuSuffix: "WHT", stock: footwearCatalogStock("white") },
  { color: "green", skuSuffix: "GRN", stock: footwearCatalogStock("green") },
] as const;

const FOOTWEAR_LIVE_SIZES = ["5", "6", "7", "8", "9", "10", "11", "12"] as const;

/** In-memory listing when the catalog DB is unreachable. */
export function slipOnsCatalogProduct() {
  const now = new Date(0);
  const slipOnsItem = FOOTWEAR_CATALOG.find(item => item.slug === "slip-ons")!;
  return {
    id: "slip-ons",
    slug: "slip-ons",
    name: "Slip Ons",
    description: SLIP_ONS_DESCRIPTION,
    priceCents: SLIP_ONS_PRICE_CENTS,
    currency: "usd",
    images: slipOnsItem.images,
    primaryColors: [...SLIP_ONS_PRIMARY_COLORS],
    secondaryColors: [] as string[],
    sizes: [...SLIP_ONS_SIZES],
    variants: SLIP_ONS_VARIANTS.map((v) => ({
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

/** Recovery Air Slides fallback when the catalog DB is unreachable. */
export function v3SlidesCatalogProduct() {
  const now = new Date(0);
  const item = FOOTWEAR_CATALOG.find((entry) => entry.slug === "v3-slides")!;
  return {
    id: "v3-slides",
    slug: "v3-slides",
    name: RECOVERY_AIR_SLIDES_NAME,
    description: V3_SLIDES_DESCRIPTION,
    priceCents: item.priceCents,
    currency: "usd",
    images: item.images,
    primaryColors: [...FOOTWEAR_PRIMARY_COLORS],
    secondaryColors: [] as string[],
    sizes: [...FOOTWEAR_LIVE_SIZES],
    variants: FOOTWEAR_LIVE_VARIANTS.map((v) => ({
      id: `V3-${v.skuSuffix}`,
      color: v.color,
      sku: `V3-${v.skuSuffix}`,
      stock: v.stock,
      priceCents: null as number | null,
    })),
    createdAt: now,
    updatedAt: now,
  };
}

/** Dragonflies fallback when the catalog DB is unreachable. */
export function dragonflyCatalogProduct() {
  const now = new Date(0);
  const item = FOOTWEAR_CATALOG.find((entry) => entry.slug === "dragonfly")!;
  return {
    id: "dragonfly",
    slug: "dragonfly",
    name: "The Dragonfly's",
    description: DRAGONFLY_DESCRIPTION,
    priceCents: DRAGONFLY_PRICE_CENTS,
    currency: "usd",
    images: item.images,
    primaryColors: [...FOOTWEAR_PRIMARY_COLORS],
    secondaryColors: ["black", "white", "green"] as string[],
    sizes: [...FOOTWEAR_LIVE_SIZES],
    variants: FOOTWEAR_LIVE_VARIANTS.map((v) => ({
      id: `DF-${v.skuSuffix}`,
      color: v.color,
      sku: `DF-${v.skuSuffix}`,
      stock: v.stock,
      priceCents: null as number | null,
    })),
    createdAt: now,
    updatedAt: now,
  };
}
