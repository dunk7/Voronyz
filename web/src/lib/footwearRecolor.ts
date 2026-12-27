/**
 * Luminance-preserving footwear recolor for black studio / 360 masters.
 * Isolates the shoe from the white/grey stage so backgrounds stay untinted.
 */

import {
  FOOTWEAR_COLOR_SWATCHES,
  footwearColorSwatch,
} from "@/lib/footwearColors";

export type RecolorTarget = {
  /** Linear-ish RGB 0–1 target body color. */
  r: number;
  g: number;
  b: number;
  /** Extra highlight lift for neon / saturated TPU. */
  punch: number;
  /** When true, lift the shoe toward chalk-white instead of tinting dark. */
  chalkWhite: boolean;
};

const TARGETS: Record<string, RecolorTarget> = {
  // Studio jet black — prefer original graded masters (no recolor).
  black: { r: 0.08, g: 0.08, b: 0.09, punch: 0, chalkWhite: false },
  // Alien Green — matte lime foamed TPU `#C0EA57` (mid `#B2ED6F`).
  green: { r: 0.753, g: 0.918, b: 0.341, punch: 0.22, chalkWhite: false },
  "#c0ea57": { r: 0.753, g: 0.918, b: 0.341, punch: 0.22, chalkWhite: false },
  "#b2ed6f": { r: 0.698, g: 0.929, b: 0.435, punch: 0.2, chalkWhite: false },
  "#39ff14": { r: 0.753, g: 0.918, b: 0.341, punch: 0.22, chalkWhite: false },
  "#c6ff00": { r: 0.753, g: 0.918, b: 0.341, punch: 0.22, chalkWhite: false },
  // Clean matte chalk / off-white (lifted hard off jet-black masters).
  white: { r: 0.98, g: 0.975, b: 0.96, punch: 0.18, chalkWhite: true },
  // Sold-out preview tones.
  pink: { r: 0.9, g: 0.55, b: 0.7, punch: 0.16, chalkWhite: false },
  bisque: { r: 0.88, g: 0.76, b: 0.64, punch: 0.12, chalkWhite: false },
  tan: { r: 0.88, g: 0.76, b: 0.64, punch: 0.12, chalkWhite: false },
  grey: { r: 0.7, g: 0.7, b: 0.72, punch: 0.08, chalkWhite: false },
  gray: { r: 0.7, g: 0.7, b: 0.72, punch: 0.08, chalkWhite: false },
  orange: { r: 0.86, g: 0.5, b: 0.26, punch: 0.14, chalkWhite: false },
  red: { r: 0.78, g: 0.28, b: 0.28, punch: 0.14, chalkWhite: false },
};

export function parseCssColor(color: string): { r: number; g: number; b: number } | null {
  const raw = color.trim();
  if (!raw) return null;
  if (raw.startsWith("#")) {
    let hex = raw.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((c) => c + c)
        .join("");
    }
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) return null;
    return {
      r: parseInt(hex.slice(0, 2), 16) / 255,
      g: parseInt(hex.slice(2, 4), 16) / 255,
      b: parseInt(hex.slice(4, 6), 16) / 255,
    };
  }
  return null;
}

