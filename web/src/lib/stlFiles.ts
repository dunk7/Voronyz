import { catalogSeedListedAt } from "@/lib/newListing";
import type { AccessoryListProduct } from "@/lib/filament";
import type { Spin360Config } from "@/lib/spin360";

export const STL_FILES_SLUG = "super-high-tech-stl";
/** Visible storefront name — Blueprints are raw 3D geometry only. */
export const STL_FILES_NAME = "Blueprints";
/** Each shoe file is $1. Buying another shoe is another dollar. */
export const STL_FILES_PRICE_CENTS = 100;

/**
 * Full-color showroom studio renders — same locked camera as All Footwear.
 * Never use the old grayscale /products/stl-files/textured/* previews.
 * Recovery Air Slides use pure eye-level `side.webp` (not diagonal hero).
 * Gators stay excluded from this Blueprints listing.
 */
export const STL_FILES_THUMBNAIL_URL =
  "/images/showroom/slides/black/side.webp";
export const STL_FILES_ALT_IMAGE_URL =
  "/images/showroom/slip-ons/black/hero-v659.webp";

/** Fallback gallery when no shoe is selected yet. */
export const STL_FILES_IMAGES = [
  STL_FILES_THUMBNAIL_URL,
  STL_FILES_ALT_IMAGE_URL,
] as const;

export const STL_FILES_DESCRIPTION_SHORT =
  "Raw 3D geometry files for makers — $1 each. Finished Voronyz footwear is engineered separately.";

export const STL_FILES_DESCRIPTION =
  "Blueprints are raw 3D geometry files only — Recovery Air Slides, Sport Clogs, Dragonflies, Apocalypse Boots, and Alien Runners. Finished Voronyz footwear is engineered with proprietary multi-density slicer profiles and foaming AIR TPU. Each Blueprint is $1 after checkout.";

export const STL_FILES_HOW_ITS_MADE =
  "Select a model, pay $1, download the Blueprint after checkout. Slice and print in TPU 90A — these are raw geometry files, not factory-tuned print profiles.";

/** Why Blueprints stay $1 — and why they sit apart from finished footwear. */
export const STL_FILES_WHY_ONE_DOLLAR =
  "Blueprints are raw 3D geometry only. Finished Voronyz footwear uses proprietary multi-density slicer profiles and foaming AIR TPU.";

export type StlShoeMedia = {
  images: string[];
  videos?: Array<{ src: string; poster?: string }>;
  spin360?: Spin360Config;
};

/**
 * Five purchasable shoe files at $1 each.
 * Visible `name` is Nike-style (no "Voronyz" prefix) and must match cart
 * `variantName` so /checkout/success can resolve the download button.
 * Gators are intentionally excluded.
 */
export const STL_SHOE_FILES = [
  {
    id: "v3-slides",
    name: "Recovery Air Slides",
    file: "slides/voronyz-slides.zip" as string | null,
  },
  {
    id: "slip-ons",
    name: "Sport Clogs",
    file: "slip-on/voronyz-slip-ons.zip" as string | null,
  },
  {
    id: "dragonfly",
    name: "Dragonflies",
    file: "dragonfly/voronyz-dragonflies.zip" as string | null,
  },
  {
    id: "apocalypse-boots",
    name: "Apocalypse Boots",
    file: "apocalypse-boots/voronyz-apocalypse-boots.zip" as string | null,
  },
  {
    id: "alien-runners",
    name: "Alien Runners",
    file: "alien-runners/voronyz-alien-runners.zip" as string | null,
  },
] as const;

export type StlShoeId = (typeof STL_SHOE_FILES)[number]["id"];

/**
 * Per-shoe full-color studio side renders (heel-left / toe-right).
 * Match All Footwear locked cameras — Black lead, then Alien Green + White.
 * Alien Runners + Sport Clogs use current-mesh deep Black showroom heroes
 * (never the washed-grey /products/stl-files/textured/* stubs).
 */
const STL_TEXTURED = {
  "v3-slides": "/images/showroom/slides/black/side.webp",
  "slip-ons": "/images/showroom/slip-ons/black/hero-v659.webp",
  dragonfly: "/images/showroom/dragonflies/black/side_lateral.webp",
  "apocalypse-boots": "/images/showroom/apocalypse-boots/black/side_lateral-v730.webp",
  "alien-runners": "/images/showroom/alien-runners/black/side_lateral-v730.webp",
} as const satisfies Record<StlShoeId, string>;

