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

/** Site-wide ceiling — no catalog SKU may exceed this (brand-value ladder). */
export const SITE_MAX_PRICE_CENTS = 13500; // $135 (Apocalypse Boots)

export const RECOVERY_AIR_SLIDES_PRICE_CENTS = 5000; // $50
export const SLIP_ONS_PRICE_CENTS = 4500; // $45
/** Same price tier as Sport Clogs / Slip-Ons. */
export const LOAFERS_PRICE_CENTS = 4500; // $45
export const DRAGONFLY_PRICE_CENTS = 9500; // $95
export const APOCALYPSE_BOOTS_PRICE_CENTS = 13500; // $135
export const ALIEN_RUNNERS_PRICE_CENTS = 5500; // $55

/** White Sport Clogs product photo — only shown when White is selected. */
export const SLIP_ONS_WHITE_AD_IMAGE = "/products/slip-ons/white-ad.jpg";

/**
 * Dec 30 Blender studio set — Apocalypse Boots, Alien Runners, and T-Rexes.
 * Lead with pure lateral side (toe-RIGHT). `-v730` busts immutable CDN caches.
 * Sport Clogs use the separate v659 clean-mesh set below.
 */
export const STUDIO_RENDER_CACHE = "v730";
export const STUDIO_RENDER_FRAMES = [
  "side_lateral",
  "hero",
  "side_medial",
  "front_34",
  "rear_34",
  "top",
  "bottom",
] as const;

export function studioRenderPath(
  folder: string,
  color: string,
  frame: (typeof STUDIO_RENDER_FRAMES)[number] | string,
): string {
  return `/images/showroom/${folder}/${color}/${frame}-${STUDIO_RENDER_CACHE}.webp`;
}

export function studioRenderGallery(
  folder: string,
  color: string = "black",
): string[] {
  return STUDIO_RENDER_FRAMES.map((frame) => studioRenderPath(folder, color, frame));
}

/**
 * Sport Clogs clean studio mesh set (`-v659`).
 * Gallery order: pure side hero → angled lateral → front 3/4 → other side →
 * rear 3/4 → heel.
 */
export const SPORT_CLOGS_RENDER_CACHE = "v659";
export const SPORT_CLOGS_RENDER_FRAMES = [
  "hero",
  "angle-03",
  "angle-05",
  "angle-04",
  "angle-01",
  "angle-02",
] as const;

export function sportClogsRenderPath(
  color: string,
  frame: (typeof SPORT_CLOGS_RENDER_FRAMES)[number] | string,
): string {
  return `/images/showroom/slip-ons/${color}/${frame}-${SPORT_CLOGS_RENDER_CACHE}.webp`;
}

export function sportClogsRenderGallery(color: string = "black"): string[] {
  return SPORT_CLOGS_RENDER_FRAMES.map((frame) =>
    sportClogsRenderPath(color, frame),
  );
}

/** Locked toe-RIGHT pure-side showroom heroes for Sport Clogs. */
export const SLIP_ONS_SHOWROOM_IMAGES = sportClogsRenderGallery() as readonly string[];

/** Dragonflies — locked toe-RIGHT white-studio set (side_lateral hero first). */
export const DRAGONFLY_SHOWROOM_IMAGES = [
  "/images/showroom/dragonflies/black/side_lateral.webp",
  "/images/showroom/dragonflies/black/front_34.webp",
  "/images/showroom/dragonflies/black/front.webp",
  "/images/showroom/dragonflies/black/rear_34.webp",
  "/images/showroom/dragonflies/black/heel.webp",
  "/images/showroom/dragonflies/black/side_medial.webp",
  "/images/showroom/dragonflies/black/top.webp",
  "/images/showroom/dragonflies/black/sole.webp",
] as const;

/** Apocalypse Boots — locked toe-RIGHT Blender studio set (side_lateral first). */
export const APOCALYPSE_BOOTS_SHOWROOM_IMAGES = studioRenderGallery(
  "apocalypse-boots",
) as readonly string[];