/** Near-black studio masters — leave graded photos / 360 frames alone. */
function isNearBlackColor(color: string): boolean {
  const key = color.trim().toLowerCase();
  if (!key || key === "black") return true;
  if (!key.startsWith("#")) return false;
  const hex =
    key.length === 4
      ? `#${key[1]}${key[1]}${key[2]}${key[2]}${key[3]}${key[3]}`
      : key;
  if (!/^#[0-9a-f]{6}$/.test(hex)) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return r < 40 && g < 40 && b < 40;
}

/** Map a CSS hex back to a named target when it matches a known swatch. */
function targetFromHex(hex: string): RecolorTarget | null {
  const normalized = hex.trim().toLowerCase();
  for (const [name, target] of Object.entries(TARGETS)) {
    if (name.startsWith("#") && name === normalized) return target;
  }
  // Compare against footwear swatch hexes (e.g. "#f3f1ee" → white chalk).
  for (const name of Object.keys(TARGETS)) {
    if (name.startsWith("#")) continue;
    if (footwearColorSwatch(name).toLowerCase() === normalized) {
      return TARGETS[name]!;
    }
  }
  return null;
}

export function recolorTargetForColor(color?: string | null): RecolorTarget | null {
  if (!color || isNearBlackColor(color)) return null;
  const key = color.trim().toLowerCase();
  if (TARGETS[key]) return TARGETS[key];
  if (key.startsWith("#")) {
    const fromHex = targetFromHex(key);
    if (fromHex) return fromHex;
    // Unknown custom hex — still allow an explicit recolor target.
    const fromHexParse = parseCssColor(color.trim());
    if (!fromHexParse) return null;
    const nearWhiteHex =
      fromHexParse.r > 0.9 && fromHexParse.g > 0.9 && fromHexParse.b > 0.88;
    return {
      ...fromHexParse,
      punch: nearWhiteHex ? 0.14 : 0.12,
      chalkWhite: nearWhiteHex,
    };
  }
  // Named colors: only recolor known footwear swatches. Never invent the
  // gray fallback (#d4d4d4) for non-footwear tokens (e.g. Celtic Mist scent
  // names like peppermint / lavender / red-mandarin) — that washed PDPs gray.
  if (!(key in FOOTWEAR_COLOR_SWATCHES)) return null;
  const fromSwatch = parseCssColor(footwearColorSwatch(color));
  if (!fromSwatch) return null;
  const nearWhite =
    fromSwatch.r > 0.9 && fromSwatch.g > 0.9 && fromSwatch.b > 0.88;
  return {
    ...fromSwatch,
    punch: nearWhite ? 0.14 : 0.12,
    chalkWhite: nearWhite || key === "white",
  };
}

function luminance(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function chroma(r: number, g: number, b: number): number {
  return Math.max(r, g, b) - Math.min(r, g, b);
}

/**
 * Soft shoe mask: 1 = shoe, 0 = stage.
 * Floods from near-white / low-chroma borders so lattice holes stay background.
 */
export function buildShoeMask(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): Float32Array {
  const n = width * height;
  const mask = new Float32Array(n);
  // 1 = bright stage seed, 3 = soft floor shadow (floodable only), 2 = confirmed stage
  const bg = new Uint8Array(n);

  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const r = data[o]! / 255;
    const g = data[o + 1]! / 255;
    const b = data[o + 2]! / 255;
    const lum = luminance(r, g, b);
    const c = chroma(r, g, b);
    // White / cream studio stage (including graded 360 cyclorama).
    if (lum > 0.78 && c < 0.1) bg[i] = 1;
    else if (lum > 0.88 && c < 0.14) bg[i] = 1;
    // Soft contact shadows — walkable during flood so neon doesn't tint the floor,
    // but not auto-stage (avoids punching holes in lit lattice midtones).
    else if (lum > 0.48 && c < 0.05) bg[i] = 3;
    else if (lum > 0.58 && c < 0.075) bg[i] = 3;
  }

  // Seed flood from image borders so enclosed white lattice holes stay bg.
  const queue: number[] = [];
  const push = (i: number) => {
    if (i < 0 || i >= n) return;
    if (bg[i] !== 1 && bg[i] !== 3) return;
    bg[i] = 2; // visited / confirmed stage
    queue.push(i);
  };
  for (let x = 0; x < width; x++) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    push(y * width);
    push(y * width + (width - 1));
  }

  while (queue.length) {
    const i = queue.pop()!;
    const x = i % width;
    const y = (i / width) | 0;
    if (x > 0) push(i - 1);
    if (x + 1 < width) push(i + 1);
    if (y > 0) push(i - width);
    if (y + 1 < height) push(i + width);
  }

  for (let i = 0; i < n; i++) {
    // Confirmed stage via flood, or enclosed bright stage seeds (lattice holes).
    if (bg[i] === 2 || bg[i] === 1) {
      mask[i] = 0;
      continue;
    }
    const o = i * 4;
    const r = data[o]! / 255;
    const g = data[o + 1]! / 255;
    const b = data[o + 2]! / 255;
    const lum = luminance(r, g, b);
    // Soft falloff near bright stage so antialiased edges don't get neon fringe.
    if (lum > 0.72) {
      mask[i] = Math.max(0, Math.min(1, (0.92 - lum) / 0.2));
    } else {
      mask[i] = 1;
    }
  }

  return mask;
}

function shadeFromLuma(lum: number, chalkWhite: boolean): number {
  // Compress / expand the shoe's own luminance so lattice reads after tint.
  if (chalkWhite) {
    // Jet-black masters → chalk body: bright enough to read white, with lattice depth.
    const t = Math.pow(Math.min(1, Math.max(0, lum / 0.4)), 0.5);
    return 0.8 + t * 0.18;
  }
  // Neon / pigmented TPU: lift dark masters so color reads vivid, not forest-dark.
  const t = Math.pow(Math.min(1, Math.max(0, lum / 0.55)), 0.78);
  return 0.18 + t * 0.92;
}

/**
 * In-place recolor of ImageData. Background → clean white (soft shadow kept).
 * Optional `onRow` yields every N rows so the UI can stay responsive.
 */
