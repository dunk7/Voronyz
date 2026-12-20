/**
 * Flagship Showroom catalog — footwear shelves + apparel rack.
 * Visible names stay Nike-style (no "Voronyz" prefix). SEO/alts still brand.
 */

import {
  RECOVERY_AIR_SLIDES_NAME,
  SLIP_ONS_PRICE_CENTS,
  DRAGONFLY_PRICE_CENTS,
  V3_SLIDES_IMAGES,
  V3_SLIDES_HERO_IMAGE,
  FOOTWEAR_CATALOG,
} from "@/lib/footwear";
import { FOOTWEAR_PRIMARY_COLORS } from "@/lib/footwearColors";
import { APPAREL_CATALOG, getApparelImagesForColor } from "@/lib/apparel";
import {
  STL_FILES_SLUG,
  STL_FILES_PRICE_CENTS,
  STL_SHOE_MEDIA,
} from "@/lib/stlFiles";
import { V3_SLIDES_360, type Spin360Config } from "@/lib/spin360";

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
  /** Multi-angle studio / CAD frames for drag turntable (not smooth CAD for lattice shop shoes). */
  angles: string[];
  spin360?: Spin360Config;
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

const SLIP_ONS_ANGLES =
  FOOTWEAR_CATALOG.find((item) => item.slug === "slip-ons")?.images.slice(0, 6) ??
  [];

const DRAGONFLY_ANGLES =
  FOOTWEAR_CATALOG.find((item) => item.slug === "dragonfly")?.images.slice(0, 6) ??
  [];

/** Wearable Recovery Air studio set — skip full-bleed lattice detail as shelf hero. */
const SLIDES_ANGLES = V3_SLIDES_IMAGES.filter(
  (src) => !src.includes("studio-detail-lattice")
).slice(0, 8);

const BOOTS_ANGLES = STL_SHOE_MEDIA["apocalypse-boots"]?.images ?? [];
const ALIEN_ANGLES = STL_SHOE_MEDIA["alien-runners"]?.images ?? [];

export const SHOWROOM_FOOTWEAR: ShowroomFootwearItem[] = [
  {
    id: "recovery-air-slides",
    kind: "wearable",
    productSlug: "v3-slides",
    name: RECOVERY_AIR_SLIDES_NAME,
    series: "01",
    description: "One-piece lattice. Soft underfoot. Built as a single print.",
    priceCents: 7500,
    heroImage: V3_SLIDES_HERO_IMAGE,
    angles: [...SLIDES_ANGLES],
    spin360: V3_SLIDES_360,
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: true,
    alt: "Voronyz Recovery Air Slides — 3D-printed lattice footwear",
  },
  {
    id: "slip-ons",
    kind: "wearable",
    productSlug: "slip-ons",
    name: "Slip Ons",
    series: "02",
    description: "Easy-on silhouette. Flexible lattice sole. Zero fuss.",
    priceCents: SLIP_ONS_PRICE_CENTS,
    heroImage: SLIP_ONS_ANGLES[0] ?? "/products/slip-ons/InShot_20260405_203151152.jpg",
    angles: [...SLIP_ONS_ANGLES],
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: false,
    alt: "Voronyz Slip Ons — 3D-printed lattice slip-ons",
  },
  {
    id: "dragonfly",
    kind: "wearable",
    productSlug: "dragonfly",
    name: "The Dragonfly's",
    series: "03",
    description: "Light on the foot. Lattice cushioning. Interchangeable laces.",
    priceCents: DRAGONFLY_PRICE_CENTS,
    heroImage: DRAGONFLY_ANGLES[0] ?? "/products/dragonfly/InShot_20260212_153903491.jpg",
    angles: [...DRAGONFLY_ANGLES],
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: false,
    alt: "Voronyz The Dragonfly's — 3D-printed lattice sneakers",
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
    heroImage: BOOTS_ANGLES[0] ?? "/products/stl-files/apocalypse-boots/01_hero.png",
    angles: [...BOOTS_ANGLES],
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
    description: "Smooth clog form. Concentric tread. Printable STL — one dollar.",
    priceCents: STL_FILES_PRICE_CENTS,
    heroImage: ALIEN_ANGLES[0] ?? "/products/stl-files/alien-runners/ak40_views_R.png",
    angles: [...ALIEN_ANGLES],
    colors: ["black"],
    supportsRecolor: false,
    alt: "Voronyz Alien Runners — printable 3D footwear STL",
  },
];

/** Apparel rack items — display names without a leading brand prefix. */
export const SHOWROOM_APPAREL: ShowroomApparelItem[] = APPAREL_CATALOG.map((item) => {
  const displayName =
    item.slug === "voronyz-oversized-tee"
      ? "Oversized Tee"
      : item.slug === "voronyz-core-hoodie"
        ? "Atelier Hoodie"
        : item.name.replace(/^Voronyz\s+/i, "");

  return {
    id: item.slug,
    productSlug: item.slug,
    name: displayName,
    description: item.description,
    priceCents: item.priceCents,
    colors: item.colors,
    sizes: item.sizes,
    imageForColor: (color: string) => getApparelImagesForColor(item, color)[0] ?? item.image,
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