/** Alien Runners — locked toe-RIGHT Blender studio set (side_lateral first). */
export const ALIEN_RUNNERS_SHOWROOM_IMAGES = studioRenderGallery(
  "alien-runners",
) as readonly string[];

/**
 * Loafers — Bringing Comfort to the Office.
 * Real product cutouts (transparent WebP). Lead with side_lateral (heel-LEFT /
 * toe-RIGHT) to match standardized showroom thumbs. Black ships the full
 * gallery; Alien Green / White ship side only — never borrow Black angles.
 * `-v003` busts the prior untextured upper CDN entries.
 */
export const LOAFERS_SLUG = "loafers";
export const LOAFERS_NAME = "Loafers";
export const LOAFERS_CAMPAIGN = "Bringing Comfort to the Office";
export const LOAFERS_RENDER_CACHE = "v003";
/** Black gallery order: side → 3/4 → heel → top → sole → pair → front → rear 3/4. */
export const LOAFERS_BLACK_FRAMES = [
  "side_lateral",
  "front_34",
  "heel",
  "top",
  "sole",
  "pair",
  "front",
  "rear_34",
] as const;
/** Live colorways that only have a side cutout (no multi-angle set yet). */
export const LOAFERS_SIDE_ONLY_COLORS = ["green", "white"] as const;

export function loafersRenderPath(
  color: string,
  frame: (typeof LOAFERS_BLACK_FRAMES)[number] | string,
): string {
  return `/images/showroom/loafers/${color}/${frame}-${LOAFERS_RENDER_CACHE}.webp`;
}

export function loafersCutoutPath(color: string): string {
  return `/images/showroom/loafers/${color}/cutout/side_lateral-${LOAFERS_RENDER_CACHE}.webp`;
}

export function loafersRenderGallery(color: string = "black"): string[] {
  const key = color.trim().toLowerCase() || "black";
  if (key === "black") {
    return LOAFERS_BLACK_FRAMES.map((frame) => loafersRenderPath("black", frame));
  }
  // Alien Green / White — side view only; do not reuse Black companion angles.
  return [loafersRenderPath(key, "side_lateral")];
}

/** Default catalog / OG set — Black multi-angle product photos. */
export const LOAFERS_SHOWROOM_IMAGES = loafersRenderGallery("black") as readonly string[];

/** PDP `colorImages` map — Black full set; Green / White side only. */
export function loafersColorImages(): Record<string, string[]> {
  return {
    black: loafersRenderGallery("black"),
    green: loafersRenderGallery("green"),
    white: loafersRenderGallery("white"),
  };
}

/** @deprecated Prefer LOAFERS_BLACK_FRAMES — kept for tests that referenced the old constant. */
export const LOAFERS_RENDER_FRAMES = LOAFERS_BLACK_FRAMES;

/**
 * T-Rexes — lead with medial side (holes visible, toe-RIGHT). Same Dec 30
 * Blender set as Boots / Alien Runners, different lead frame.
 */
export const T_REXES_RENDER_FRAMES = [
  "side_medial",
  "side_lateral",
  "hero",
  "front_34",
  "rear_34",
  "top",
  "bottom",
] as const;

export const T_REXES_SHOWROOM_IMAGES = T_REXES_RENDER_FRAMES.map((frame) =>
  studioRenderPath("t-rexes", "black", frame),
) as readonly string[];

/**
 * One strong hero per Sport Clog body color. Live Black / White / Alien Green use
 * locked-camera showroom heroes (no rotation jump). Legacy grey / orange / pink
 * keep their studio square shots.
 */
export const SLIP_ONS_COLOR_IMAGES: Record<string, string> = {
  black: sportClogsRenderPath("black", "hero"),
  grey: "/products/slip-ons/color-grey.jpg",
  gray: "/products/slip-ons/color-grey.jpg",
  white: sportClogsRenderPath("white", "hero"),
  green: sportClogsRenderPath("green", "hero"),
  orange: "/products/slip-ons/color-orange.jpg",
  pink: "/products/slip-ons/color-pink.jpg",
};

