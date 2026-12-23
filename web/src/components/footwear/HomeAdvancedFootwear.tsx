"use client";

import Link from "next/link";
import FootwearBrowse from "@/components/footwear/FootwearBrowse";
import {
  getFootwearCatalogSeed,
  V3_SLIDES_HERO_IMAGE,
  V3_SLIDES_HOVER_IMAGE,
} from "@/lib/footwear";
import { GATORS_SLUG, GATORS_THUMBNAIL_URL } from "@/lib/gators";

const SHOP_ALL_CTA_CLASS =
  "inline-flex h-11 w-60 items-center justify-center whitespace-nowrap rounded-[2px] bg-neutral-900 px-7 text-sm font-medium text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2";

/**
 * Homepage-first Advanced Footwear 2×2 grid.
 * Catalog seed keeps the first paint immediate — no grey placeholder wait.
 */
export default function HomeAdvancedFootwear() {
  const products = getFootwearCatalogSeed();

  function getImages(p: (typeof products)[number]) {
    const slugKey = (p.slug || "").trim().toLowerCase();
    const images = (p.images as string[] | null) ?? [];

    if (slugKey === "v3-slides") {
      return { cover: V3_SLIDES_HERO_IMAGE, alt: V3_SLIDES_HOVER_IMAGE };
    }
    if (slugKey === GATORS_SLUG) {
      return { cover: GATORS_THUMBNAIL_URL, alt: undefined };
    }

    return {
      cover: p.thumbnail || images[0] || "",
      alt: images[1],
    };
  }

  return (
    <div className="bg-black pt-2 sm:pt-3">
      <div className="space-y-6 sm:space-y-8">
        <FootwearBrowse
          products={products}
          getImages={getImages}
          variant="home"
          heading="Advanced Footwear"
          crispCovers
        />
        <div className="flex justify-center px-4 pb-2">
          <Link href="/products" className={SHOP_ALL_CTA_CLASS}>
            Shop footwear
          </Link>
        </div>
      </div>
    </div>
  );
}
