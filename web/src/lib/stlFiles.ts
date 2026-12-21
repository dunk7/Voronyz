import { catalogSeedListedAt } from "@/lib/newListing";
import type { AccessoryListProduct } from "@/lib/filament";
import type { Spin360Config } from "@/lib/spin360";

export const STL_FILES_SLUG = "super-high-tech-stl";
export const STL_FILES_NAME = "Voronyz STL";
/** Each shoe file is $1. Buying another shoe is another dollar. */
export const STL_FILES_PRICE_CENTS = 100;

/**
 * CAD wireframe art leads — reads as an STL file, not a product photo.
 * cover-slip-on.jpg is the approved open-back Slip On mesh (not Dragonfly).
 */
export const STL_FILES_THUMBNAIL_URL = "/products/stl-files/cover-slip-on.jpg";
export const STL_FILES_ALT_IMAGE_URL = "/products/stl-files/alt.jpg";

/** Fallback gallery when no shoe is selected yet. */
export const STL_FILES_IMAGES = [
  STL_FILES_THUMBNAIL_URL,
  STL_FILES_ALT_IMAGE_URL,
] as const;

export const STL_FILES_DESCRIPTION_SHORT =
  "Printable footwear STL files for Voronyz shoes. Pick a shoe — each file is $1.";

export const STL_FILES_DESCRIPTION =
  "3D printed shoes STL files from Voronyz. Choose the shoe you want to print — Recovery Air Slides, Slip-Ons, Dragonflies, Apocalypse Boots, or Alien Runners. Each printable footwear STL file is $1 after checkout. Slice it and print lattice-engineered TPU footwear.";

export const STL_FILES_HOW_ITS_MADE =
  "One listing for every Voronyz shoe file. Select the shoe, pay $1 for that 3D printed shoes STL, then download it after checkout.";

/** Homepage Engineering blurb — why we sell files at $1. */
export const STL_FILES_WHY_ONE_DOLLAR =
  "Most footwear brands lock their engineering away. We'd rather open the files, learn in public, and let anyone with a printer test real TPU lattice shoes for a buck. More builders printing means better 3D printed footwear for everyone.";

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
    name: "Slip-Ons",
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

/** Per-shoe PDP gallery media — swaps when the flavor/shoe selector changes. */
export const STL_SHOE_MEDIA: Record<StlShoeId, StlShoeMedia> = {
  "v3-slides": {
    images: [
      "/products/stl-files/slides/01_hero.jpg",
      "/products/stl-files/slides/02_side.jpg",
      "/products/stl-files/slides/03_top.jpg",
      "/products/stl-files/slides/04_front.jpg",
      "/products/stl-files/slides/05_back.jpg",
      "/products/stl-files/slides/06_sole.jpg",
      "/products/stl-files/slides/07_detail_lattice.jpg",
      "/products/stl-files/slides/08_pair.jpg",
    ],
    // Keep the 360° spin video only — do not also append an interactive spin360
    // viewer (that duplicated the end of the Recovery Air Slides gallery).
    videos: [
      {
        src: "/products/stl-files/slides/voronyz_slide_360_1x1.mp4",
        poster: "/products/stl-files/slides/01_hero.jpg",
      },
    ],
  },
  "slip-ons": {
    images: [
      "/products/stl-files/slip-ons/01_hero.jpg",
      "/products/stl-files/slip-ons/02_side_lateral.jpg",
      "/products/stl-files/slip-ons/03_side_medial.jpg",
      "/products/stl-files/slip-ons/04_pair_staggered.jpg",
      "/products/stl-files/slip-ons/05_pair_top.jpg",
      "/products/stl-files/slip-ons/06_rear_threequarter.jpg",
      "/products/stl-files/slip-ons/07_front.jpg",
      "/products/stl-files/slip-ons/08_sole.jpg",
      "/products/stl-files/slip-ons/09_detail.jpg",
      "/products/stl-files/slip-ons/slipon_3density_exterior_views.png",
      "/products/stl-files/slip-ons/slipon_3density_side_cutaway.png",
    ],
    videos: [
      {
        src: "/products/stl-files/slip-ons/C1150.mp4",
        poster: "/products/stl-files/slip-ons/01_hero.jpg",
      },
    ],
  },
  dragonfly: {
    images: [
      "/products/stl-files/dragonflies/01_hero.jpg",
      "/products/stl-files/dragonflies/02_side_lateral.jpg",
      "/products/stl-files/dragonflies/03_side_medial.jpg",
      "/products/stl-files/dragonflies/04_pair_staggered.jpg",
      "/products/stl-files/dragonflies/05_pair_top.jpg",
      "/products/stl-files/dragonflies/06_rear_threequarter.jpg",
      "/products/stl-files/dragonflies/07_front.jpg",
      "/products/stl-files/dragonflies/08_sole.jpg",
      "/products/stl-files/dragonflies/09_detail.jpg",
    ],
  },
  "apocalypse-boots": {
    images: [
      "/products/stl-files/apocalypse-boots/01_hero.png",
      "/products/stl-files/apocalypse-boots/02_side_lateral.png",
      "/products/stl-files/apocalypse-boots/03_side_medial.png",
      "/products/stl-files/apocalypse-boots/04_pair_staggered.png",
      "/products/stl-files/apocalypse-boots/05_pair_top.png",
      "/products/stl-files/apocalypse-boots/06_rear_threequarter.png",
    ],
    videos: [
      {
        src: "/products/stl-files/apocalypse-boots/RA-1_11_R_boot_timelapse_720p.mp4",
        poster: "/products/stl-files/apocalypse-boots/01_hero.png",
      },
    ],
  },
  "alien-runners": {
    images: [
      "/products/stl-files/alien-runners/ak40_views_R.png",
      "/products/stl-files/alien-runners/ak40_density_side_profile.png",
    ],
  },
};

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

/** Legacy cart / Stripe labels that still resolve to Recovery Air Slides. */
const STL_SHOE_NAME_ALIASES: Record<string, string> = {
  slides: "v3-slides",
  "v3 slides": "v3-slides",
  "recovery air slides": "v3-slides",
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
  const hero =
    STL_SHOE_MEDIA["v3-slides"]?.images[0] ?? STL_FILES_THUMBNAIL_URL;
  return {
    id: `catalog-${STL_FILES_SLUG}`,
    slug: STL_FILES_SLUG,
    name: STL_FILES_NAME,
    description: STL_FILES_DESCRIPTION_SHORT,
    priceCents: STL_FILES_PRICE_CENTS,
    currency: "usd",
    images: [hero, STL_FILES_THUMBNAIL_URL, STL_FILES_ALT_IMAGE_URL],
    thumbnail: hero,
    createdAt: listedAt,
    updatedAt: listedAt,
  };
}

/** In-memory listing when the catalog DB is unreachable. */
export function stlFilesCatalogProduct() {
  const listedAt = new Date(catalogSeedListedAt(STL_FILES_SLUG));
  const hero =
    STL_SHOE_MEDIA["v3-slides"]?.images[0] ?? STL_FILES_THUMBNAIL_URL;
  return {
    id: `catalog-${STL_FILES_SLUG}`,
    slug: STL_FILES_SLUG,
    name: STL_FILES_NAME,
    description: STL_FILES_DESCRIPTION_SHORT,
    priceCents: STL_FILES_PRICE_CENTS,
    currency: "usd",
    images: [hero, STL_FILES_THUMBNAIL_URL, STL_FILES_ALT_IMAGE_URL],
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
