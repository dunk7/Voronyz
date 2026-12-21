"use client";

import Link from "next/link";
import { useMemo } from "react";
import SoftImage from "@/components/ui/SoftImage";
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
   * Prefer a single crisp cover and dark card stage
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

/**
 * All Footwear grid card — one crisp cover, whole card is a native Link.
 * No nested horizontal scrollers or pointer drag handlers (those trapped
 * vertical page scroll on mobile).
 */
function RankCard({
  product,
  cover,
  rank,
  darkStage,
}: {
  product: BrowseProduct;
  cover: string;
  rank: number;
  darkStage?: boolean;
}) {
  const slugKey = (product.slug || "").trim().toLowerCase();
  const soldOut = slugKey === TRAIL_MIX_SLUG;
  const href = `/products/${product.slug}`;
  const displayName = HOME_DISPLAY_NAMES[slugKey] ?? product.name;

  return (
    <article className="footwear-browse-item transition-transform duration-200 active:scale-[0.99]">
      <Link
        href={href}
        className="group block outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
        aria-label={`Shop ${displayName}`}
      >
        <div
          className={`relative aspect-square w-full overflow-hidden rounded-2xl ring-1 ring-white/10 transition group-hover:ring-white/25 ${
            darkStage ? "bg-neutral-950" : "bg-neutral-50"
          }`}
        >
          {cover ? (
            <SoftImage
              src={cover}
              alt={displayName}
              fill
              className="object-contain object-center transition duration-300 group-hover:scale-[1.02]"
              sizes={CARD_IMAGE_SIZES}
              priority={rank < 4}
              loading={rank < 4 ? undefined : "lazy"}
              showLogoPlaceholder={!darkStage}
              placeholderTone={darkStage ? "light" : "dark"}
            />
          ) : null}

          {soldOut ? (
            <div className="pointer-events-none absolute left-3 top-3 z-10">
              <span className="rounded-full bg-neutral-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white shadow-sm">
                Sold Out
              </span>
            </div>
          ) : null}
        </div>

        <div className="mt-3 px-0.5">
          <h2 className="text-[15px] font-semibold leading-snug tracking-tight text-white line-clamp-2 transition-colors group-hover:text-white/90">
            {displayName}
          </h2>
        </div>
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
            const { cover } = getImages(product);
            return (
              <div key={product.id} role="listitem">
                <RankCard
                  product={product}
                  cover={cover}
                  rank={index + 1}
                  darkStage={Boolean(crispCovers || isHome)}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
