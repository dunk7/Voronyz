import type { Metadata } from "next";
import ProductsContent from "@/app/products/ProductsContent";
import LogoLoader from "@/components/ui/LogoLoader";
import { Suspense } from "react";
import { absoluteUrl } from "@/lib/seo";

const ACCESSORIES_TITLE = "Voronyz — Engineering";
const ACCESSORIES_DESCRIPTION =
  "Voronyz Engineering — TPU 90A, foaming TPU Air, PLA, and printable shoe STLs. Shop filament and digital files at voronyz.com.";

export const metadata: Metadata = {
  title: ACCESSORIES_TITLE,
  description: ACCESSORIES_DESCRIPTION,
  alternates: { canonical: "/accessories" },
  openGraph: {
    title: ACCESSORIES_TITLE,
    description: ACCESSORIES_DESCRIPTION,
    url: "/accessories",
    siteName: "Voronyz",
    type: "website",
    images: [
      {
        url: absoluteUrl("/images/extruder-real.jpg"),
        alt: "Voronyz in-house stainless-steel TPU pellet-to-filament extruder",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: ACCESSORIES_TITLE,
    description: ACCESSORIES_DESCRIPTION,
    images: [absoluteUrl("/images/extruder-real.jpg")],
  },
};

function EngineeringLoadingFallback() {
  return (
    <div className="studio-white-page min-h-[80vh] bg-[#FFFFFF]">
      <div className="container py-16">
        <div className="mb-12">
          <h1 className="text-3xl font-semibold tracking-tight text-[#111111]">
            Engineering
          </h1>
          <p className="mt-2 text-sm text-[#374151] max-w-md">
            TPU 90A, foaming TPU Air, and PLA, plus printable shoe STLs.
          </p>
          <div className="mt-6 h-px bg-neutral-200" />
        </div>
        <div className="flex min-h-[40vh] items-center justify-center py-16">
          <LogoLoader size="lg" label="Loading" />
        </div>
      </div>
    </div>
  );
}

export default function AccessoriesPage() {
  return (
    <Suspense fallback={<EngineeringLoadingFallback />}>
      <ProductsContent category="accessories" />
    </Suspense>
  );
}
