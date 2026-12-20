"use client";

import V3Gallery from "@/components/V3Gallery";
import { V3_SLIDES_IMAGE_ALTS, V3_SLIDES_IMAGES } from "@/lib/footwear";
import { V3_SLIDES_360, spin360FrameSrc } from "@/lib/spin360";

export default function DevV3GalleryClient() {
  // Explicit union so splicing the 360 slide doesn't widen from image-only inference.
  const galleryMedia: Array<{
    type: "image" | "spin360";
    src: string;
    alt: string;
    spin360?: typeof V3_SLIDES_360;
  }> = V3_SLIDES_IMAGES.map((src) => ({
    type: "image" as const,
    src,
    alt: V3_SLIDES_IMAGE_ALTS[src] || "Voronyz V3 Slides",
  }));
  galleryMedia.splice(1, 0, {
    type: "spin360",
    src: spin360FrameSrc(V3_SLIDES_360, 0),
    alt: "Voronyz V3 Slides 360° view — drag to spin",
    spin360: V3_SLIDES_360,
  });

  return (
    <main className="min-h-screen bg-neutral-100 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-2 text-lg font-semibold text-neutral-900">
          V3 gallery harness
        </h1>
        <p className="mb-6 text-sm text-neutral-600">
          Hero → 360 → remaining photos. Confirm spin works and you can leave
          the 360 slide via arrows, edge swipe, or flick.
        </p>
        <V3Gallery media={galleryMedia} fit="contain" />
      </div>
    </main>
  );
}