const STL_TEXTURED_GREEN = {
  "v3-slides": "/images/showroom/slides/green/side.webp",
  "slip-ons": "/images/showroom/slip-ons/green/hero-v659.webp",
  dragonfly: "/images/showroom/dragonflies/green/side_lateral.webp",
  "apocalypse-boots": "/images/showroom/apocalypse-boots/green/side_lateral-v730.webp",
  "alien-runners": "/images/showroom/alien-runners/green/side_lateral-v730.webp",
} as const satisfies Record<StlShoeId, string>;

const STL_TEXTURED_WHITE = {
  "v3-slides": "/images/showroom/slides/white/side.webp",
  "slip-ons": "/images/showroom/slip-ons/white/hero-v659.webp",
  dragonfly: "/images/showroom/dragonflies/white/side_lateral.webp",
  "apocalypse-boots": "/images/showroom/apocalypse-boots/white/side_lateral-v730.webp",
  "alien-runners": "/images/showroom/alien-runners/white/side_lateral-v730.webp",
} as const satisfies Record<StlShoeId, string>;

/** Per-shoe PDP gallery media — swaps when the flavor/shoe selector changes. */
export const STL_SHOE_MEDIA: Record<StlShoeId, StlShoeMedia> = {
  "v3-slides": {
    images: [
      STL_TEXTURED["v3-slides"],
      STL_TEXTURED_GREEN["v3-slides"],
      STL_TEXTURED_WHITE["v3-slides"],
    ],
    videos: [
      {
        src: "/products/stl-files/slides/voronyz_slide_360_1x1.mp4",
        poster: STL_TEXTURED["v3-slides"],
      },
    ],
  },
  "slip-ons": {
    images: [
      STL_TEXTURED["slip-ons"],
      STL_TEXTURED_GREEN["slip-ons"],
      STL_TEXTURED_WHITE["slip-ons"],
    ],
    videos: [
      {
        src: "/products/stl-files/slip-ons/C1150.mp4",
        poster: STL_TEXTURED["slip-ons"],
      },
    ],
  },
  dragonfly: {
    images: [
      STL_TEXTURED.dragonfly,
      STL_TEXTURED_GREEN.dragonfly,
      STL_TEXTURED_WHITE.dragonfly,
    ],
  },
  "apocalypse-boots": {
    images: [
      STL_TEXTURED["apocalypse-boots"],
      STL_TEXTURED_GREEN["apocalypse-boots"],
      STL_TEXTURED_WHITE["apocalypse-boots"],
    ],
  },
  "alien-runners": {
    images: [
      STL_TEXTURED["alien-runners"],
      STL_TEXTURED_GREEN["alien-runners"],
      STL_TEXTURED_WHITE["alien-runners"],
    ],
  },
};

/** Cover path for MakerWorld-style cards / homepage portal. */
export function stlShoeCover(shoeId: StlShoeId | string): string {
  const key = shoeId as StlShoeId;
  return STL_TEXTURED[key] ?? STL_FILES_THUMBNAIL_URL;
}

/** colorImages map for PdpGalleryBuyBox — keys are shoe ids (flavor values). */
export function stlFilesColorImages(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const shoe of STL_SHOE_FILES) {
    out[shoe.id] = [...(STL_SHOE_MEDIA[shoe.id]?.images ?? [])];
  }
  return out;
}

export function stlShoeMedia(shoeId: string | null | undefined): StlShoeMedia | null {
  const shoe = stlShoeById(shoeId);
  if (!shoe) return null;
  return STL_SHOE_MEDIA[shoe.id] ?? null;
}

export function stlShoeHasFile(
  shoe: (typeof STL_SHOE_FILES)[number] | null | undefined
): boolean {
  return Boolean(shoe?.file);
}

export function stlShoeById(id: string | null | undefined) {
  const key = (id || "").trim().toLowerCase();
  return STL_SHOE_FILES.find((shoe) => shoe.id === key) ?? null;
}

/** Legacy cart / Stripe labels that still resolve to a shoe file. */
const STL_SHOE_NAME_ALIASES: Record<string, string> = {
  slides: "v3-slides",
  "v3 slides": "v3-slides",
  "recovery air slides": "v3-slides",
  "slip-ons": "slip-ons",
  "slip ons": "slip-ons",
  "slip-on": "slip-ons",
  "slip on": "slip-ons",
};

export function stlShoeByName(name: string | null | undefined) {
  const key = (name || "").trim().toLowerCase();
  if (!key) return null;
  const aliasedId = STL_SHOE_NAME_ALIASES[key];
  if (aliasedId) {
    return STL_SHOE_FILES.find((shoe) => shoe.id === aliasedId) ?? null;
  }
  return STL_SHOE_FILES.find((shoe) => shoe.name.toLowerCase() === key) ?? null;
}

