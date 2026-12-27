"use client";

import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import AddToCart, { type AddToCartProps } from "@/components/cart/AddToCart";
import V3Gallery from "@/components/V3Gallery";
import LogoLoader from "@/components/ui/LogoLoader";
import { apparelImageAlt, isApparelSlug } from "@/lib/apparel";
import { isCelticMistSlug } from "@/lib/celticMist";
import {
  footwearShowroomImageAlt,
  slipOnsImagesForColor,
} from "@/lib/footwear";
import { footwearImageRecolor } from "@/lib/footwearRanking";
import {
  spin360ConfigForColorway,
  spin360FrameSrc,
  spin360IsPrecolored,
  type Spin360Config,
} from "@/lib/spin360";

type Media = {
  type: "image" | "video" | "spin360";
  src: string;
  alt?: string;
  poster?: string;
  spin360?: Spin360Config;
};

/** Swap 360 masters (V3 Slides / Dragonflies) to the matching full-color colorway set. */
function applySpinColorway(items: Media[], color?: string | null): Media[] {
  return items.map((item) => {
    if (item.type !== "spin360" || !item.spin360) return item;
    const config = spin360ConfigForColorway(item.spin360, color);
    if (config === item.spin360) return item;
    return {
      ...item,
      src: spin360FrameSrc(config, 0),
      spin360: config,
    };
  });
}

/**
 * Product gallery + buy column. When `colorImages` / `colorMedia` is set,
 * choosing a swatch swaps the gallery to that color’s shots (and optional
 * video / 360 for digital-file shoe flavors).
 */
