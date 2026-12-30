/**
 * Flagship Showroom catalog — footwear shelves + apparel rack.
 * Visible names stay Nike-style (no "Voronyz" prefix). SEO/alts still brand.
 * Shelf assets are transparent WebP cutouts under /images/showroom/.
 * Wearable colorways (Black / White / Alien Green) share one locked camera —
 * switching color swaps only the matching hero, never rotation/angle.
 */

import {
  ALIEN_RUNNERS_PRICE_CENTS,
  APOCALYPSE_BOOTS_PRICE_CENTS,
  DRAGONFLY_PRICE_CENTS,
  LOAFERS_CAMPAIGN,
  LOAFERS_NAME,
  LOAFERS_PRICE_CENTS,
  LOAFERS_RENDER_CACHE,
  LOAFERS_RENDER_FRAMES,
  LOAFERS_SLUG,
  RECOVERY_AIR_SLIDES_NAME,
  RECOVERY_AIR_SLIDES_PRICE_CENTS,
  SLIP_ONS_PRICE_CENTS,
  SPORT_CLOGS_NAME,
  SPORT_CLOGS_RENDER_CACHE,
  SPORT_CLOGS_RENDER_FRAMES,
  STUDIO_RENDER_FRAMES,
  STUDIO_RENDER_CACHE,
  studioRenderPath,
  T_REXES_COMING_SOON,
  T_REXES_NAME,
  T_REXES_PRICE_CENTS,
  T_REXES_RENDER_FRAMES,
  T_REXES_SLUG,
} from "@/lib/footwear";
import { FOOTWEAR_PRIMARY_COLORS } from "@/lib/footwearColors";
import {
  APPAREL_CATALOG,
  apparelPriceCentsForSelection,
  getApparelImagesForColor,
} from "@/lib/apparel";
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
  /**
   * Transparent cutouts for the homepage rail (architectural grid stage).
   * PDP / shelf / OG use the studio `#FFFFFF` stills under `slides/{color}/side.webp`.
   * Assets are heel-LEFT / toe-RIGHT (never mirrorX).
   */
  "recovery-air-slides": {
    black: "/images/showroom/slides/black/cutout/side.webp",
    green: "/images/showroom/slides/green/cutout/side.webp",
    white: "/images/showroom/slides/white/cutout/side.webp",
  },
  /**
   * Transparent cutouts for the homepage rail (architectural grid stage).
   * PDP / shelf / OG / STL use the clean studio `#FFFFFF` stills under
   * `slip-ons/{color}/hero-v659.webp` (+ angle-01..05). Assets are heel-LEFT /
   * toe-RIGHT (never mirrorX). Filenames are versioned to bust immutable CDN caches.
   */
  "slip-ons": {
    black: `/images/showroom/slip-ons/black/cutout/hero-${SPORT_CLOGS_RENDER_CACHE}.webp`,
    green: `/images/showroom/slip-ons/green/cutout/hero-${SPORT_CLOGS_RENDER_CACHE}.webp`,
    white: `/images/showroom/slip-ons/white/cutout/hero-${SPORT_CLOGS_RENDER_CACHE}.webp`,
  },
  /**
   * Transparent side-profile cutouts for the homepage rail (architectural grid).
   * PDP / shelf / OG keep the pure-white studio `side_lateral.webp` stills.
   * Assets are heel-LEFT / toe-RIGHT (never mirrorX).
   */
  dragonflies: {
    black: "/images/showroom/dragonflies/black/cutout/side.webp",
    green: "/images/showroom/dragonflies/green/cutout/side.webp",
    white: "/images/showroom/dragonflies/white/cutout/side.webp",
  },
  "apocalypse-boots": {
    black: studioRenderPath("apocalypse-boots", "black", "side_lateral"),
    green: studioRenderPath("apocalypse-boots", "green", "side_lateral"),
    white: studioRenderPath("apocalypse-boots", "white", "side_lateral"),
  },
  "alien-runners": {
    black: studioRenderPath("alien-runners", "black", "side_lateral"),
    green: studioRenderPath("alien-runners", "green", "side_lateral"),
    white: studioRenderPath("alien-runners", "white", "side_lateral"),
  },
  [T_REXES_SLUG]: {
    black: studioRenderPath("t-rexes", "black", "side_medial"),
    green: studioRenderPath("t-rexes", "green", "side_medial"),
    white: studioRenderPath("t-rexes", "white", "side_medial"),
  },
  /**
   * Loafers — side_lateral heroes (standardized side-view thumbs).
   * `-v001` files are wired placeholders until color product photos land.
   * Transparent cutouts live under `loafers/{color}/cutout/` for the rail.
   */
  [LOAFERS_SLUG]: {
    black: `/images/showroom/loafers/black/cutout/side_lateral-${LOAFERS_RENDER_CACHE}.webp`,
    green: `/images/showroom/loafers/green/cutout/side_lateral-${LOAFERS_RENDER_CACHE}.webp`,
    white: `/images/showroom/loafers/white/cutout/side_lateral-${LOAFERS_RENDER_CACHE}.webp`,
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
const T_REXES_BY_COLOR = lockedColorways(T_REXES_SLUG);
const LOAFERS_BY_COLOR = lockedColorways(LOAFERS_SLUG);

const APPAREL_CUTOUTS: Record<string, Record<string, string>> = {
  "voronyz-oversized-tee": {
    black: "/images/showroom/apparel/tee-black.webp",
    white: "/images/showroom/apparel/tee-white-v2.webp",
    grey: "/images/showroom/apparel/tee-grey-v2.webp",
  },
  "voronyz-core-hoodie": {
    black: "/images/showroom/apparel/hoodie-black-v2.webp",
    white: "/images/showroom/apparel/hoodie-white.webp",
    grey: "/images/showroom/apparel/hoodie-grey.webp",
  },
};

/**
 * Homepage footwear rail order (locked):
 * Recovery Air Slides → Apocalypse Boots → Alien Runners → T-Rexes → Loafers → Dragonflies → Sport Clogs
 */
export const SHOWROOM_FOOTWEAR: ShowroomFootwearItem[] = [
  {
    id: "recovery-air-slides",
    kind: "wearable",
    productSlug: "v3-slides",
    name: RECOVERY_AIR_SLIDES_NAME,
    series: "01",
    description: "Precision Voronoi lattice underfoot. Everyday comfort with lasting structure.",
    priceCents: RECOVERY_AIR_SLIDES_PRICE_CENTS,
    heroImage: SLIDES_BY_COLOR.black[0],
    angles: [...SLIDES_BY_COLOR.black],
    anglesByColor: { ...SLIDES_BY_COLOR },
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: false,
    alt: "Voronyz Recovery Air Slides — heel-left toe-right 3D-printed lattice side profile",
  },
  {
    id: "apocalypse-boots",
    kind: "wearable",
    productSlug: "apocalypse-boots",
    name: "Apocalypse Boots",
    series: "02",
    description: "Scale-textured boots. Bold stance. Built for hard miles.",
    priceCents: APOCALYPSE_BOOTS_PRICE_CENTS,
    heroImage: BOOTS_BY_COLOR.black[0],
    angles: [...BOOTS_BY_COLOR.black],
    anglesByColor: { ...BOOTS_BY_COLOR },
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: false,
    alt: "Voronyz Apocalypse Boots — 3D-printed scale-texture boots",
  },
  {
    id: "alien-runners",
    kind: "wearable",
    productSlug: "alien-runners",
    name: "Alien Runners",
    series: "03",
    description: "Smooth clog form. Clean side profile. All-day glide.",
    priceCents: ALIEN_RUNNERS_PRICE_CENTS,
    heroImage: ALIEN_BY_COLOR.black[0],
    angles: [...ALIEN_BY_COLOR.black],
    anglesByColor: { ...ALIEN_BY_COLOR },
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: false,
    alt: "Voronyz Alien Runners — 3D-printed clog runners side profile",
  },
  {
    id: T_REXES_SLUG,
    kind: "wearable",
    productSlug: T_REXES_SLUG,
    name: T_REXES_NAME,
    series: "04",
    description: T_REXES_COMING_SOON
      ? "3D-printed TPU clog/mule. Coming soon."
      : "3D-printed TPU clog/mule. Sculpted silhouette. Easy-on wear.",
    priceCents: T_REXES_PRICE_CENTS,
    heroImage: T_REXES_BY_COLOR.black[0],
    angles: [...T_REXES_BY_COLOR.black],
    anglesByColor: { ...T_REXES_BY_COLOR },
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: false,
    alt: "Voronyz T-Rexes — 3D-printed TPU clog/mule side profile",
  },
  {
    id: LOAFERS_SLUG,
    kind: "wearable",
    productSlug: LOAFERS_SLUG,
    name: LOAFERS_NAME,
    series: "05",
    description: `${LOAFERS_CAMPAIGN}. Professional dress loafer. Slip-on ease.`,
    priceCents: LOAFERS_PRICE_CENTS,
    heroImage: LOAFERS_BY_COLOR.black[0],
    angles: [...LOAFERS_BY_COLOR.black],
    anglesByColor: { ...LOAFERS_BY_COLOR },
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: false,
    alt: "Voronyz Loafers — 3D-printed TPU professional dress loafer side profile",
  },
  {
    id: "dragonfly",
    kind: "wearable",
    productSlug: "dragonfly",
    name: "Dragonflies",
    series: "06",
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
    id: "slip-ons",
    kind: "wearable",
    productSlug: "slip-ons",
    name: SPORT_CLOGS_NAME,
    series: "07",
    description: "Easy-on silhouette. Flexible lattice sole. Zero fuss.",
    priceCents: SLIP_ONS_PRICE_CENTS,
    heroImage: SLIP_ONS_BY_COLOR.black[0],
    angles: [...SLIP_ONS_BY_COLOR.black],
    anglesByColor: { ...SLIP_ONS_BY_COLOR },
    colors: FOOTWEAR_PRIMARY_COLORS,
    supportsRecolor: false,
    alt: "Voronyz Sport Clogs — 3D-printed lattice footwear",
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

/** Multi-angle PDP frames — Recovery Air Slides open on pure eye-level `side`.
 *  Do NOT lead with `hero` (that file is a taller/diagonal framing).
 *  Full Zellerfeld studio set: lateral side + 7 locked companion angles. */
const SLIDES_PDP_FRAMES = [
  "side",
  "front",
  "back",
  "top",
  "top-threequarter",
  "rear-threequarter",
  "side_medial",
  "sole",
] as const;

/**
 * Shared Dec 30 Blender studio frames — Apocalypse Boots / Alien Runners.
 * Lead with pure side_lateral. Cache suffix is baked into each frame.
 */
const STUDIO_PDP_FRAMES = STUDIO_RENDER_FRAMES.map(
  (frame) => `${frame}-${STUDIO_RENDER_CACHE}`,
);

/**
 * Sport Clogs clean v659 mesh frames — pure side hero first, then companions.
 */
const SLIP_ONS_PDP_FRAMES = SPORT_CLOGS_RENDER_FRAMES.map(
  (frame) => `${frame}-${SPORT_CLOGS_RENDER_CACHE}`,
);

/** Loafers — side_lateral first (standardized side-view thumbs). v001 placeholders. */
const LOAFERS_PDP_FRAMES = LOAFERS_RENDER_FRAMES.map(
  (frame) => `${frame}-${LOAFERS_RENDER_CACHE}`,
);

/** T-Rexes — medial side (holes) first for thumbnails + PDP lead. */
const T_REXES_PDP_FRAMES = T_REXES_RENDER_FRAMES.map(
  (frame) => `${frame}-${STUDIO_RENDER_CACHE}`,
);

/** Dragonflies studio — lead with side_lateral (white studio), then companions. */
const DRAGONFLIES_PDP_FRAMES = [
  "side_lateral",
  "front_34",
  "front",
  "rear_34",
  "heel",
  "side_medial",
  "top",
  "sole",
] as const;

function showroomPdpFrames(
  folder: string,
  color: string,
  frames: readonly string[],
): string[] {
  return frames.map((frame) => `/images/showroom/${folder}/${color}/${frame}.webp`);
}

/**
 * PDP gallery map keyed by body color.
 * Live colorways keep toe-RIGHT orientation; Recovery Air Slides lead with the
 * pure side-view hero, then vibrant multi-angle renders (360 is appended on the PDP).
 */
export function showroomColorImagesForProduct(
  productSlug: string
): Record<string, string[]> | null {
  const key = productSlug.trim().toLowerCase();
  const item = SHOWROOM_FOOTWEAR.find((entry) => entry.productSlug === key);
  if (!item) return null;

  const folder =
    key === "v3-slides"
      ? "slides"
      : key === "dragonfly"
        ? "dragonflies"
        : key === "apocalypse-boots"
          ? "apocalypse-boots"
          : key === "alien-runners"
            ? "alien-runners"
            : key === "slip-ons"
              ? "slip-ons"
              : key === T_REXES_SLUG
                ? "t-rexes"
                : key === LOAFERS_SLUG
                  ? "loafers"
                  : null;
  if (!folder) return null;

  const frames =
    folder === "slides"
      ? SLIDES_PDP_FRAMES
      : folder === "dragonflies"
        ? DRAGONFLIES_PDP_FRAMES
        : folder === "slip-ons"
          ? SLIP_ONS_PDP_FRAMES
          : folder === "t-rexes"
            ? T_REXES_PDP_FRAMES
            : folder === "loafers"
              ? LOAFERS_PDP_FRAMES
              : folder === "apocalypse-boots" || folder === "alien-runners"
                ? STUDIO_PDP_FRAMES
                : (["hero"] as const);

  const map: Record<string, string[]> = {};
  for (const color of item.colors) {
    map[color] = showroomPdpFrames(folder, color, frames);
  }
  return Object.keys(map).length ? map : null;
}

function apparelDisplayName(slug: string, fallback: string) {
  if (slug === "voronyz-oversized-tee") return "Heavyweight Tee";
  // Keep PDP / catalog naming — do not invent a parallel “Heavyweight Hoodie” label.
  if (slug === "voronyz-core-hoodie") return "The Atelier Hoodie";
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
 * Apparel showcase rail — every tee & hoodie colorway as its own piece,
 * using showroom cutouts + catalog back prints.
 *
 * Locked left→right order (alternating tee / hoodie):
 * Black Tee → Grey Hoodie → White Tee → Black Hoodie → Grey Tee → White Hoodie
 */
const APPAREL_RAIL_ORDER: Array<{ productSlug: string; color: string }> = [
  { productSlug: "voronyz-oversized-tee", color: "black" },
  { productSlug: "voronyz-core-hoodie", color: "grey" },
  { productSlug: "voronyz-oversized-tee", color: "white" },
  { productSlug: "voronyz-core-hoodie", color: "black" },
  { productSlug: "voronyz-oversized-tee", color: "grey" },
  { productSlug: "voronyz-core-hoodie", color: "white" },
];

function buildApparelRailPiece(
  productSlug: string,
  color: string,
): ShowroomApparelRailPiece | null {
  const item = APPAREL_CATALOG.find((entry) => entry.slug === productSlug);
  if (!item) return null;
  const key = normalizeApparelColorKey(color);
  if (!item.colors.map(normalizeApparelColorKey).includes(key)) return null;

  const displayName = apparelDisplayName(item.slug, item.name);
  const cutouts = APPAREL_CUTOUTS[item.slug] ?? {};
  const railSizes = HAND_RAIL_SIZES.filter((size) => item.sizes.includes(size));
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
}

export const SHOWROOM_APPAREL_RAIL: ShowroomApparelRailPiece[] =
  APPAREL_RAIL_ORDER.map(({ productSlug, color }) =>
    buildApparelRailPiece(productSlug, color),
  ).filter((piece): piece is ShowroomApparelRailPiece => piece != null);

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

/** Apparel rack / catalog → PDP with the active garment colorway. */
export function showroomApparelHref(
  item:
    | ShowroomApparelItem
    | ShowroomApparelRailPiece
    | { productSlug: string; color?: string; colors?: readonly string[] },
  color?: string | null
): string {
  const fromPiece =
    "color" in item && typeof item.color === "string" ? item.color : null;
  const fromColors =
    "colors" in item && item.colors?.length ? item.colors[0] : null;
  const key =
    (color || fromPiece || fromColors || "black").trim().toLowerCase() ||
    "black";
  return `/products/${item.productSlug}?color=${encodeURIComponent(key)}`;
}