/** All Sport Clog color hero paths (including aliases) — strip these from studio lists. */
export const SLIP_ONS_COLOR_IMAGE_PATHS = new Set(Object.values(SLIP_ONS_COLOR_IMAGES));

export function isWhiteColor(color: string | undefined | null): boolean {
  return color?.trim().toLowerCase() === "white";
}

/** True for the default black Sport Clog swatch (studio gallery, scrollable). */
export function isBlackSlipOnColor(color: string | undefined | null): boolean {
  if (!color) return true;
  return color.trim().toLowerCase() === "black";
}

export function slipOnsHeroForColor(color?: string | null): string | undefined {
  if (!color) return undefined;
  return SLIP_ONS_COLOR_IMAGES[color.trim().toLowerCase()];
}

/** Studio product shots for Sport Clogs (square) — used when Black is selected. */
export function slipOnsStudioImages(): string[] {
  const item = FOOTWEAR_CATALOG.find((entry) => entry.slug === "slip-ons");
  return item ? [...item.images] : [];
}

/**
 * Gallery for a Sport Clog color swatch:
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

/** Shopper-facing name. URL slug stays `slip-ons`. */
export const SPORT_CLOGS_NAME = "Sport Clogs";

/** PDP / listing copy — colors live on the swatches, not in this paragraph. */
export const SLIP_ONS_DESCRIPTION =
  "Next-generation 3D-printed Sport Clogs with a flexible Voronoi lattice sole, clean silhouette, and all-day comfort engineered for everyday performance.";

export const DRAGONFLY_DESCRIPTION =
  "Dragonflies — lightweight, breathable 3D-printed sneakers with a precision lattice sole engineered for walking, active days, cushioning, fit, and style.";

export const APOCALYPSE_BOOTS_DESCRIPTION =
  "Apocalypse Boots — scale-textured 3D-printed boots with a bold stance and durable TPU structure engineered for hard miles.";

export const APOCALYPSE_BOOTS_META_DESCRIPTION =
  "Voronyz Apocalypse Boots — next-generation scale-textured 3D-printed boots in Black, Alien Green, and White. Durable TPU structure for hard miles. $135 at voronyz.com.";

export const ALIEN_RUNNERS_DESCRIPTION =
  "Alien Runners — smooth clog-inspired 3D-printed runners with a clean side profile and soft lattice underfoot, engineered for all-day glide.";

/** Shopper-facing name. URL slug is `loafers`. Campaign: Bringing Comfort to the Office. */
export const LOAFERS_DESCRIPTION =
  "Bringing Comfort to the Office — a professional 3D-printed TPU dress loafer with Voronyz fit and durability. Semi-wide toe box, one-piece upper and sole with cushioned comfort infill. Slip-on. No laces.";

export const LOAFERS_META_DESCRIPTION =
  "Voronyz Loafers — Bringing Comfort to the Office. Professional 3D-printed TPU dress loafers with cushioned comfort infill. Black, Alien Green, and White. $45 at voronyz.com.";

export const LOAFERS_HOW_ITS_MADE =
  "3D-printed as a one-piece TPU upper and sole with cushioned comfort infill — crisp squared-off continuous lip line, smooth rounded heel counter, V-cut tongue, and a dress-shoe outsole with wavy forefoot grooves, heel block, and micro-texture. Debossed four-dot VORONYZ logo on the sole shank.";

/** T-Rexes — 3D-printed TPU clog/mule. Price lives in one constant for a later flip. */
export const T_REXES_SLUG = "t-rexes";
export const T_REXES_NAME = "T-Rexes";
/**
 * Isolated list price. Leave at 0 until decided — product stays Coming soon /
 * unpurchasable. Set a positive cents value (e.g. 6500 for $65) when ready.
 */
