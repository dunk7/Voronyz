import Image from "next/image";
import {
  galleryPhotoFit,
  galleryPhotoLayout,
  type GalleryPhotoLayout,
} from "@/lib/gallery";
import GalleryUploadClient from "./GalleryUploadClient";

export type GalleryGridPhoto = {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  layout?: GalleryPhotoLayout;
  fit?: "contain" | "cover";
  unoptimized?: boolean;
};

function tileClass(layout: GalleryPhotoLayout): string {
  switch (layout) {
    case "featured":
      return "col-span-2 row-span-2 aspect-[4/5] sm:aspect-[3/4] md:aspect-auto md:min-h-[28rem]";
    case "wide":
      return "col-span-2 aspect-[16/10] sm:aspect-[2/1]";
    case "tall":
      return "row-span-2 aspect-[3/4] md:aspect-auto md:min-h-[28rem]";
    default:
      return "aspect-square";
  }
}

function imageSizes(layout: GalleryPhotoLayout): string {
  switch (layout) {
    case "featured":
    case "wide":
      return "(max-width: 768px) 100vw, 50vw";
    case "tall":
      return "(max-width: 768px) 50vw, 25vw";
    default:
      return "(max-width: 768px) 50vw, 25vw";
  }
}

export default function GalleryGrid({ photos }: { photos: GalleryGridPhoto[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4 lg:gap-4">
      <div className="relative aspect-square overflow-hidden rounded-[2px] bg-[#FFFFFF] ring-1 ring-black/5">
        <GalleryUploadClient />
      </div>

      {photos.map((photo, index) => {
        const layout = galleryPhotoLayout(photo);
        const fit = galleryPhotoFit(photo);
        return (
          <figure
            key={photo.id}
            className={`group relative overflow-hidden rounded-[2px] bg-[#FFFFFF] ring-1 ring-black/5 ${tileClass(layout)}`}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              className={`${fit === "cover" ? "object-cover" : "object-contain"} p-0 transition duration-500 group-hover:scale-[1.02]`}
              sizes={imageSizes(layout)}
              priority={index < 2}
              unoptimized={photo.unoptimized}
            />
            {photo.caption ? (
              <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent px-3 pb-3 pt-10 text-[10px] font-bold uppercase tracking-[0.18em] text-white sm:text-[11px]">
                {photo.caption}
              </figcaption>
            ) : null}
          </figure>
        );
      })}
    </div>
  );
}
