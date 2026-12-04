"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useMemo,
  useState,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from "react";
import V3Gallery from "@/components/V3Gallery";
import { bisqueImagesForSlug, isBisqueColorKey } from "@/lib/bisqueFootwear";
import {
  FOOTWEAR_CATALOG,
  isBlackSlipOnColor,
  slipOnsImagesForColor,
} from "@/lib/footwear";
import {
  colorToCss,
  footwearImageRecolor,
  footwearSwatches,
  formatUsdFromCents,
} from "@/lib/footwearRanking";

type HomeProductSpotlightProps = {
  slug: string;
  /** Prefer shorter image lists on the homepage for faster swipe. */
  maxImages?: number;
  className?: string;
};

function colorLabel(color: string): string {
  const key = color.trim();
  if (key.startsWith("#")) {
    if (key.toLowerCase() === "#007fff") return "Azure";
    return "Custom";
  }
  if (isBisqueColorKey(key)) return "Bisque";
  return key.charAt(0).toUpperCase() + key.slice(1);
}

export default function HomeProductSpotlight({
  slug,
  maxImages = 6,
  className = "",
}: HomeProductSpotlightProps) {
  const router = useRouter();
  const item = FOOTWEAR_CATALOG.find(
    (product) => product.slug.trim().toLowerCase() === slug.trim().toLowerCase(),
  );
  const colors = footwearSwatches(slug);
  const [selectedColor, setSelectedColor] = useState<string | undefined>(
    colors[0],
  );
  const pointerStart = useRef<{ x: number; y: number } | null>(null);

  const images = useMemo(() => {
    if (!item) return [] as string[];
    let list = [...item.images];
    if (slug.trim().toLowerCase() === "slip-ons") {
      // Black → scrollable studio gallery; other colors → one square hero.
      list = slipOnsImagesForColor(list, selectedColor);
      return list.slice(
        0,
        isBlackSlipOnColor(selectedColor) ? maxImages : 1,
      );
    }
    if (isBisqueColorKey(selectedColor)) {
      const bisqueShots = bisqueImagesForSlug(slug);
      if (bisqueShots.length > 0) return bisqueShots.slice(0, 1);
    }
    // Other footwear: keep a short gallery on black; collapse to the cover when
    // previewing a non-black swatch so shoppers aren't scrolling black shoes.
    const isBlack =
      !selectedColor || selectedColor.trim().toLowerCase() === "black";
    return list.slice(0, isBlack ? maxImages : 1);
  }, [item, maxImages, selectedColor, slug]);

  const media = useMemo(() => {
    const items: Array<{
      type: "image" | "video";
      src: string;
      alt?: string;
      poster?: string;
    }> = images.map((src) => ({
      type: "image" as const,
      src,
      alt: item?.name ?? "Voronyz footwear",
    }));
    // Slip Ons black gallery: motion clip as one of the last scroll frames.
    if (
      slug.trim().toLowerCase() === "slip-ons" &&
      isBlackSlipOnColor(selectedColor) &&
      images.length > 1
    ) {
      items.push({
        type: "video",
        src: "/products/slip-ons/C1150.mp4",
        alt: "Slip Ons in motion",
        poster: "/products/slip-ons/InShot_20260405_203151152.jpg",
      });
    }
    return items;
  }, [images, item?.name, selectedColor, slug]);

  if (!item) return null;

  const href =
    selectedColor != null
      ? `/products/${item.slug}?primary=${encodeURIComponent(selectedColor)}`
      : `/products/${item.slug}`;
  const imageRecolor = footwearImageRecolor(selectedColor);

  /** Tap (not swipe) on the product image opens the listing; gallery chrome stays interactive. */
  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    if (target.closest("button, a, [role='button']")) {
      pointerStart.current = null;
      return;
    }
    pointerStart.current = { x: e.clientX, y: e.clientY };
  }

  function handlePointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    const target = e.target as HTMLElement;
    if (target.closest("button, a, [role='button']")) return;
    const dx = Math.abs(e.clientX - start.x);
    const dy = Math.abs(e.clientY - start.y);
    if (dx < 10 && dy < 10) router.push(href);
  }

  return (
    <article
      className={`home-product-spotlight ${className}`}
      aria-labelledby={`spotlight-${item.slug}-heading`}
    >
      <div className="mx-auto max-w-3xl">
        <div
          className="relative cursor-pointer overflow-hidden rounded-2xl bg-neutral-50 ring-1 ring-black/5 transition hover:ring-black/15 sm:rounded-3xl"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            pointerStart.current = null;
          }}
        >
          <V3Gallery
            key={`${item.slug}-${selectedColor ?? "default"}-${media.map((m) => m.src).join("|")}`}
            media={media}
            aspect="square"
            fit="contain"
            imageRecolor={imageRecolor}
            className="[&>div:first-of-type]:rounded-2xl sm:[&>div:first-of-type]:rounded-3xl [&>div:first-of-type]:ring-0"
          />
        </div>

        <div className="mt-5 px-0.5 sm:mt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id={`spotlight-${item.slug}-heading`}
              className="text-2xl font-semibold tracking-tight text-neutral-900 sm:text-[1.75rem]"
            >
              <Link
                href={href}
                className="rounded-sm text-inherit no-underline transition-colors hover:text-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
              >
                {item.name}
              </Link>
            </h2>
            <p className="text-sm font-medium text-neutral-500 tabular-nums">
              {formatUsdFromCents(item.priceCents)}
            </p>
          </div>

          <p className="mt-2 max-w-xl text-base leading-relaxed text-neutral-600">
            {item.description}
          </p>

          {colors.length > 0 ? (
            <div
              className="mt-4 flex flex-wrap items-center gap-2.5"
              role="listbox"
              aria-label={`${item.name} colors`}
            >
              {colors.map((color) => {
                const selected =
                  (selectedColor ?? colors[0])?.trim().toLowerCase() ===
                  color.trim().toLowerCase();
                const css = colorToCss(color);
                const isLight =
                  color.trim().toLowerCase() === "white" ||
                  isBisqueColorKey(color);
                return (
                  <button
                    key={color}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    aria-label={colorLabel(color)}
                    title={colorLabel(color)}
                    onClick={() => setSelectedColor(color)}
                    className={`h-7 w-7 rounded-full transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 ${
                      selected
                        ? "scale-110 ring-2 ring-neutral-900 ring-offset-2"
                        : "ring-1 ring-black/15 hover:scale-105"
                    } ${isLight ? "shadow-inner" : ""}`}
                    style={{ backgroundColor: css }}
                  />
                );
              })}
              <span className="ml-1 text-xs text-neutral-400">
                {colorLabel(selectedColor ?? colors[0])}
                <span className="hidden sm:inline"> · tap a dot to preview</span>
              </span>
            </div>
          ) : null}

          <div className="mt-6">
            <Link
              href={href}
              className="inline-flex h-11 items-center justify-center rounded-md bg-neutral-900 px-7 text-sm font-medium text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
            >
              Shop {item.name}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