export default function PdpGalleryBuyBox({
  media,
  colorImages,
  colorMedia,
  initialColor,
  leadWhiteSlipOns = false,
  fit,
  galleryClassName,
  addToCartProps,
  footer,
  children,
}: {
  media: Media[];
  colorImages?: Record<string, string[]>;
  /** Full per-flavor galleries (images + video + 360). Wins over colorImages. */
  colorMedia?: Record<string, Media[]>;
  /**
   * Optional server hint. Prefer `?color=` / `?primary=` from the URL on the
   * client so the PDP can stay statically generated (no server searchParams).
   */
  initialColor?: string;
  /** When true (Sport Clogs), fall back to per-color hero logic if colorImages is unset. */
  leadWhiteSlipOns?: boolean;
  fit: "cover" | "contain";
  galleryClassName?: string;
  addToCartProps: AddToCartProps;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const searchParams = useSearchParams();
  const urlColor = (
    searchParams.get("color") ||
    searchParams.get("primary") ||
    ""
  )
    .trim()
    .toLowerCase();
  const deepLinkColor = urlColor || initialColor?.trim().toLowerCase() || undefined;

  const [color, setColor] = useState<string | undefined>(deepLinkColor);

  useEffect(() => {
    if (!deepLinkColor) return;
    setColor((prev) => (prev === deepLinkColor ? prev : deepLinkColor));
  }, [deepLinkColor]);

  const galleryMedia = useMemo(() => {
    const key = color?.trim().toLowerCase();
    let next: Media[];
    if (key && colorMedia?.[key]?.length) {
      next = colorMedia[key]!;
    } else {
      const videos = media.filter((item) => item.type === "video");
      const spins = media.filter((item) => item.type === "spin360");
      /** Lifestyle stills (e.g. mist bottle spraying Dragonflies) live on `media`, not in colorMaps. */
      const colorSrcSet = new Set(
        Object.values(colorImages ?? {}).flatMap((shots) => shots ?? []),
      );
      const lifestyleExtras = media.filter(
        (item) =>
          item.type === "image" &&
          !colorSrcSet.has(item.src) &&
          !/\/images\/showroom\//.test(item.src),
      );
      /** Keep 360 in the gallery so color swaps still show a live spin viewer. */
      const withSpin = (items: Media[]) => {
        if (spins.length === 0) return items;
        const withoutSpin = items.filter((item) => item.type !== "spin360");
        // Match PDP convention: hero first, then photos/videos, 360 last.
        if (withoutSpin.length === 0) return [...spins];
        return [...withoutSpin, ...spins];
      };

      if (key && colorImages) {
        const shots = colorImages[key];
        if (shots && shots.length > 0) {
          const productName =
            addToCartProps.productName?.replace(/^Voronyz\s+/i, "").trim() ||
            media[0]?.alt?.replace(/^Voronyz\s+/i, "").split("—")[0]?.trim() ||
            "product";
          const apparelProduct = isApparelSlug(addToCartProps.productSlug);
          const imageMedia = shots.map((src) => {
            const apparel = apparelProduct || /\/products\/apparel\//.test(src);
            return {
              type: "image" as const,
              src,
              alt: apparel
                ? apparelImageAlt(src, productName, key)
                : footwearShowroomImageAlt(src, productName),
            };
          });
          // Sport Clogs black multi-shot gallery keeps the motion clip near the end.
          // Single-frame color heroes stay image-only so they don't scroll.
          if (leadWhiteSlipOns && imageMedia.length > 1 && videos.length > 0) {
            next = withSpin([...imageMedia, ...videos, ...lifestyleExtras]);
          } else if (!leadWhiteSlipOns || imageMedia.length > 1) {
            // Dedicated color heroes: keep lifestyle + 360 when the product has them.
            next = withSpin([...imageMedia, ...lifestyleExtras]);
          } else {
            next = imageMedia;
          }
        } else {
          next = media;
        }
      } else if (leadWhiteSlipOns) {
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
        next =
          color && imageMedia.length === 1
            ? imageMedia
            : withSpin([...imageMedia, ...videos]);
      } else {
        next = media;
      }
    }
    return applySpinColorway(next, color);
  }, [
    addToCartProps.productName,
    addToCartProps.productSlug,
    color,
    colorImages,
    colorMedia,
    leadWhiteSlipOns,
    media,
  ]);

  // Prefer a real product photo (never the 360 frame) for cart / share cover.
  const coverImage =
    galleryMedia.find((item) => item.type === "image")?.src ??
    addToCartProps.coverImage ??
    media.find((item) => item.type === "image")?.src ??
    media[0]?.src ??
    "";

  // Real per-color / per-shoe media already matches the selection — skip still
  // recolor. Pre-baked green/white 360 frames skip live canvas recolor too.
  // Celtic Mist bottles are full-color studio shots (scent names are not
  // footwear colorways) — never run them through the shoe recolor pipeline.
  const celticMistStudio = isCelticMistSlug(addToCartProps.productSlug);
  const hasColorPhotos =
    !!color &&
    (!!colorMedia?.[color.trim().toLowerCase()]?.length ||
      !!colorImages?.[color.trim().toLowerCase()]?.length);
  const activeSpin = galleryMedia.find((item) => item.type === "spin360")?.spin360;
  const spinRecolor =
    celticMistStudio || (activeSpin && spin360IsPrecolored(activeSpin))
      ? ({ kind: "none" } as const)
      : footwearImageRecolor(color);
  const imageRecolor =
    celticMistStudio || hasColorPhotos
      ? { kind: "none" as const }
      : footwearImageRecolor(color);

  const forceWhiteStage = fit === "contain";
  const isApparel = isApparelSlug(addToCartProps.productSlug);
  // Celtic Mist: never apply charcoal white-studio silhouette wash.
  // Apparel keeps main's white-only contrast path.
  const skipWhiteStudio = celticMistStudio;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 xl:gap-12 items-start">
      <div className="lg:col-span-8">
        {/*
          Reserve square stage height (+ desktop thumb strip min-height inside
          V3Gallery) so Slow 4G hydration cannot collapse the gallery column.
          Apparel uses the same swipe / dots / thumb gallery as footwear —
          no Front|Back toggle chrome.
        */}
        <div
          className="relative -mx-0 w-full bg-white sm:mx-0 min-h-[min(100vw,42rem)] sm:min-h-[calc(min(100vw,48rem)+5.5rem)] lg:min-h-[calc(min(52rem,100%)+5.5rem)]"
          data-pdp-gallery-shell=""
          data-celtic-mist-studio={celticMistStudio ? "" : undefined}
          data-footwear-white-stage={
            forceWhiteStage && !skipWhiteStudio ? "" : undefined
          }
        >
          <V3Gallery
            key={galleryMedia.map((m) => `${m.type}:${m.src}`).join("|")}
            media={galleryMedia}
            aspect="square"
            fit={fit}
            imageRecolor={imageRecolor}
            spinRecolor={spinRecolor}
            whiteStudioContrast={
              skipWhiteStudio
                ? false
                : isApparel
                  ? color?.trim().toLowerCase() === "white"
                  : forceWhiteStage || color?.trim().toLowerCase() === "white"
            }
            apparelStudio={false}
            className={galleryClassName}
          />
        </div>
      </div>
      <div className="lg:col-span-4 px-4 sm:px-6 lg:px-0">
        <div className="lg:sticky lg:top-20 space-y-5">
          {children}
          <Suspense
            fallback={
              <div className="flex min-h-[22rem] items-center justify-center rounded-[2px] bg-neutral-100">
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