export const T_REXES_PRICE_CENTS = 0;
/** True while price is unset / product is not for sale yet. */
export const T_REXES_COMING_SOON = T_REXES_PRICE_CENTS <= 0;

export const T_REXES_DESCRIPTION =
  "T-Rexes — 3D-printed TPU clog/mule with a sculpted silhouette and durable lattice underfoot, engineered for easy-on wear.";

export const T_REXES_HOW_ITS_MADE =
  "3D-printed in durable TPU with a clog/mule silhouette and lattice underfoot — finished for everyday wear.";

/**
 * Visible Nike-style product name (no “Voronyz” prefix).
 * SEO / JSON-LD / alts still lead with Voronyz; URL slug stays `v3-slides`.
 */
export const RECOVERY_AIR_SLIDES_NAME = "Recovery Air Slides";
/** SEO-facing label: brand + visible product name. */
export const RECOVERY_AIR_SLIDES_SEO_NAME = `Voronyz ${RECOVERY_AIR_SLIDES_NAME}`;

/**
 * Recovery Air Slides listing set — pure eye-level side view first, then vibrant
 * multi-angle showroom renders. The PDP appends the 360 viewer at the end.
 * Never use `V3_SLIDES_DETAIL_LATTICE_IMAGE` as the main/thumbnail — it is full-bleed.
 * Never lead with `.../hero.webp` — that framing reads diagonal vs true `side.webp`.
 */
export const V3_SLIDES_HERO_IMAGE = "/images/showroom/slides/black/side.webp";
/** Distinct second angle (front) — never another copy of the side-view hero. */
export const V3_SLIDES_HOVER_IMAGE = "/images/showroom/slides/black/front.webp";
export const V3_SLIDES_DETAIL_LATTICE_IMAGE =
  "/products/v3-slides/studio-detail-lattice.jpg";
/** Social-only branded hero — never the site main/thumbnail. */
export const V3_SLIDES_HERO_BRANDED_IMAGE =
  "/products/v3-slides/studio-hero-branded.jpg";

export const V3_SLIDES_IMAGES = [
  V3_SLIDES_HERO_IMAGE,
  V3_SLIDES_HOVER_IMAGE,
  "/images/showroom/slides/black/back.webp",
  "/images/showroom/slides/black/top.webp",
  "/images/showroom/slides/black/top-threequarter.webp",
  "/images/showroom/slides/black/rear-threequarter.webp",
  "/images/showroom/slides/black/side_medial.webp",
  "/images/showroom/slides/black/sole.webp",
] as const;

/** Descriptive alts for gallery / OG — keep natural, keyword-aware copy. */
export const V3_SLIDES_IMAGE_ALTS: Record<string, string> = {
  [V3_SLIDES_HERO_IMAGE]:
    "Voronyz Recovery Air Slides — pure side view, toe right, Alien Green & White lattice footwear",
  [V3_SLIDES_HOVER_IMAGE]:
    "Voronyz Recovery Air Slides front view — breathable lattice strap and toe",
  "/images/showroom/slides/black/back.webp":
    "Voronyz Recovery Air Slides heel view — contoured footbed and lattice structure",
  "/images/showroom/slides/black/top.webp":
    "Voronyz Recovery Air Slides top view — breathable lattice strap and contoured footbed",
  "/images/showroom/slides/black/top-threequarter.webp":
    "Voronyz Recovery Air Slides high three-quarter view — lattice slides on studio white",
  "/images/showroom/slides/black/rear-threequarter.webp":
    "Voronyz Recovery Air Slides rear three-quarter view showing the contoured footbed",
  "/images/showroom/slides/black/side_medial.webp":
    "Voronyz Recovery Air Slides medial side view — arch profile, toe right",
  "/images/showroom/slides/black/sole.webp":
    "Voronyz Recovery Air Slides sole view — sawtooth tread, heel left toe right",
  [V3_SLIDES_DETAIL_LATTICE_IMAGE]:
    "Close-up of the Voronyz Recovery Air Slides lattice strap — 3D-printed footwear texture",
};

