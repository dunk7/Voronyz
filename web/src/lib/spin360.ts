/**
 * Configurable image-sequence 360° spin sets.
 * Swap to a sharper sequence later by changing `frameCount`, `basePath`, and `pad`.
 */
export type Spin360Config = {
  /** Public directory, e.g. "/360/v3-slides" */
  basePath: string;
  /** Frames in one full turn (60 ≈ 6° steps; 180 ≈ 2°). */
  frameCount: number;
  /** Filename stem before the padded index. Default: "slide_" */
  filePrefix?: string;
  /** Extension including the leading dot. Default: ".webp" */
  extension?: string;
  /** Zero-pad width. Defaults to digits needed for `frameCount - 1`. */
  pad?: number;
};

export function spin360PadWidth(config: Spin360Config): number {
  return config.pad ?? String(Math.max(0, config.frameCount - 1)).length;
}

/** Normalize any integer into `[0, frameCount)`. */
export function spin360WrapIndex(index: number, frameCount: number): number {
  if (frameCount <= 0) return 0;
  return ((Math.trunc(index) % frameCount) + frameCount) % frameCount;
}

export function spin360FrameSrc(config: Spin360Config, index: number): string {
  const i = spin360WrapIndex(index, config.frameCount);
  const pad = spin360PadWidth(config);
  const prefix = config.filePrefix ?? "slide_";
  const ext = config.extension ?? ".webp";
  return `${config.basePath}/${prefix}${String(i).padStart(pad, "0")}${ext}`;
}

/** Current Recovery Air Slides lattice turn — 60 Blender renders, 6° apart. */
export const V3_SLIDES_360: Spin360Config = {
  basePath: "/360/v3-slides",
  frameCount: 60,
  filePrefix: "slide_",
  extension: ".webp",
  pad: 2,
};

/** Pre-baked Alien Green / White turntables (full color — no live grayscale recolor). */
export const V3_SLIDES_360_GREEN: Spin360Config = {
  ...V3_SLIDES_360,
  basePath: "/360/v3-slides/green",
};

export const V3_SLIDES_360_WHITE: Spin360Config = {
  ...V3_SLIDES_360,
  basePath: "/360/v3-slides/white",
};

/** Dragonflies studio turntable — 24 camera-locked frames, 15° apart. */
export const DRAGONFLIES_360: Spin360Config = {
  basePath: "/360/dragonflies",
  frameCount: 24,
  filePrefix: "frame_",
  extension: ".webp",
  pad: 2,
};

export const DRAGONFLIES_360_GREEN: Spin360Config = {
  ...DRAGONFLIES_360,
  basePath: "/360/dragonflies/green",
};

export const DRAGONFLIES_360_WHITE: Spin360Config = {
  ...DRAGONFLIES_360,
  basePath: "/360/dragonflies/white",
};

function isAlienGreenKey(key: string): boolean {
  return (
    key === "green" ||
    key === "#26a83e" ||
    key === "#39c94a" ||
    key === "#c0ea57" ||
    key === "#b2ed6f"
  );
}

/**
 * Resolve the Recovery Air Slides 360 set for a body colorway.
 * Black uses the graded master sequence; green/white use baked full-color frames.
 */
export function v3Slides360ForColor(color?: string | null): Spin360Config {
  const key = (color || "black").trim().toLowerCase();
  if (isAlienGreenKey(key)) return V3_SLIDES_360_GREEN;
  if (key === "white") return V3_SLIDES_360_WHITE;
  return V3_SLIDES_360;
}

/**
 * Resolve the Dragonflies 360 set for a body colorway.
 * All three live colorways ship as full-color baked frames.
 */
export function dragonflies360ForColor(color?: string | null): Spin360Config {
  const key = (color || "black").trim().toLowerCase();
  if (isAlienGreenKey(key)) return DRAGONFLIES_360_GREEN;
  if (key === "white") return DRAGONFLIES_360_WHITE;
  return DRAGONFLIES_360;
}

/**
 * Swap a gallery spin item to the matching colorway set when the basePath
 * belongs to a known multi-color turntable (Recovery Air Slides or Dragonflies).
 */
export function spin360ConfigForColorway(
  config: Spin360Config,
  color?: string | null,
): Spin360Config {
  if (config.basePath.includes("/360/v3-slides")) {
    return v3Slides360ForColor(color);
  }
  if (config.basePath.includes("/360/dragonflies")) {
    return dragonflies360ForColor(color);
  }
  return config;
}

/** True when the spin set is already full-color (skip live canvas recolor). */
export function spin360IsPrecolored(config: Spin360Config): boolean {
  // Dragonflies black/green/white are all baked full-color studio WebPs.
  if (config.basePath.includes("/360/dragonflies")) return true;
  return (
    config.basePath.includes("/green") || config.basePath.includes("/white")
  );
}
