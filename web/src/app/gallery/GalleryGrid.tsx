import Image from "next/image";
import {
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
      <div className="relative aspect-square overflow-hidden rounded-lg bg-neutral-100 ring-1 ring-black/5 sm:rounded-xl">
        <GalleryUploadClient />
      </div>

      {photos.map((photo, index) => {
        const layout = galleryPhotoLayout(photo);
        return (
          <figure
            key={photo.id}
            className={`group relative overflow-hidden rounded-lg bg-neutral-100 ring-1 ring-black/5 sm:rounded-xl ${tileClass(layout)}`}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              className="object-cover transition duration-500 group-hover:scale-[1.03]"
              sizes={imageSizes(layout)}
              priority={index < 2}
              unoptimized={photo.unoptimized}
            />
            {photo.caption ? (
              <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent px-3 pb-3 pt-10 text-[11px] font-medium tracking-wide text-white sm:text-xs">
                {photo.caption}
              </figcaption>
            ) : null}
          </figure>
        );
      })}
    </div>
  );
}
