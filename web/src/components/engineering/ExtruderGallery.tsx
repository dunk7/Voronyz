"use client";

import SoftImage from "@/components/ui/SoftImage";

/**
 * Small mysterious filament-making clue cards — never the full extruder machine.
 * Flat 2D gear mark first, then tight macro close-ups Max liked (hopper, gauge, spool).
 */
export const EXTRUDER_GALLERY_FRAMES = [
  {
    src: "/images/extruder-real.jpg",
    alt: "Voronyz flat 2D gear mark — Engineering graphic",
    label: "Mark",
    fit: "contain" as const,
  },
  {
    src: "/images/extruder/detail-hopper-pellets.webp",
    alt: "Raw TPU pellets in a stainless hopper — filament clue",
    label: "Pellets",
    fit: "cover" as const,
  },
  {
    src: "/images/extruder/detail-gauge-barrel-nozzle.webp",
    alt: "Laser diameter check on a black filament strand — filament clue",
    label: "Gauge",
    fit: "cover" as const,
  },
  {
    src: "/images/extruder/detail-spool-filament.webp",
    alt: "Filament strand leaving the die onto a precision spool — filament clue",
    label: "Spool",
    fit: "cover" as const,
  },
] as const;

type Props = {
  /** Optional heading override for Engineering surfaces. */
  headingId?: string;
  className?: string;
};

/**
 * Engineering filament clues — small square cards only.
 * No large machine stage, no full extruder photo.
 */
export default function ExtruderGallery({
  headingId = "extruder-gallery-heading",
  className = "",
}: Props) {
  return (
    <div
      className={`extruder-gallery ${className}`.trim()}
      role="group"
      aria-labelledby={headingId}
    >
      <ul className="extruder-gallery__clues">
        {EXTRUDER_GALLERY_FRAMES.map((item) => (
          <li key={item.src} className="extruder-gallery__clue">
            <figure className="extruder-gallery__clue-media">
              <span
                className={`extruder-gallery__clue-inner${
                  item.fit === "contain" ? " extruder-gallery__clue-inner--pad" : ""
                }`}
              >
                <SoftImage
                  src={item.src}
                  alt={item.alt}
                  fill
                  className={`${
                    item.fit === "cover" ? "object-cover" : "object-contain"
                  } object-center`}
                  sizes="(max-width: 640px) 42vw, 12rem"
                  showLogoPlaceholder={false}
                />
              </span>
            </figure>
            <span className="extruder-gallery__clue-label">{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
