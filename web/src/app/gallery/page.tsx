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
    "Voronyz gallery — studio renders of 3D-printed footwear and apparel from voronyz.com.",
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
      fit: "cover" as const,
      unoptimized: true,
    })),
    ...listVisibleCatalogPhotos(hiddenIds).map((p) => ({
      id: p.id,
      src: p.src,
      alt: p.alt,
      caption: p.caption,
      layout: p.layout,
      fit: p.fit,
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
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.28em] text-[#374151]">
                Voronyz
              </p>
              <h1 className="text-3xl font-bold uppercase tracking-[0.14em] text-[#111111] sm:text-4xl">
                Gallery
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#374151]">
                Studio renders of Voronyz footwear and apparel — textured
                Dragonflies, boots, runners, slides, clogs, and core pieces.
              </p>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] tabular-nums text-[#374151]">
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
