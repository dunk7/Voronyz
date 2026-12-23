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

export default function DevV3GalleryClient() {
  const [color, setColor] = useState<string>("black");

  const galleryMedia = useMemo(() => {
    return V3_SLIDES_IMAGES.map((src) => ({
      type: "image" as const,
      src,
      alt: V3_SLIDES_IMAGE_ALTS[src] || "Voronyz Recovery Air Slides",
    }));
  }, []);

  const imageRecolor = footwearImageRecolor(color);

  return (
    <main className="min-h-screen bg-neutral-100 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-2 text-lg font-semibold text-neutral-900">
          V3 gallery harness
        </h1>
        <p className="mb-4 text-sm text-neutral-600">
          Pure-white 8-angle Cycles studio set only (legacy grey 360 removed).
          Green/White use dedicated color folders ({ALIEN_NEON_GREEN_LABEL}).
          Stage stays untinted white.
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
                    : "ring-transparent hover:ring-neutral-300"
                }`}
                style={{ backgroundColor: footwearColorSwatch(swatch) }}
              />
            );
          })}
        </div>

        <V3Gallery
          media={galleryMedia}
          imageRecolor={imageRecolor}
          fit="contain"
        />
      </div>
    </main>
  );
}
