/**
 * Flagship Showroom catalog — footwear shelves + apparel rack.
 * Visible names stay Nike-style (no "Voronyz" prefix). SEO/alts still brand.
 * Shelf / turntable assets are transparent PNG cutouts under /images/showroom/.
 */

import {
  RECOVERY_AIR_SLIDES_NAME,
  SLIP_ONS_PRICE_CENTS,
  DRAGONFLY_PRICE_CENTS,
} from "@/lib/footwear";
import { FOOTWEAR_PRIMARY_COLORS } from "@/lib/footwearColors";
import { APPAREL_CATALOG } from "@/lib/apparel";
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
  /** Multi-angle transparent cutouts for drag turntable. */
  angles: string[];
  /** Live colorways only — Black / Alien Green / White. */
  colors: readonly string[];
  /** Recolor black masters via FootwearRecolorImage when true. */
  supportsRecolor: boolean;
  alt: string;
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

const SLIDES_CUTOUTS = [
  "/images/showroom/slides/hero.png",
  "/images/showroom/slides/side.png",
  "/images/showroom/slides/front.png",
  "/images/showroom/slides/back.png",
  "/images/showroom/slides/top.png",
  "/images/showroom/slides/rear-threequarter.png",
  "/images/showroom/slides/top-threequarter.png",
] as const;

const SLIP_ONS_CUTOUTS = [
  "/images/showroom/slip-ons/hero.png",
  "/images/showroom/slip-ons/angle-01.png",
  "/images/showroom/slip-ons/angle-02.png",
  "/images/showroom/slip-ons/angle-03.png",
  "/images/showroom/slip-ons/angle-04.png",
  "/images/showroom/slip-ons/angle-05.png",
] as const;

const DRAGONFLIES_CUTOUTS = [
  "/images/showroom/dragonflies/hero.png",
  "/images/showroom/dragonflies/angle-01.png",
  "/images/showroom/dragonflies/angle-02.png",
  "/images/showroom/dragonflies/angle-03.png",
  "/images/showroom/dragonflies/angle-04.png",
  "/images/showroom/dragonflies/angle-05.png",
] as const;

const BOOTS_CUTOUTS = [
  "/images/showroom/apocalypse-boots/hero.png",
  "/images/showroom/apocalypse-boots/angle-01.png",
  "/images/showroom/apocalypse-boots/angle-02.png",
  "/images/showroom/apocalypse-boots/angle-03.png",
] as const;

/** Outer side profile only — never the 6-view sheet or sole. */
const ALIEN_SIDE = "/images/showroom/alien-runners/side.png";

const APPAREL_CUTOUTS: Record<string, Record<string, string>> = {
  "voronyz-oversized-tee": {
    black: "/images/showroom/apparel/tee-black.png",
    white: "/images/showroom/apparel/tee-white.png",
    grey: "/images/showroom/apparel/tee-grey.png",
  },
  "voronyz-core-hoodie": {
    black: "/images/showroom/apparel/hoodie-black.png",
    white: "/images/showroom/apparel/hoodie-white.png",
    grey: "/images/showroom/apparel/hoodie-grey.png",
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
    heroImage: SLIDES_CUTOUTS[0],
    angles: [...SLIDES_CUTOUTS],
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: true,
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
    heroImage: SLIP_ONS_CUTOUTS[0],
    angles: [...SLIP_ONS_CUTOUTS],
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
    heroImage: DRAGONFLIES_CUTOUTS[0],
    angles: [...DRAGONFLIES_CUTOUTS],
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

/** Apparel rack — transparent garment cutouts, names without a leading brand prefix. */
export const SHOWROOM_APPAREL: ShowroomApparelItem[] = APPAREL_CATALOG.map((item) => {
  const displayName =
    item.slug === "voronyz-oversized-tee"
      ? "Oversized Tee"
      : item.slug === "voronyz-core-hoodie"
        ? "Atelier Hoodie"
        : item.name.replace(/^Voronyz\s+/i, "");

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
      const key = color.trim().toLowerCase();
      return cutouts[key] ?? cutouts.black ?? item.image;
    },
    alt: `Voronyz ${displayName}`,
  };
});

export function showroomFootwearById(id: string | null | undefined) {
  if (!id) return null;
  return SHOWROOM_FOOTWEAR.find((item) => item.id === id) ?? null;
}

export function showroomApparelById(id: string | null | undefined) {
  if (!id) return null;
  return SHOWROOM_APPAREL.find((item) => item.id === id) ?? null;
}

export function showroomHasApparel() {
  return SHOWROOM_APPAREL.length > 0;
}

/** Shelf index → focus panel docks on the opposite side (alternating L/R). */
export function showroomFocusSide(index: number): "left" | "right" {
  return index % 2 === 0 ? "right" : "left";
}