/** Resolve a cart/Stripe line to a shoe (id, name, or color token). */
export function stlShoeFromPurchaseLine(line: {
  productSlug?: string | null;
  name?: string | null;
  productName?: string | null;
  variantName?: string | null;
  color?: string | null;
}) {
  return (
    stlShoeById(line.color) ??
    stlShoeByName(line.variantName) ??
    stlShoeByName(line.name) ??
    stlShoeById(line.name) ??
    null
  );
}

/** Shoes the buyer actually paid for in this Checkout session. */
export function purchasedStlShoes(
  lines: Array<{
    productSlug?: string | null;
    name?: string | null;
    productName?: string | null;
    variantName?: string | null;
    color?: string | null;
  }>
) {
  const shoes = lines
    .map((line) => stlShoeFromPurchaseLine(line))
    .filter((shoe): shoe is (typeof STL_SHOE_FILES)[number] => Boolean(shoe));
  const byId = new Map(shoes.map((shoe) => [shoe.id, shoe]));
  return [...byId.values()];
}

export function orderPurchasedRequestedShoe(
  lines: Array<{
    productSlug?: string | null;
    name?: string | null;
    productName?: string | null;
    variantName?: string | null;
    color?: string | null;
  }>,
  requestedShoeId: string | null | undefined
): boolean {
  const requested = stlShoeById(requestedShoeId) ?? stlShoeByName(requestedShoeId);
  if (!requested) return false;
  return purchasedStlShoes(lines).some((shoe) => shoe.id === requested.id);
}

/** One Size stand-in — the buy UI hides size and uses the shoe filter instead. */
export const STL_FILES_SIZES = ["Download"] as const;
export const STL_FILES_PRIMARY_COLORS = STL_SHOE_FILES.map((shoe) => shoe.id);

/** All five shoes are in stock at $1. */
export const STL_FILES_VARIANTS = STL_SHOE_FILES.map((shoe) => ({
  color: shoe.id,
  sku: `STL-${shoe.id.toUpperCase()}`,
  stock: stlShoeHasFile(shoe) ? 9999 : 0,
  priceCents: STL_FILES_PRICE_CENTS,
}));

export function isDigitalProductSlug(slug: string | null | undefined): boolean {
  return (slug || "").trim().toLowerCase() === STL_FILES_SLUG;
}

export function orderIncludesStlDownload(
  lines: Array<{
    productSlug?: string | null;
    name?: string | null;
    productName?: string | null;
  }>
): boolean {
  return lines.some((line) => {
    if (isDigitalProductSlug(line.productSlug)) return true;
    const label = `${line.productName || ""} ${line.name || ""}`.trim().toLowerCase();
    if (!label) return false;
    if (label.includes(STL_FILES_NAME.toLowerCase())) return true;
    if (label.includes("slip on stl") || label.includes("slip-on stl")) return true;
    if (label.includes("voronyz stl")) return true;
    return label.includes(STL_FILES_SLUG);
  });
}

export function getStlFilesCatalogProduct(): AccessoryListProduct {
  const listedAt = catalogSeedListedAt(STL_FILES_SLUG);
  return {
    id: `catalog-${STL_FILES_SLUG}`,
    slug: STL_FILES_SLUG,
    name: STL_FILES_NAME,
    description: STL_FILES_DESCRIPTION_SHORT,
    priceCents: STL_FILES_PRICE_CENTS,
    currency: "usd",
    images: [STL_FILES_THUMBNAIL_URL, STL_FILES_ALT_IMAGE_URL],
    thumbnail: STL_FILES_THUMBNAIL_URL,
    createdAt: listedAt,
    updatedAt: listedAt,
  };
}

/** In-memory listing when the catalog DB is unreachable. */
export function stlFilesCatalogProduct() {
  const listedAt = new Date(catalogSeedListedAt(STL_FILES_SLUG));
  return {
    id: `catalog-${STL_FILES_SLUG}`,
    slug: STL_FILES_SLUG,
    name: STL_FILES_NAME,
    description: STL_FILES_DESCRIPTION_SHORT,
    priceCents: STL_FILES_PRICE_CENTS,
    currency: "usd",
    images: [STL_FILES_THUMBNAIL_URL, STL_FILES_ALT_IMAGE_URL],
    primaryColors: [...STL_FILES_PRIMARY_COLORS],
    secondaryColors: [] as string[],
    sizes: [...STL_FILES_SIZES],
    variants: STL_FILES_VARIANTS.map((v) => ({
      id: v.sku,
      color: v.color,
      sku: v.sku,
      stock: v.stock,
      priceCents: v.priceCents,
    })),
    createdAt: listedAt,
    updatedAt: listedAt,
  };
}
