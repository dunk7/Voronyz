import type { Metadata } from "next";
import {
  getHiddenGalleryPhotoIds,
  listVisibleCatalogPhotos,
} from "@/lib/galleryHidden";
import { listApprovedGalleryPhotosSafe } from "@/lib/listApprovedGalleryPhotosSafe";
import CustomerReviewsSection from "@/components/reviews/CustomerReviewsSection";
import GalleryGrid from "./GalleryGrid";

export const metadata: Metadata = {
  title: "Voronyz — Gallery",
  description:
    "Voronyz gallery — moments with 3D-printed footwear, places, and people from voronyz.com.",
  alternates: { canonical: "/gallery" },
};

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const [approvedReviews, hiddenIds] = await Promise.all([
    listApprovedGalleryPhotosSafe(100),
    getHiddenGalleryPhotoIds(),
  ]);
  const photos = [
    ...approvedReviews.map((p) => ({
      id: p.id,
      src: p.src,
      alt: p.alt,
      caption: p.caption,
      layout: "square" as const,
      unoptimized: true,
    })),
    ...listVisibleCatalogPhotos(hiddenIds).map((p) => ({
      id: p.id,
      src: p.src,
      alt: p.alt,
      caption: p.caption,
      layout: p.layout,
      unoptimized: false,
    })),
  ];
  const count = photos.length;

  return (
    <div className="studio-white-page bg-[#FFFFFF] min-h-[80vh]">
      <div className="container py-10 lg:py-14">
        <div className="mb-8 lg:mb-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-[#111111]">
                Gallery
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#374151]">
                Real Voronyz footwear, apparel, and moments — studio shots and
                wear in the world.
              </p>
            </div>
            <span className="text-xs font-bold tabular-nums text-[#374151]">
              {count} photo{count === 1 ? "" : "s"}
            </span>
          </div>
          <div className="mt-6 h-px bg-neutral-200" />
        </div>

        <GalleryGrid photos={photos} />

        <div className="mt-16 lg:mt-20">
          <CustomerReviewsSection tone="light" />
        </div>
      </div>
    </div>
  );
}
