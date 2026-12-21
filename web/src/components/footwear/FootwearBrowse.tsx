"use client";

import { useState } from "react";
import Link from "next/link";
import SoftImage from "@/components/ui/SoftImage";
import type { FootwearListProduct } from "@/lib/footwear";
import {
  footwearColorLabel,
  footwearColorSwatch,
} from "@/lib/footwearColors";
import { formatCentsAsCurrency } from "@/lib/money";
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
  /** @deprecated Kept for callers — vertical cards never use a dark card stage. */
  crispCovers?: boolean;
};

/** Clean Nike-style labels. */
const DISPLAY_NAMES: Record<string, string> = {
  "recovery-air-slides": "Recovery Air Slides",
  "v3-slides": "Recovery Air Slides",
  "slip-ons": "Sport Clogs",
  dragonfly: "Dragonflies",
  "apocalypse-boots": "Apocalypse Boots",
  "alien-runners": "Alien Runners",
};

const CARD_IMAGE_SIZES =
  "(max-width: 640px) 88vw, (max-width: 1024px) 70vw, 36rem";

/**
 * Vertical Shop All Footwear card — large side-view hero, inline 3-color
 * swatches, clear price, and an obvious link to the physical product page.
 */
function FootwearShopCard({
  item,
  rank,
}: {
  item: ShowroomFootwearItem;
  rank: number;
}) {
  const [color, setColor] = useState(item.colors[0] ?? "black");
  const href = showroomFootwearHref(item, color);
  const displayName = DISPLAY_NAMES[item.id] ?? item.name;
  const silhouette = showroomHeroForColor(item, color);
  const price = formatCentsAsCurrency(item.priceCents).replace(/\.00$/, "");

  return (
    <article className="footwear-browse-item">
      <div className="rounded-[1.75rem] bg-white/70 ring-1 ring-black/[0.04] px-4 py-6 sm:px-8 sm:py-8">
        <Link
          href={href}
          className="group block outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/40 focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F5F1]"
          aria-label={`Shop ${displayName}`}
        >
          <div className="relative mx-auto aspect-square w-full max-w-[22rem] sm:max-w-[26rem] [filter:drop-shadow(0_18px_36px_rgba(0,0,0,0.12))]">
            <SoftImage
              key={silhouette}
              src={silhouette}
              alt={item.alt}
              fill
              className="object-contain object-center transition duration-300 group-hover:scale-[1.03]"
              sizes={CARD_IMAGE_SIZES}
              priority={rank < 2}
              loading={rank < 2 ? undefined : "lazy"}
              showLogoPlaceholder={false}
            />
          </div>
        </Link>

        <div className="mt-5 flex flex-col items-center gap-3 text-center sm:mt-6">
          <div>
            <h2 className="text-[1.15rem] font-semibold leading-snug tracking-tight text-neutral-900 sm:text-[1.35rem]">
              {displayName}
            </h2>
            <p className="mt-1 text-[15px] font-medium tabular-nums text-neutral-600">
              {price}
            </p>
          </div>

          <div
            className="flex items-center justify-center gap-2.5"
            role="group"
            aria-label={`${displayName} colorways`}
          >
            {item.colors.map((c) => {
              const selected = c === color;
              return (
                <button
                  key={c}
                  type="button"
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full ring-1 transition ${
                    selected
                      ? "ring-neutral-900 ring-offset-2 ring-offset-[#F6F5F1]"
                      : "ring-black/10 hover:ring-black/25"
                  }`}
                  aria-label={footwearColorLabel(c)}
                  aria-pressed={selected}
                  onClick={() => setColor(c)}
                >
                  <span
                    className="h-6 w-6 rounded-full"
                    style={{ backgroundColor: footwearColorSwatch(c) }}
                    aria-hidden
                  />
                </button>
              );
            })}
          </div>

          <Link
            href={href}
            className="mt-1 inline-flex items-center justify-center rounded-full bg-neutral-950 px-6 py-2.5 text-[13px] font-semibold tracking-wide text-white transition hover:bg-neutral-800"
          >
            Shop {displayName}
          </Link>
        </div>
      </div>
    </article>
  );
}

/**
 * All Footwear — vertical stack of large product cards on warm alabaster.
 * Strictly the 5 Voronyz footwear models (no Gators, no apparel).
 */
export default function FootwearBrowse({
  variant = "page",
  heading,
}: FootwearBrowseProps) {
  const isHome = variant === "home";
  const title = heading ?? (isHome ? "Advanced Footwear" : "Shop All Footwear");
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
      <div className="mx-auto w-full max-w-3xl px-4 pb-14 pt-10 sm:px-8 sm:pb-16 sm:pt-12">
        <TitleTag
          id={isHome ? "advanced-footwear-heading" : "footwear-browse-heading"}
          className="text-center text-[1.65rem] font-semibold leading-none tracking-tight text-neutral-900 sm:text-4xl"
        >
          {title}
        </TitleTag>
        <p className="mx-auto mt-3 max-w-md text-center text-sm leading-relaxed text-neutral-600 sm:text-[15px]">
          Large product photos, three live colorways, and direct links to each pair.
        </p>

        <div className="mt-8 flex flex-col gap-6 sm:mt-10 sm:gap-8" role="list">
          {items.map((item, index) => (
            <div key={item.id} role="listitem">
              <FootwearShopCard item={item} rank={index + 1} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
