/**
 * Flagship Showroom catalog — footwear shelves + apparel rack.
 * Visible names stay Nike-style (no "Voronyz" prefix). SEO/alts still brand.
 * Shelf / turntable assets are transparent PNG/WebP cutouts under /images/showroom/.
 * Wearable colorways (Black / White / Alien Green) each have their own cutout set.
 * Default Black cutouts face uniformly right — no CSS horizontal flip.
 */

import {
  RECOVERY_AIR_SLIDES_NAME,
  SLIP_ONS_PRICE_CENTS,
  DRAGONFLY_PRICE_CENTS,
} from "@/lib/footwear";
import { FOOTWEAR_PRIMARY_COLORS } from "@/lib/footwearColors";
import {
  APPAREL_CATALOG,
  apparelPriceCentsForSelection,
  getApparelImagesForColor,
} from "@/lib/apparel";
import { STL_FILES_SLUG, STL_FILES_PRICE_CENTS } from "@/lib/stlFiles";

export type ShowroomMode = "footwear" | "apparel";

export type ShowroomFootwearKind = "wearable" | "stl";

export type ShowroomFootwearItem = {
  id: string;
  kind: ShowroomFootwearKind;
  /** Cart product slug (wearable PDP or STL listing). */
  productSlug: string;
  /** STL flavor id when kind === "stl". */
  stlShoeId?: string;
  name: string;
  series: string;
  description: string;
  priceCents: number;
  heroImage: string;
  /** Multi-angle transparent cutouts for drag turntable (default / black). */
  angles: string[];
  /**
   * Per-colorway transparent PNG frame sets. Switching Black / White / Alien Green
   * swaps this entire set immediately (no client-side recolor).
   */
  anglesByColor?: Partial<Record<string, string[]>>;
  /** Live colorways only — Black / Alien Green / White. */
  colors: readonly string[];
  /**
   * Legacy client-side recolor flag. Prefer anglesByColor cutouts; keep false when
   * real per-colorway PNGs exist.
   */
  supportsRecolor: boolean;
  alt: string;
  /**
   * Horizontally mirror the showroom hero so the toe points right.
   * Unused when Black cutouts already face right.
   */
  mirrorX?: boolean;
};

export type ShowroomApparelItem = {
  id: string;
  productSlug: string;
  name: string;
  description: string;
  priceCents: number;
  colors: readonly string[];
  sizes: readonly string[];
  imageForColor: (color: string) => string;
  alt: string;
};

/** One hanging colorway on the Hand Rail Pro gallery. */
export type ShowroomApparelRailPiece = {
  id: string;
  productSlug: string;
  name: string;
  description: string;
  color: string;
  priceCents: number;
  colors: readonly string[];
  sizes: readonly string[];
  frontImage: string;
  backImage: string;
  alt: string;
};

/** Inspect overlay size pills — matches Hand Rail Pro reference. */
export const HAND_RAIL_SIZES = ["S", "M", "L", "XL"] as const;

/** Right-facing Black studio cutouts (1200², real Voronyz lattice textures). */
const BLACK_CUTOUTS = {
  "recovery-air-slides": "/images/showroom/cutouts/recovery-air-slides.webp",
  "slip-ons": "/images/showroom/cutouts/slip-ons.webp",
  dragonflies: "/images/showroom/cutouts/dragonflies.webp",
  "apocalypse-boots": "/images/showroom/cutouts/apocalypse-boots.webp",
  "alien-runners": "/images/showroom/cutouts/alien-runners.webp",
} as const;

const SLIDES_FILES = [
  "hero.webp",
  "side.webp",
  "front.webp",
  "back.webp",
  "top.webp",
  "rear-threequarter.webp",
  "top-threequarter.webp",
] as const;

const SLIP_ONS_FILES = [
  "hero.webp",
  "angle-01.webp",
  "angle-02.webp",
  "angle-03.webp",
  "angle-04.webp",
  "angle-05.webp",
] as const;

const DRAGONFLIES_FILES = [
  "hero.webp",
  "angle-01.webp",
  "angle-02.webp",
  "angle-03.webp",
  "angle-04.webp",
  "angle-05.webp",
] as const;

function colorwaySet(
  folder: string,
  files: readonly string[],
  color: string
): string[] {
  return files.map((file) => `/images/showroom/${folder}/${color}/${file}`);
}

function wearableColorways(folder: string, files: readonly string[]) {
  return {
    black: colorwaySet(folder, files, "black"),
    white: colorwaySet(folder, files, "white"),
    green: colorwaySet(folder, files, "green"),
  } as const;
}

const SLIDES_BY_COLOR = {
  ...wearableColorways("slides", SLIDES_FILES),
  // Black default = new right-facing textured cutout (no CSS flip).
  black: [BLACK_CUTOUTS["recovery-air-slides"]] as string[],
};

