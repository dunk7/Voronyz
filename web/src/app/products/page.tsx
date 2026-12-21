import type { Metadata } from "next";
import ProductsContent from "./ProductsContent";
import { Suspense } from "react";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Voronyz — Shop 3D-Printed Footwear",
  description:
    "Shop Voronyz 3D-printed footwear at voronyz.com — V3 one-piece lattice slides, slip-ons, Dragonfly sneakers, and more.",
  alternates: { canonical: "/products" },
};

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="bg-texture-white min-h-[80vh]" />}>
      <ProductsContent />
    </Suspense>
  );
}


