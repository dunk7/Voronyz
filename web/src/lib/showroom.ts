/**
 * Flagship Showroom catalog — footwear shelves + apparel rack.
 * Visible names stay Nike-style (no "Voronyz" prefix). SEO/alts still brand.
 * Shelf assets are transparent WebP cutouts under /images/showroom/.
 * Wearable colorways (Black / White / Alien Green) share one locked camera —
 * switching color swaps only the matching hero, never rotation/angle.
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

/**
 * Pixel-locked GB-91 showroom heroes — one camera per model.
 * Paths follow `showroom/<slug>/{black,green,white}/hero.webp`
 * (Recovery Air Slides live under the `slides/` folder; Alien Runners use side-locked heroes).
 */
const LOCKED_CUTOUTS = {
  "recovery-air-slides": {
    black: "/images/showroom/slides/black/hero.webp",
    green: "/images/showroom/slides/green/hero.webp",
    white: "/images/showroom/slides/white/hero.webp",
  },
  "slip-ons": {
    black: "/images/showroom/slip-ons/black/hero.webp",
    green: "/images/showroom/slip-ons/green/hero.webp",
    white: "/images/showroom/slip-ons/white/hero.webp",
  },
  dragonflies: {
    black: "/images/showroom/dragonflies/black/hero.webp",
    green: "/images/showroom/dragonflies/green/hero.webp",
    white: "/images/showroom/dragonflies/white/hero.webp",
  },
  "apocalypse-boots": {
    black: "/images/showroom/apocalypse-boots/black/hero.webp",
    green: "/images/showroom/apocalypse-boots/green/hero.webp",
    white: "/images/showroom/apocalypse-boots/white/hero.webp",
  },
  "alien-runners": {
    black: "/images/showroom/alien-runners/black/hero.webp",
    green: "/images/showroom/alien-runners/green/hero.webp",
    white: "/images/showroom/alien-runners/white/hero.webp",
  },
} as const;

/** Single primary frame per colorway — switching color never changes angle. */
function lockedColorways(model: keyof typeof LOCKED_CUTOUTS) {
  const paths = LOCKED_CUTOUTS[model];
  return Object.fromEntries(
    Object.entries(paths).map(([color, src]) => [color, [src] as string[]])
  ) as Record<string, string[]>;
}

const SLIDES_BY_COLOR = lockedColorways("recovery-air-slides");
const SLIP_ONS_BY_COLOR = lockedColorways("slip-ons");
const DRAGONFLIES_BY_COLOR = lockedColorways("dragonflies");
const BOOTS_BY_COLOR = lockedColorways("apocalypse-boots");
const ALIEN_BY_COLOR = lockedColorways("alien-runners");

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
    heroImage: BOOTS_BY_COLOR.black[0],
    angles: [...BOOTS_BY_COLOR.black],
    anglesByColor: { ...BOOTS_BY_COLOR },
    colors: FOOTWEAR_PRIMARY_COLORS,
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
    heroImage: ALIEN_BY_COLOR.black[0],
    angles: [...ALIEN_BY_COLOR.black],
    anglesByColor: { ...ALIEN_BY_COLOR },
    colors: FOOTWEAR_PRIMARY_COLORS,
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

/**
 * PDP gallery map keyed by body color — locked-camera showroom heroes only.
 * Switching Black / White / Alien Green never changes angle or flips direction.
 */
export function showroomColorImagesForProduct(
  productSlug: string
): Record<string, string[]> | null {
  const key = productSlug.trim().toLowerCase();
  const item = SHOWROOM_FOOTWEAR.find((entry) => entry.productSlug === key);
  if (!item?.anglesByColor) return null;
  const map: Record<string, string[]> = {};
  for (const color of item.colors) {
    const frames = showroomAnglesForColor(item, color);
    if (frames.length) map[color] = [...frames];
  }
  return Object.keys(map).length ? map : null;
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
