"use client";

import { useMemo, useState } from "react";
import V3Gallery from "@/components/V3Gallery";
import { V3_SLIDES_IMAGE_ALTS, V3_SLIDES_IMAGES } from "@/lib/footwear";
import {
  ALIEN_NEON_GREEN_LABEL,
  FOOTWEAR_PRIMARY_COLORS,
  footwearColorLabel,
  footwearColorSwatch,
} from "@/lib/footwearColors";
import { footwearImageRecolor } from "@/lib/footwearRanking";
import { V3_SLIDES_360, spin360FrameSrc } from "@/lib/spin360";

export default function DevV3GalleryClient() {
  const [color, setColor] = useState<string>("black");

  // Explicit union so splicing the 360 slide doesn't widen from image-only inference.
  const galleryMedia = useMemo(() => {
    const items: Array<{
      type: "image" | "spin360";
      src: string;
      alt: string;
      spin360?: typeof V3_SLIDES_360;
    }> = V3_SLIDES_IMAGES.map((src) => ({
      type: "image" as const,
      src,
      alt: V3_SLIDES_IMAGE_ALTS[src] || "Voronyz Recovery Air Slides",
    }));
    items.splice(1, 0, {
      type: "spin360",
      src: spin360FrameSrc(V3_SLIDES_360, 0),
      alt: "Voronyz Recovery Air Slides 360° view — drag to spin",
      spin360: V3_SLIDES_360,
    });
    return items;
  }, []);

  const imageRecolor = footwearImageRecolor(color);

  return (
    <main className="min-h-screen bg-neutral-100 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-2 text-lg font-semibold text-neutral-900">
          V3 gallery harness
        </h1>
        <p className="mb-4 text-sm text-neutral-600">
          Hero → 360 → remaining photos. Pick a body color to live-recolor every
          still and the 360° viewer ({ALIEN_NEON_GREEN_LABEL}, White, sold-out
          Pink/Bisque). Stage stays untinted white.
        </p>

        <div
          className="mb-6 flex flex-wrap items-center gap-2"
          role="radiogroup"
          aria-label="Body color"
        >
          {FOOTWEAR_PRIMARY_COLORS.map((swatch) => {
            const selected = color === swatch;
            return (
              <button
                key={swatch}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={footwearColorLabel(swatch)}
                onClick={() => setColor(swatch)}
                className={`h-9 w-9 rounded-full ring-2 transition ${
                  selected
                    ? "ring-neutral-900 ring-offset-2"
                    : "ring-black/15 hover:ring-black/40"
                }`}
                style={{ backgroundColor: footwearColorSwatch(swatch) }}
              />
            );
          })}
          <span className="ml-2 text-sm font-medium text-neutral-800">
            {footwearColorLabel(color)}
          </span>
        </div>

        <V3Gallery
          key={galleryMedia.map((m) => m.src).join("|")}
          media={galleryMedia}
          fit="contain"
          imageRecolor={imageRecolor}
          spinRecolor={imageRecolor}
        />
      </div>
    </main>
  );
}
