import type { Metadata } from "next";
import Link from "next/link";
import SizeGuideTable from "@/components/products/SizeGuideTable";
import { SIZE_GUIDE_PATH } from "@/lib/sizeGuide";

export const metadata: Metadata = {
  title: "Voronyz — Size Guide",
  description:
    "Voronyz footwear size guide — US Men, US Women, UK, EU, and foot length in cm. Measure heel to toe and match the cm column.",
  alternates: { canonical: SIZE_GUIDE_PATH },
};

export default function SizeGuidePage() {
  return (
    <div className="studio-white-page bg-white">
      <div className="container py-16 md:py-24 max-w-4xl">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-neutral-500 mb-3">
          Footwear
        </p>
        <h1 className="text-3xl md:text-5xl font-semibold text-neutral-950 mb-4">
          Size guide
        </h1>
        <p className="text-base text-neutral-600 max-w-2xl mb-10 leading-relaxed">
          One clear chart for every Voronyz shoe. Pick your usual US size on the
          product page, or measure heel to toe and match the cm column.
        </p>

        <SizeGuideTable />

        <p className="mt-10 text-sm text-neutral-500">
          Looking for a pair?{" "}
          <Link
            href="/products"
            className="text-neutral-950 underline underline-offset-2 hover:text-neutral-700"
          >
            Browse footwear
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
