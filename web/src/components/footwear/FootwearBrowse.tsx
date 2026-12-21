"use client";

import Link from "next/link";
import SoftImage from "@/components/ui/SoftImage";
import type { FootwearListProduct } from "@/lib/footwear";
import {
  SHOWROOM_FOOTWEAR,
  showroomFootwearHref,
  showroomHeroForColor,
  type ShowroomFootwearItem,
} from "@/lib/showroom";

type BrowseProduct = FootwearListProduct;

type FootwearBrowseProps = {
  products: BrowseProduct[];
  getImages: (p: BrowseProduct) => { cover: string; alt?: string };
  /** Home embeds the same shop near the bottom of the page. */
  variant?: "page" | "home";
  heading?: string;
  /** @deprecated Kept for callers — Nike silhouette grid never uses a dark card stage. */
  crispCovers?: boolean;
};

/** Clean Nike-style labels. */
const DISPLAY_NAMES: Record<string, string> = {
  "recovery-air-slides": "Recovery Air Slides",
  "v3-slides": "Recovery Air Slides",
  "slip-ons": "Slip-Ons",
  dragonfly: "Dragonflies",
  "apocalypse-boots": "Apocalypse Boots",
  "alien-runners": "Alien Runners",
};

const MIRROR_BY_ID: Record<string, boolean> = {
  "recovery-air-slides": true,
  "slip-ons": true,
};

const CARD_IMAGE_SIZES =
  "(max-width: 640px) 30vw, (max-width: 1024px) 28vw, 18vw";

/**
 * Nike floating-silhouette card — no box, border, tile, price, or badge.
 * Side-view cutout + model name centered underneath.
 */
function SilhouetteCard({
  item,
  rank,
}: {
  item: ShowroomFootwearItem;
  rank: number;
}) {
  const href = showroomFootwearHref(item, "black");
  const displayName = DISPLAY_NAMES[item.id] ?? item.name;
  const silhouette = showroomHeroForColor(item, "black");
  const mirror = Boolean(MIRROR_BY_ID[item.id] || item.mirrorX);

  return (
    <article className="footwear-browse-item">
      <Link
        href={href}
        className="group block outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/40 focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F5F1]"
        aria-label={`Shop ${displayName}`}
      >
        <div
          className={`relative mx-auto aspect-square w-full max-w-[11rem] sm:max-w-none ${
            mirror ? "scale-x-[-1]" : ""
          }`}
        >
          <SoftImage
            src={silhouette}
            alt={displayName}
            fill
            className="object-contain object-center transition duration-300 group-hover:scale-[1.04]"
            sizes={CARD_IMAGE_SIZES}
            priority={rank < 6}
            loading={rank < 6 ? undefined : "lazy"}
            showLogoPlaceholder={false}
          />
        </div>

        <div className="mt-3 px-1 text-center sm:mt-3.5">
          <h2 className="text-[12px] font-medium leading-snug tracking-tight text-neutral-900 sm:text-[13px]">
            {displayName}
          </h2>
        </div>
      </Link>
    </article>
  );
}

/**
 * All Footwear — Nike floating-silhouette grid on warm alabaster.
 * Strictly the 5 Voronyz footwear models (no Gators, no apparel).
 * 3 columns, generous whitespace, zero card chrome.
 */
export default function FootwearBrowse({
  variant = "page",
  heading,
}: FootwearBrowseProps) {
  const isHome = variant === "home";
  const title = heading ?? (isHome ? "Advanced Footwear" : "Footwear");
  const TitleTag = isHome ? "h2" : "h1";
  // Showroom order is the All Footwear universe — never Gators / apparel.
  const items = SHOWROOM_FOOTWEAR;

  return (
    <section
      className={
        isHome
          ? "overflow-hidden rounded-3xl bg-[#F6F5F1] text-neutral-900 ring-1 ring-black/5"
          : "bg-[#F6F5F1] text-neutral-900"
      }
      aria-labelledby={isHome ? "advanced-footwear-heading" : "footwear-browse-heading"}
    >
      <div className="mx-auto w-full max-w-5xl px-4 pb-14 pt-10 sm:px-8 sm:pb-16 sm:pt-12">
        <TitleTag
          id={isHome ? "advanced-footwear-heading" : "footwear-browse-heading"}
          className="text-center text-[1.65rem] font-semibold leading-none tracking-tight text-neutral-900 sm:text-4xl"
        >
          {title}
        </TitleTag>

        <div
          className="mt-8 grid grid-cols-3 gap-x-4 gap-y-8 sm:mt-10 sm:gap-x-8 sm:gap-y-12 md:gap-x-10"
          role="list"
        >
          {items.map((item, index) => (
            <div key={item.id} role="listitem">
              <SilhouetteCard item={item} rank={index + 1} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
