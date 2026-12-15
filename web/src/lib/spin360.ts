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

/** Current V3 Slides lattice turn — 60 Blender renders, 6° apart. */
export const V3_SLIDES_360: Spin360Config = {
  basePath: "/360/v3-slides",
  frameCount: 60,
  filePrefix: "slide_",
  extension: ".webp",
  pad: 2,
};