const SLIP_ONS_BY_COLOR = {
  ...wearableColorways("slip-ons", SLIP_ONS_FILES),
  black: [BLACK_CUTOUTS["slip-ons"]] as string[],
};

const DRAGONFLIES_BY_COLOR = {
  ...wearableColorways("dragonflies", DRAGONFLIES_FILES),
  black: [BLACK_CUTOUTS.dragonflies] as string[],
};

const BOOTS_CUTOUTS = [BLACK_CUTOUTS["apocalypse-boots"]];

/** Outer side profile — right-facing textured cutout. */
const ALIEN_SIDE = BLACK_CUTOUTS["alien-runners"];

const APPAREL_CUTOUTS: Record<string, Record<string, string>> = {
  "voronyz-oversized-tee": {
    black: "/images/showroom/apparel/tee-black.webp",
    white: "/images/showroom/apparel/tee-white.webp",
    grey: "/images/showroom/apparel/tee-grey.webp",
  },
  "voronyz-core-hoodie": {
    black: "/images/showroom/apparel/hoodie-black.webp",
    white: "/images/showroom/apparel/hoodie-white.webp",
    grey: "/images/showroom/apparel/hoodie-grey.webp",
  },
};

export const SHOWROOM_FOOTWEAR: ShowroomFootwearItem[] = [
  {
    id: "recovery-air-slides",
    kind: "wearable",
    productSlug: "v3-slides",
    name: RECOVERY_AIR_SLIDES_NAME,
    series: "01",
    description: "One-piece lattice. Soft underfoot. Built as a single print.",
    priceCents: 7500,
    heroImage: SLIDES_BY_COLOR.black[0],
    angles: [...SLIDES_BY_COLOR.black],
    anglesByColor: { ...SLIDES_BY_COLOR },
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: false,
    alt: "Voronyz Recovery Air Slides — 3D-printed lattice footwear",
  },
  {
    id: "slip-ons",
    kind: "wearable",
    productSlug: "slip-ons",
    name: "Slip-Ons",
    series: "02",
    description: "Easy-on silhouette. Flexible lattice sole. Zero fuss.",
    priceCents: SLIP_ONS_PRICE_CENTS,
    heroImage: SLIP_ONS_BY_COLOR.black[0],
    angles: [...SLIP_ONS_BY_COLOR.black],
    anglesByColor: { ...SLIP_ONS_BY_COLOR },
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: false,
    alt: "Voronyz Slip-Ons — 3D-printed lattice slip-ons",
  },
  {
    id: "dragonfly",
    kind: "wearable",
    productSlug: "dragonfly",
    name: "Dragonflies",
    series: "03",
    description: "Light on the foot. Lattice cushioning. Interchangeable laces.",
    priceCents: DRAGONFLY_PRICE_CENTS,
    heroImage: DRAGONFLIES_BY_COLOR.black[0],
    angles: [...DRAGONFLIES_BY_COLOR.black],
    anglesByColor: { ...DRAGONFLIES_BY_COLOR },
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: false,
    alt: "Voronyz Dragonflies — 3D-printed lattice sneakers",
  },
  {
    id: "apocalypse-boots",
    kind: "stl",
    productSlug: STL_FILES_SLUG,
    stlShoeId: "apocalypse-boots",
    name: "Apocalypse Boots",
    series: "04",
    description: "Scale-textured boot geometry. Printable STL — one dollar.",
    priceCents: STL_FILES_PRICE_CENTS,
    heroImage: BOOTS_CUTOUTS[0],
    angles: [...BOOTS_CUTOUTS],
    colors: ["black"],
    supportsRecolor: false,
    alt: "Voronyz Apocalypse Boots — printable 3D footwear STL",
  },
  {
    id: "alien-runners",
    kind: "stl",
    productSlug: STL_FILES_SLUG,
    stlShoeId: "alien-runners",
    name: "Alien Runners",
    series: "05",
    description: "Smooth clog form. Outer side profile. Printable STL — one dollar.",
    priceCents: STL_FILES_PRICE_CENTS,
    heroImage: ALIEN_SIDE,
    angles: [ALIEN_SIDE],
    colors: ["black"],
    supportsRecolor: false,
    alt: "Voronyz Alien Runners — printable 3D footwear STL side profile",
  },
];

/** Resolve the transparent cutout frame set for a footwear colorway. */
export function showroomAnglesForColor(
  item: ShowroomFootwearItem,
  color?: string | null
): string[] {
  const key = (color || "black").trim().toLowerCase() || "black";
  const byColor = item.anglesByColor;
  if (byColor) {
    if (byColor[key]?.length) return byColor[key]!;
    if (byColor.black?.length) return byColor.black;
  }
  return item.angles;
}

/** Hero / shelf cutout for the active colorway. */
export function showroomHeroForColor(
  item: ShowroomFootwearItem,
  color?: string | null
): string {
  return showroomAnglesForColor(item, color)[0] ?? item.heroImage;
}

