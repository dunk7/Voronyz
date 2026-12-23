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

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="bg-texture-white min-h-[80vh]" />}>
      <ProductsContent />
    </Suspense>
  );
}


