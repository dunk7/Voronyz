"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import SoftImage from "@/components/ui/SoftImage";
import LogoLoader from "@/components/ui/LogoLoader";
import type { FootwearListProduct } from "@/lib/footwear";
import { sortFootwearForTab } from "@/lib/footwearRanking";
import { TRAIL_MIX_SLUG } from "@/lib/trailMix";

type BrowseProduct = FootwearListProduct;

type FootwearBrowseProps = {
  products: BrowseProduct[];
  getImages: (p: BrowseProduct) => { cover: string; alt?: string };
  /** Home embeds the same shop near the bottom of the page. */
  variant?: "page" | "home";
  heading?: string;
  /**
   * Prefer a single crisp cover (no swipe gallery / dots) and dark card stage
   * so Recovery Air Slides never sticks on a grey placeholder.
   */
  crispCovers?: boolean;
};

/** Clean homepage / grid labels (Nike-style, no odd possessives). */
const HOME_DISPLAY_NAMES: Record<string, string> = {
  "v3-slides": "Recovery Air Slides",
  "slip-ons": "Slip-Ons",
  dragonfly: "Dragonflies",
  gators: "The Gators",
};

const CARD_IMAGE_SIZES =
  "(max-width: 640px) 50vw, (max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw";

function uniqueGalleryImages(
  cover: string,
  alt: string | undefined,
  extras: string[] | null | undefined,
): string[] {
  const seen = new Set<string>();
  const images: string[] = [];
  for (const src of [cover, alt, ...(extras ?? [])]) {
    const trimmed = (src || "").trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    images.push(trimmed);
  }
  return images;
}

function CardGallery({
  images,
  name,
  soldOut,
  navigating,
  priority,
  onOpen,
  darkStage = false,
}: {
  images: string[];
  name: string;
  soldOut: boolean;
  navigating: boolean;
  priority: boolean;
  onOpen: () => void;
  darkStage?: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const canSwipe = images.length > 1;

  const syncIndex = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller || scroller.clientWidth === 0) return;
    const next = Math.round(scroller.scrollLeft / scroller.clientWidth);
    setActiveIndex(Math.max(0, Math.min(images.length - 1, next)));
  }, [images.length]);

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    pointerStart.current = { x: e.clientX, y: e.clientY };
    swiped.current = false;
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const start = pointerStart.current;
    if (!start) return;
    const dx = Math.abs(e.clientX - start.x);
    const dy = Math.abs(e.clientY - start.y);
    if (dx > 8 && dx > dy) swiped.current = true;
  }

  function handlePointerUp() {
    pointerStart.current = null;
  }

  function handleClick(e: MouseEvent<HTMLDivElement>) {
    if (swiped.current) {
      e.preventDefault();
      e.stopPropagation();
      swiped.current = false;
      return;
    }
    onOpen();
  }

  function goTo(index: number) {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollTo({ left: index * scroller.clientWidth, behavior: "smooth" });
    setActiveIndex(index);
  }

  return (
    <div
      className={`relative aspect-square w-full overflow-hidden rounded-2xl ring-1 ring-white/10 ${
        darkStage ? "bg-neutral-950" : "bg-neutral-50"
      } ${navigating ? "brightness-90" : ""}`}
    >
      <div
        ref={scrollerRef}
        className={`no-scrollbar flex h-full w-full ${
          canSwipe ? "snap-x snap-mandatory overflow-x-auto" : "overflow-hidden"
        }`}
        onScroll={canSwipe ? syncIndex : undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen();
          }
        }}
        tabIndex={0}
        role="link"
        aria-label={`${name} photos`}
      >
        {images.map((src, index) => (
          <div
            key={`${src}-${index}`}
            className="relative h-full w-full shrink-0 snap-center"
          >
            <SoftImage
              src={src}
              alt={index === 0 ? name : `${name} – view ${index + 1}`}
              fill
              className="object-contain object-center"
              sizes={CARD_IMAGE_SIZES}
              priority={priority && index === 0}
              loading={priority && index === 0 ? undefined : "lazy"}
              showLogoPlaceholder={index === 0 && !darkStage}
              placeholderTone={darkStage ? "light" : "dark"}
            />
          </div>
        ))}
      </div>

      {soldOut ? (
        <div className="pointer-events-none absolute left-3 top-3 z-10">
          <span className="rounded-full bg-neutral-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white shadow-sm">
            Sold Out
          </span>
        </div>
      ) : null}

      {canSwipe ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-10 flex justify-center gap-1.5">
          {images.map((src, index) => (
            <button
              key={`dot-${src}-${index}`}
              type="button"
              aria-label={`Show ${name} photo ${index + 1}`}
              aria-current={index === activeIndex}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                goTo(index);
              }}
              className={`pointer-events-auto h-1.5 rounded-full transition-all ${
                index === activeIndex ? "w-4 bg-neutral-900" : "w-1.5 bg-neutral-900/35"
              }`}
            />
          ))}
        </div>
      ) : null}

      {navigating ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/25 backdrop-blur-[2px]">
          <LogoLoader size="sm" tone="light" showBar={false} className="!gap-0" />
        </div>
      ) : null}
    </div>
  );
}