function apparelDisplayName(slug: string, fallback: string) {
  if (slug === "voronyz-oversized-tee") return "Heavyweight Tee";
  if (slug === "voronyz-core-hoodie") return "Heavyweight Hoodie";
  return fallback.replace(/^Voronyz\s+/i, "");
}

function normalizeApparelColorKey(color: string) {
  const raw = color.trim().toLowerCase();
  return raw === "gray" ? "grey" : raw;
}

/** Apparel rack — transparent garment cutouts, names without a leading brand prefix. */
export const SHOWROOM_APPAREL: ShowroomApparelItem[] = APPAREL_CATALOG.map((item) => {
  const displayName = apparelDisplayName(item.slug, item.name);
  const cutouts = APPAREL_CUTOUTS[item.slug] ?? {};

  return {
    id: item.slug,
    productSlug: item.slug,
    name: displayName,
    description: item.description,
    priceCents: item.priceCents,
    colors: item.colors,
    sizes: item.sizes,
    imageForColor: (color: string) => {
      const key = normalizeApparelColorKey(color);
      return cutouts[key] ?? cutouts.black ?? item.image;
    },
    alt: `Voronyz ${displayName}`,
  };
});

/**
 * Hand Rail Pro gallery — every tee & hoodie colorway hangs as its own piece
 * (Black / White / Grey), using showroom cutouts + catalog back prints.
 */
export const SHOWROOM_APPAREL_RAIL: ShowroomApparelRailPiece[] =
  APPAREL_CATALOG.flatMap((item) => {
    const displayName = apparelDisplayName(item.slug, item.name);
    const cutouts = APPAREL_CUTOUTS[item.slug] ?? {};
    const railSizes = HAND_RAIL_SIZES.filter((size) => item.sizes.includes(size));

    return item.colors.map((color) => {
      const key = normalizeApparelColorKey(color);
      const gallery = getApparelImagesForColor(item, key);
      const frontImage = cutouts[key] ?? cutouts.black ?? gallery[0] ?? item.image;
      const backImage =
        gallery.find((src) => /back/i.test(src)) ?? gallery[1] ?? gallery[0] ?? frontImage;
      const priceCents = apparelPriceCentsForSelection(item, {
        size: "M",
        color: key,
      });

      return {
        id: `${item.slug}-${key}`,
        productSlug: item.slug,
        name: displayName,
        description: item.description,
        color: key,
        priceCents,
        colors: item.colors.map(normalizeApparelColorKey),
        sizes: railSizes.length > 0 ? railSizes : [...HAND_RAIL_SIZES],
        frontImage,
        backImage,
        alt: `Voronyz ${displayName} — ${key}`,
      };
    });
  });

export function showroomFootwearById(id: string | null | undefined) {
  if (!id) return null;
  return SHOWROOM_FOOTWEAR.find((item) => item.id === id) ?? null;
}

export function showroomApparelById(id: string | null | undefined) {
  if (!id) return null;
  return SHOWROOM_APPAREL.find((item) => item.id === id) ?? null;
}

export function showroomApparelRailById(id: string | null | undefined) {
  if (!id) return null;
  return SHOWROOM_APPAREL_RAIL.find((item) => item.id === id) ?? null;
}

export function showroomApparelRailIndex(id: string | null | undefined) {
  if (!id) return -1;
  return SHOWROOM_APPAREL_RAIL.findIndex((item) => item.id === id);
}

/** Swap to another colorway of the same product on the rail. */
export function showroomApparelRailSibling(
  piece: ShowroomApparelRailPiece,
  color: string,
) {
  const key = normalizeApparelColorKey(color);
  return (
    SHOWROOM_APPAREL_RAIL.find(
      (item) => item.productSlug === piece.productSlug && item.color === key,
    ) ?? piece
  );
}

export function showroomHasApparel() {
  return SHOWROOM_APPAREL_RAIL.length > 0 || SHOWROOM_APPAREL.length > 0;
}

/** Shelf index → focus panel docks on the opposite side (alternating L/R). */
export function showroomFocusSide(index: number): "left" | "right" {
  return index % 2 === 0 ? "right" : "left";
}

/** Direct PDP href for a showroom shoe (STL flavors deep-link via ?primary=). */
export function showroomFootwearHref(
  item: ShowroomFootwearItem,
  color?: string | null
): string {
  if (item.kind === "stl" && item.stlShoeId) {
    return `/products/${item.productSlug}?primary=${encodeURIComponent(item.stlShoeId)}`;
  }
  const key = (color || "black").trim().toLowerCase() || "black";
  return `/products/${item.productSlug}?color=${encodeURIComponent(key)}`;
}

/** Apparel rack → PDP with the active garment colorway. */
export function showroomApparelHref(
  item: ShowroomApparelItem,
  color?: string | null
): string {
  const key =
    (color || item.colors[0] || "black").trim().toLowerCase() || "black";
  return `/products/${item.productSlug}?color=${encodeURIComponent(key)}`;
}
