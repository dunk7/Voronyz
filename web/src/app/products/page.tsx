import type { Metadata } from "next";
import ProductsContent from "./ProductsContent";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Voronyz — Shop All Footwear",
  description:
    "Voronyz 3D-printed footwear — V3 Slides, Slip Ons, Dragonfly sneakers, Lattice Insoles, and more.",
  alternates: { canonical: "/products" },
};

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="bg-texture-white min-h-[80vh]" />}>
      <ProductsContent />
    </Suspense>
  );
}


