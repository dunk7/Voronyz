"use client";

import SoftImage from "@/components/ui/SoftImage";

/** Flat 2D gear mark — homepage / Engineering entry card (not a machine reveal). */
export const EXTRUDER_GEAR_MARK = {
  src: "/images/extruder-real.jpg",
  alt: "Voronyz flat 2D gear mark — Engineering graphic",
} as const;

/**
 * Small mysterious filament-making clue frames — never the full extruder machine.
 * Shown only inside the gear concept reveal; never labeled on-site.
 */
export const EXTRUDER_MYSTERY_FRAMES = [
  {
    src: "/images/extruder/detail-hopper-pellets.webp",
    alt: "Hardware concept fragment",
    fit: "cover" as const,
  },
  {
    src: "/images/extruder/detail-gauge-barrel-nozzle.webp",
    alt: "Hardware concept fragment",
    fit: "cover" as const,
  },
  {
    src: "/images/extruder/detail-spool-filament.webp",
    alt: "Hardware concept fragment",
    fit: "cover" as const,
  },
] as const;

/** @deprecated Prefer EXTRUDER_GEAR_MARK + EXTRUDER_MYSTERY_FRAMES. */
export const EXTRUDER_GALLERY_FRAMES = [
  {
    src: EXTRUDER_GEAR_MARK.src,
    alt: EXTRUDER_GEAR_MARK.alt,
    fit: "contain" as const,
  },
  ...EXTRUDER_MYSTERY_FRAMES,
] as const;

type Props = {
  /** Optional heading override for Engineering surfaces. */
  headingId?: string;
  className?: string;
};

/**
 * Stealth concept reveal — unlabeled hardware fragments only.
 * Dark obsidian surface, cool blue rim light. No part names.
 */
export default function ExtruderGallery({
  headingId = "extruder-gallery-heading",
  className = "",
}: Props) {
  return (
    <div
      className={`extruder-gallery extruder-gallery--stealth ${className}`.trim()}
      role="group"
      aria-labelledby={headingId}
    >
      <ul className="extruder-gallery__clues">
        {EXTRUDER_MYSTERY_FRAMES.map((item) => (
          <li key={item.src} className="extruder-gallery__clue">
            <figure className="extruder-gallery__clue-media">
              <span className="extruder-gallery__clue-glow" aria-hidden />
              <span className="extruder-gallery__clue-inner">
                <SoftImage
                  src={item.src}
                  alt={item.alt}
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 640px) 42vw, 14rem"
                  showLogoPlaceholder={false}
                />
              </span>
            </figure>
          </li>
        ))}
      </ul>
    </div>
  );
}
