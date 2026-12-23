import type { Metadata } from "next";
import ProductsContent from "./ProductsContent";
import { Suspense } from "react";
import { absoluteUrl, DEFAULT_OG_IMAGE_PATH } from "@/lib/seo";

export const revalidate = 60;

const PRODUCTS_TITLE = "Voronyz — Shop 3D-Printed Footwear";
const PRODUCTS_DESCRIPTION =
  "Shop next-generation Voronyz 3D-printed footwear at voronyz.com — Recovery Air Slides, Sport Clogs, Dragonflies, Alien Runners, and Apocalypse Boots engineered with precision Voronoi lattice.";

export const metadata: Metadata = {
  title: PRODUCTS_TITLE,
  description: PRODUCTS_DESCRIPTION,
  alternates: { canonical: "/products" },
  openGraph: {
    title: PRODUCTS_TITLE,
    description: PRODUCTS_DESCRIPTION,
    url: "/products",
    siteName: "Voronyz",
    type: "website",
    images: [
      {
        url: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
        alt: "Voronyz Recovery Air Slides — 3D-printed lattice footwear",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PRODUCTS_TITLE,
    description: PRODUCTS_DESCRIPTION,
    images: [absoluteUrl(DEFAULT_OG_IMAGE_PATH)],
  },
};

/**
 * SSR/Suspense shell matching FootwearShelfWall + AllFootwearStudioRender
 * intrinsic heights (desktop one-row wall, not a full-viewport stub) to avoid CLS.
 */
function ProductsShelfFallback() {
  return (
    <div className="studio-white-page bg-[#FFFFFF]" aria-hidden>
      <div className="px-5 pt-5 pb-2 max-w-xl">
        <div className="h-3 w-28 bg-neutral-200 rounded-[2px]" />
        <div className="mt-3 h-10 w-72 max-w-full bg-neutral-200 rounded-[2px]" />
        <div className="mt-3 h-3 w-48 bg-neutral-100 rounded-[2px]" />
      </div>
      {/* Match .fsw__wall padding-bottom (3.35rem) + .fsw__cell min-height */}
      <div
        className="grid grid-cols-2 md:grid-cols-5 gap-4 px-4 pt-4"
        style={{
          minHeight: "calc(clamp(16.5rem, 42vh, 26rem) + 3.35rem)",
          paddingBottom: "3.35rem",
        }}
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="rounded-[2px] bg-neutral-100"
            style={{ minHeight: "clamp(16.5rem, 42vh, 26rem)" }}
          />
        ))}
      </div>
      {/* Reserve the TPU AIR studio block so MAIN/FOOTER do not jump on resolve */}
      <div className="bg-[#FFFFFF] px-4 py-10 sm:px-8 sm:py-14">
        <div className="mx-auto w-full max-w-5xl">
          <div className="mb-6 flex flex-col items-center gap-3 sm:mb-8">
            <div className="h-8 w-64 max-w-full bg-neutral-200 rounded-[2px]" />
            <div className="h-3 w-80 max-w-full bg-neutral-100 rounded-[2px]" />
            <div className="h-3 w-72 max-w-full bg-neutral-100 rounded-[2px]" />
          </div>
          <div className="aspect-[4/3] w-full rounded-[2px] bg-neutral-100" />
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<ProductsShelfFallback />}>
      <ProductsContent />
    </Suspense>
  );
}


