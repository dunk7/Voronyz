"use client";

import { Suspense, useMemo, useState, type ReactNode } from "react";
import AddToCart, { type AddToCartProps } from "@/components/cart/AddToCart";
import V3Gallery from "@/components/V3Gallery";
import LogoLoader from "@/components/ui/LogoLoader";
import { slipOnsImagesForColor } from "@/lib/footwear";
import { footwearImageRecolor } from "@/lib/footwearRanking";
import type { Spin360Config } from "@/lib/spin360";

type Media = {
  type: "image" | "video" | "spin360";
  src: string;
  alt?: string;
  poster?: string;
  spin360?: Spin360Config;
};

/**
 * Product gallery + buy column. When `colorImages` is set, choosing a
 * swatch swaps the gallery to that color’s shots (typically front, then back).
 */
export default function PdpGalleryBuyBox({
  media,
  colorImages,
  leadWhiteSlipOns = false,
  fit,
  galleryClassName,
  addToCartProps,
  footer,
  children,
}: {
  media: Media[];
  colorImages?: Record<string, string[]>;
  /** When true (Slip Ons), fall back to per-color hero logic if colorImages is unset. */
  leadWhiteSlipOns?: boolean;
  fit: "cover" | "contain";
  galleryClassName?: string;
  addToCartProps: AddToCartProps;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const [color, setColor] = useState<string | undefined>(undefined);

  const galleryMedia = useMemo(() => {
    const videos = media.filter((item) => item.type === "video");
    if (color && colorImages) {
      const shots = colorImages[color.trim().toLowerCase()];
      if (shots && shots.length > 0) {
        const alt = media[0]?.alt;
        const imageMedia = shots.map((src) => ({
          type: "image" as const,
          src,
          alt,
        }));
        // Slip Ons black multi-shot gallery keeps the motion clip near the end.
        // Single-frame color heroes stay image-only so they don't scroll.
        if (leadWhiteSlipOns && imageMedia.length > 1 && videos.length > 0) {
          return [...imageMedia, ...videos];
        }
        return imageMedia;
      }
    }
    if (leadWhiteSlipOns) {
      const images = media.filter((item) => item.type === "image");
      const ordered = slipOnsImagesForColor(
        images.map((item) => item.src),
        color,
      );
      const bySrc = new Map(images.map((item) => [item.src, item]));
      const imageMedia: Media[] = ordered.map((src) => {
        const existing = bySrc.get(src);
        if (existing) return existing;
        return { type: "image", src, alt: media[0]?.alt };
      });
      // Color hero is a single frame — skip the motion clip so the gallery doesn't scroll.
      if (color && imageMedia.length === 1) return imageMedia;
      return [...imageMedia, ...videos];
    }
    return media;
  }, [color, colorImages, leadWhiteSlipOns, media]);

  // Prefer a real product photo (never the 360 frame) for cart / share cover.
  const coverImage =
    galleryMedia.find((item) => item.type === "image")?.src ??
    addToCartProps.coverImage ??
    media.find((item) => item.type === "image")?.src ??
    media[0]?.src ??
    "";

  // Real per-color photos (apparel / filament) already match the swatch —
  // only recolor black footwear studio shots when we don't have color-specific media.
  const hasColorPhotos =
    !!color &&
    !!colorImages?.[color.trim().toLowerCase()]?.length;
  const imageRecolor = hasColorPhotos
    ? { kind: "none" as const }
    : footwearImageRecolor(color);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 xl:gap-12 items-start">
      <div className="lg:col-span-8">
        <div className="lg:rounded-none -mx-0 sm:mx-0">
          <V3Gallery
            key={`${color ?? "default"}-${imageRecolor.kind}`}
            media={galleryMedia}
            aspect="square"
            fit={fit}
            imageRecolor={imageRecolor}
            className={galleryClassName}
          />
        </div>
      </div>
      <div className="lg:col-span-4 px-4 sm:px-6 lg:px-0">
        <div className="lg:sticky lg:top-20 space-y-5">
          {children}
          <Suspense
            fallback={
              <div className="h-[48px] rounded-full bg-neutral-100 flex items-center justify-center">
                <LogoLoader size="sm" showBar={false} className="!gap-0 scale-75" />
              </div>
            }
          >
            <AddToCart
              {...addToCartProps}
              coverImage={coverImage}
              onPrimaryColorChange={setColor}
            />
          </Suspense>
          {footer}
        </div>
      </div>
    </div>
  );
}