function RankCard({
  product,
  cover,
  alt,
  rank,
  crispCovers,
}: {
  product: BrowseProduct;
  cover: string;
  alt?: string;
  rank: number;
  crispCovers?: boolean;
}) {
  const router = useRouter();
  const [navigating, setNavigating] = useState(false);
  const slugKey = (product.slug || "").trim().toLowerCase();
  const soldOut = slugKey === TRAIL_MIX_SLUG;
  const href = `/products/${product.slug}`;
  const displayName = HOME_DISPLAY_NAMES[slugKey] ?? product.name;
  const images = useMemo(() => {
    if (crispCovers) {
      // Single cover only — no swipe dots over a grey stage while decoding.
      return cover ? [cover] : [];
    }
    return uniqueGalleryImages(cover, alt, product.images);
  }, [cover, alt, product.images, crispCovers]);

  function openProduct() {
    if (navigating) return;
    setNavigating(true);
    router.push(href);
  }

  return (
    <article className="footwear-browse-item transition-transform duration-200 active:scale-[0.99]">
      <CardGallery
        images={images}
        name={displayName}
        soldOut={soldOut}
        navigating={navigating}
        priority={rank < 4}
        onOpen={openProduct}
        darkStage={Boolean(crispCovers)}
      />
      <Link
        href={href}
        onClick={(e) => {
          e.preventDefault();
          openProduct();
        }}
        className={`mt-3 block px-0.5 outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black ${
          navigating ? "pointer-events-none" : ""
        }`}
      >
        <h2 className="text-[15px] font-semibold leading-snug tracking-tight text-white line-clamp-2">
          {displayName}
        </h2>
      </Link>
    </article>
  );
}

export default function FootwearBrowse({
  products,
  getImages,
  variant = "page",
  heading,
  crispCovers = false,
}: FootwearBrowseProps) {
  const ranked = useMemo(() => sortFootwearForTab(products, "trending"), [products]);
  const isHome = variant === "home";
  const title = heading ?? (isHome ? "Advanced Footwear" : "Footwear");
  const TitleTag = isHome ? "h2" : "h1";

  return (
    <section
      className={
        isHome
          ? "overflow-hidden rounded-3xl bg-black text-white ring-1 ring-black/10"
          : "bg-black text-white"
      }
      aria-labelledby={isHome ? "advanced-footwear-heading" : "footwear-browse-heading"}
    >
      <div
        className={`mx-auto w-full px-3 pb-12 pt-8 sm:px-5 sm:pt-10 ${
          isHome || crispCovers
            ? "max-w-3xl sm:pb-10"
            : "max-w-6xl sm:pb-14"
        }`}
      >
        <TitleTag
          id={isHome ? "advanced-footwear-heading" : "footwear-browse-heading"}
          className={
            isHome
              ? "home-display-glow text-4xl font-semibold leading-none tracking-tight text-white sm:text-5xl md:text-6xl"
              : "text-[2.65rem] font-bold leading-none tracking-tight sm:text-5xl"
          }
        >
          {title}
        </TitleTag>

        <div
          className={
            isHome || crispCovers
              ? "mt-6 grid grid-cols-2 gap-4 sm:gap-6"
              : "mt-6 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 xl:grid-cols-4"
          }
          role="list"
        >
          {ranked.map((product, index) => {
            const { cover, alt } = getImages(product);
            return (
              <div key={product.id} role="listitem">
                <RankCard
                  product={product}
                  cover={cover}
                  alt={alt}
                  rank={index + 1}
                  crispCovers={crispCovers || isHome}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