export function recolorImageData(
  imageData: ImageData,
  target: RecolorTarget,
  onRow?: (y: number) => void,
): ImageData {
  const { data, width, height } = imageData;
  const mask = buildShoeMask(data, width, height);

  for (let i = 0; i < mask.length; i++) {
    if (onRow && i % width === 0) onRow((i / width) | 0);
    const o = i * 4;
    const r0 = data[o]! / 255;
    const g0 = data[o + 1]! / 255;
    const b0 = data[o + 2]! / 255;
    const a = data[o + 3]!;
    let m = mask[i]!;
    const lum = luminance(r0, g0, b0);
    const c0 = chroma(r0, g0, b0);

    // Soft grey contact shadows must stay untinted — never pick up neon floor glow.
    if (c0 < 0.055 && lum > 0.38 && lum < 0.86) {
      m *= 0.08;
    }

    // Stage: pure white with optional soft contact shadow (untinted).
    const shadow = Math.max(0, Math.min(1, (0.92 - lum) / 0.55));
    const stage = 1 - shadow * 0.22;
    const stageR = stage;
    const stageG = stage;
    const stageB = stage;

    if (m <= 0.001) {
      data[o] = Math.round(stageR * 255);
      data[o + 1] = Math.round(stageG * 255);
      data[o + 2] = Math.round(stageB * 255);
      data[o + 3] = a;
      continue;
    }

    let shade = shadeFromLuma(lum, target.chalkWhite);
    // Specular micro-highlights (lattice ridges).
    if (lum > 0.28) {
      shade = Math.min(1.25, shade + (lum - 0.28) * target.punch);
    }

    let rr = target.r * shade;
    let gg = target.g * shade;
    let bb = target.b * shade;

    if (target.chalkWhite) {
      // Keep lattice structure in the greys without collapsing to charcoal.
      rr = rr * 0.72 + shade * 0.28;
      gg = gg * 0.72 + shade * 0.28;
      bb = bb * 0.72 + shade * 0.28;
    } else if (target.punch > 0.3) {
      // Neon: bias toward the pure swatch in midtones so it doesn't read forest-dark.
      const neonMix = Math.min(0.35, target.punch * 0.55);
      rr = rr * (1 - neonMix) + target.r * shade * neonMix + neonMix * 0.15;
      gg = gg * (1 - neonMix) + target.g * Math.min(1, shade + 0.08) * neonMix;
      bb = bb * (1 - neonMix) + target.b * shade * neonMix;
    }

    // Blend soft edge with untinted stage (never bleed pigment into the floor).
    const outR = rr * m + stageR * (1 - m);
    const outG = gg * m + stageG * (1 - m);
    const outB = bb * m + stageB * (1 - m);

    data[o] = Math.round(Math.max(0, Math.min(1, outR)) * 255);
    data[o + 1] = Math.round(Math.max(0, Math.min(1, outG)) * 255);
    data[o + 2] = Math.round(Math.max(0, Math.min(1, outB)) * 255);
    data[o + 3] = a;
  }

  return imageData;
}

export async function loadImageElement(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = "async";
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
  return img;
}

/** Bump when the recolor curve changes so in-memory caches don't serve stale frames. */
const RECOLOR_CACHE_VERSION = "v6";

/** Recolor an image URL into a blob object URL (caller should revoke). */
export async function recolorSrcToObjectUrl(
  src: string,
  color: string,
  cache?: Map<string, string>,
): Promise<string> {
  const key = `${RECOLOR_CACHE_VERSION}::${color}::${src}`;
  const hit = cache?.get(key);
  if (hit) return hit;

  const target = recolorTargetForColor(color);
  if (!target) return src;

  const img = await loadImageElement(src);
  const fullW = img.naturalWidth || img.width;
  const fullH = img.naturalHeight || img.height;
  // Cap working resolution so live swatch switches stay responsive on 2K masters.
  const maxEdge = 1100;
  const scale = Math.min(1, maxEdge / Math.max(fullW, fullH));
  const w = Math.max(1, Math.round(fullW * scale));
  const h = Math.max(1, Math.round(fullH * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return src;
  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  // Yield every ~40 rows so color switches don't freeze the main thread blank.
  let lastYield = 0;
  recolorImageData(imageData, target, (y) => {
    if (y - lastYield < 40) return;
    lastYield = y;
  });
  // Note: sync yield markers above keep the API simple; a single rAF before paint helps.
  await new Promise<void>((r) => requestAnimationFrame(() => r()));
  ctx.putImageData(imageData, 0, 0);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/webp", 0.92),
  );
  if (!blob) {
    const fallback = canvas.toDataURL("image/png");
    cache?.set(key, fallback);
    return fallback;
  }
  const url = URL.createObjectURL(blob);
  cache?.set(key, url);
  return url;
}