const SHOWROOM_FRAME_ALT: Record<string, string> = {
  hero: "side view, toe right",
  front: "front view",
  back: "heel view",
  heel: "heel view",
  top: "top view",
  sole: "sole view",
  bottom: "sole view",
  "front_34": "front three-quarter view",
  "rear_34": "rear three-quarter view",
  side_medial: "medial side view, toe right",
  side_lateral: "side view, toe right",
  "top-threequarter": "high three-quarter view",
  "rear-threequarter": "rear three-quarter view",
  "angle-01": "rear three-quarter view",
  "angle-02": "heel view",
  "angle-03": "angled lateral view, toe right",
  "angle-04": "medial side view, toe right",
  "angle-05": "front three-quarter view",
  side: "side view, toe right",
  pair: "pair view",
};

/** Normalize showroom colorway folder so black-keyed alt maps still resolve. */
export function normalizeShowroomColorPath(src: string): string {
  return src.replace(/\/(black|white|green)\//i, "/black/");
}

/**
 * Per-frame gallery alt for showroom footwear shots.
 * Looks up Recovery Air Slides keyed alts (any live colorway), else builds a
 * frame-aware label so color swaps never reuse the hero “side view” alt.
 */
export function footwearShowroomImageAlt(
  src: string,
  productName: string,
): string {
  const normalized = normalizeShowroomColorPath(src);
  if (V3_SLIDES_IMAGE_ALTS[normalized]) return V3_SLIDES_IMAGE_ALTS[normalized];
  if (V3_SLIDES_IMAGE_ALTS[src]) return V3_SLIDES_IMAGE_ALTS[src];
  const frame =
    src
      .split("/")
      .pop()
      ?.replace(/\.(webp|jpe?g|png|gif|avif)$/i, "")
      // Strip cache-bust suffixes like `-v658` / `-v659` so alt maps still resolve.
      ?.replace(/-v\d+$/i, "")
      ?.toLowerCase() || "hero";
  const angle = SHOWROOM_FRAME_ALT[frame] || "studio view";
  return `Voronyz ${productName} — ${angle}`;
}

export const V3_SLIDES_DESCRIPTION =
  "Precision Voronoi lattice underfoot. Breathable upper. Engineered for everyday comfort, durability, and futuristic design.";

export const V3_SLIDES_META_DESCRIPTION =
  "Voronyz Recovery Air Slides — next-generation 3D-printed Voronoi lattice slides with foamed TPU cushioning. Shop at voronyz.com. $50.";

export const V3_SLIDES_HOW_ITS_MADE =
  "Each pair is 3D-printed in foamed TPU AIR — soft underfoot, light on the foot, and engineered for everyday performance.";

/** Fit & comfort strength — Recovery Air Slides FAQ / PDP details accordion. */
export const V3_SLIDES_FIT_COMFORT =
  "The strap is anatomically contoured to wrap the midfoot and clear a high medial instep ridge — secure without pinching or cutting off circulation.";

/** Core footwear catalog — used as an immediate client seed when /api/search is slow or down. */
export type FootwearCatalogItem = {
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  images: string[];
};

/**
 * Display order for All Footwear catalog seed:
 * Recovery Air Slides → Sport Clogs → Dragonflies → Apocalypse Boots → Alien Runners → T-Rexes → Loafers → Gators.
 * Gators stay last in the full catalog (homepage rail omits them).
 * Lattice Insoles were removed from the live catalog.
 */
export const FOOTWEAR_CATALOG: FootwearCatalogItem[] = [
  {
    slug: "v3-slides",
    name: RECOVERY_AIR_SLIDES_NAME,
    description: V3_SLIDES_DESCRIPTION,
    priceCents: RECOVERY_AIR_SLIDES_PRICE_CENTS,
    images: [...V3_SLIDES_IMAGES],
  },
  {
    slug: "slip-ons",
    name: SPORT_CLOGS_NAME,
    description: SLIP_ONS_DESCRIPTION,
    priceCents: SLIP_ONS_PRICE_CENTS,
    images: [...SLIP_ONS_SHOWROOM_IMAGES],
  },
  {
    slug: "dragonfly",
    name: "Dragonflies",
    description: DRAGONFLY_DESCRIPTION,
    priceCents: DRAGONFLY_PRICE_CENTS,
    images: [...DRAGONFLY_SHOWROOM_IMAGES],
  },
  {
    slug: "apocalypse-boots",
    name: "Apocalypse Boots",
    description: APOCALYPSE_BOOTS_DESCRIPTION,
    priceCents: APOCALYPSE_BOOTS_PRICE_CENTS,
    images: [...APOCALYPSE_BOOTS_SHOWROOM_IMAGES],
  },
  {
    slug: "alien-runners",
    name: "Alien Runners",
    description: ALIEN_RUNNERS_DESCRIPTION,
    priceCents: ALIEN_RUNNERS_PRICE_CENTS,
    images: [...ALIEN_RUNNERS_SHOWROOM_IMAGES],
  },
  {
    slug: T_REXES_SLUG,
    name: T_REXES_NAME,
    description: T_REXES_DESCRIPTION,
    priceCents: T_REXES_PRICE_CENTS,
    images: [...T_REXES_SHOWROOM_IMAGES],
  },
  {
    slug: LOAFERS_SLUG,
    name: LOAFERS_NAME,
    description: LOAFERS_DESCRIPTION,
    priceCents: LOAFERS_PRICE_CENTS,
    images: [...LOAFERS_SHOWROOM_IMAGES],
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

/** Sport Clogs variants — live Black / Alien Green / White; Pink + Tan stay hidden (stock 0). */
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

/** Loafers — same size range + colorway options as Sport Clogs / Slip-Ons. */
export const LOAFERS_VARIANTS = [
  { color: "black", sku: "LF-BLK", stock: footwearCatalogStock("black") },
  { color: "grey", sku: "LF-GRY", stock: 0 },
  { color: "white", sku: "LF-WHT", stock: footwearCatalogStock("white") },
  { color: "orange", sku: "LF-ORG", stock: 0 },
  { color: "green", sku: "LF-GRN", stock: footwearCatalogStock("green") },
  { color: "pink", sku: "LF-PNK", stock: footwearCatalogStock("pink") },
  { color: "bisque", sku: "LF-TAN", stock: footwearCatalogStock("bisque") },
] as const;

export const LOAFERS_SIZES = SLIP_ONS_SIZES;
export const LOAFERS_PRIMARY_COLORS = FOOTWEAR_PRIMARY_COLORS;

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
    name: SPORT_CLOGS_NAME,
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
    name: "Dragonflies",
    description: DRAGONFLY_DESCRIPTION,
    priceCents: DRAGONFLY_PRICE_CENTS,
    currency: "usd",
    images: item.images,
    primaryColors: [...FOOTWEAR_PRIMARY_COLORS],
    secondaryColors: ["black", "green", "white"] as string[],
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

/** Apocalypse Boots fallback when the catalog DB is unreachable. */
export function apocalypseBootsCatalogProduct() {
  const now = new Date(0);
  const item = FOOTWEAR_CATALOG.find((entry) => entry.slug === "apocalypse-boots")!;
  return {
    id: "apocalypse-boots",
    slug: "apocalypse-boots",
    name: "Apocalypse Boots",
    description: APOCALYPSE_BOOTS_DESCRIPTION,
    priceCents: APOCALYPSE_BOOTS_PRICE_CENTS,
    currency: "usd",
    images: item.images,
    primaryColors: [...FOOTWEAR_PRIMARY_COLORS],
    secondaryColors: [] as string[],
    sizes: [...FOOTWEAR_LIVE_SIZES],
    variants: FOOTWEAR_LIVE_VARIANTS.map((v) => ({
      id: `AB-${v.skuSuffix}`,
      color: v.color,
      sku: `AB-${v.skuSuffix}`,
      stock: v.stock,
      priceCents: APOCALYPSE_BOOTS_PRICE_CENTS as number | null,
    })),
    createdAt: now,
    updatedAt: now,
  };
}

/** Alien Runners fallback when the catalog DB is unreachable. */
export function alienRunnersCatalogProduct() {
  const now = new Date(0);
  const item = FOOTWEAR_CATALOG.find((entry) => entry.slug === "alien-runners")!;
  return {
    id: "alien-runners",
    slug: "alien-runners",
    name: "Alien Runners",
    description: ALIEN_RUNNERS_DESCRIPTION,
    priceCents: ALIEN_RUNNERS_PRICE_CENTS,
    currency: "usd",
    images: item.images,
    primaryColors: [...FOOTWEAR_PRIMARY_COLORS],
    secondaryColors: [] as string[],
    sizes: [...FOOTWEAR_LIVE_SIZES],
    variants: FOOTWEAR_LIVE_VARIANTS.map((v) => ({
      id: `AR-${v.skuSuffix}`,
      color: v.color,
      sku: `AR-${v.skuSuffix}`,
      stock: v.stock,
      priceCents: ALIEN_RUNNERS_PRICE_CENTS as number | null,
    })),
    createdAt: now,
    updatedAt: now,
  };
}

/** T-Rexes fallback — Coming soon / unpurchasable until T_REXES_PRICE_CENTS is set. */
export function tRexesCatalogProduct() {
  const now = new Date(0);
  const item = FOOTWEAR_CATALOG.find((entry) => entry.slug === T_REXES_SLUG)!;
  return {
    id: T_REXES_SLUG,
    slug: T_REXES_SLUG,
    name: T_REXES_NAME,
    description: T_REXES_DESCRIPTION,
    priceCents: T_REXES_PRICE_CENTS,
    currency: "usd",
    images: item.images,
    primaryColors: [...FOOTWEAR_PRIMARY_COLORS],
    secondaryColors: [] as string[],
    sizes: [...FOOTWEAR_LIVE_SIZES],
    variants: FOOTWEAR_LIVE_VARIANTS.map((v) => ({
      id: `TX-${v.skuSuffix}`,
      color: v.color,
      sku: `TX-${v.skuSuffix}`,
      stock: T_REXES_COMING_SOON ? 0 : footwearCatalogStock(v.color),
      priceCents: (T_REXES_PRICE_CENTS || null) as number | null,
    })),
    createdAt: now,
    updatedAt: now,
  };
}

/** Loafers fallback when the catalog DB is unreachable. */
export function loafersCatalogProduct() {
  const now = new Date(0);
  const item = FOOTWEAR_CATALOG.find((entry) => entry.slug === LOAFERS_SLUG)!;
  return {
    id: LOAFERS_SLUG,
    slug: LOAFERS_SLUG,
    name: LOAFERS_NAME,
    description: LOAFERS_DESCRIPTION,
    priceCents: LOAFERS_PRICE_CENTS,
    currency: "usd",
    images: item.images,
    primaryColors: [...LOAFERS_PRIMARY_COLORS],
    secondaryColors: [] as string[],
    sizes: [...LOAFERS_SIZES],
    variants: LOAFERS_VARIANTS.map((v) => ({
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

/** Block checkout / cart payment when Coming-soon T-Rexes are still in the cart. */
export function assertNoComingSoonTRexesInCart(
  items: ReadonlyArray<{ productSlug?: string | null }>,
): { ok: true } | { ok: false; message: string } {
  if (!T_REXES_COMING_SOON) return { ok: true };
  const has = items.some(
    (item) => (item.productSlug || "").toLowerCase() === T_REXES_SLUG,
  );
  if (!has) return { ok: true };
  return {
    ok: false,
    message: `${T_REXES_NAME} are coming soon. Remove them from your cart to continue.`,
  };
}
