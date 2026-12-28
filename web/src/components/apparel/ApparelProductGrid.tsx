"use client";

import Link from "next/link";
import { type ApparelSubcategoryId } from "@/lib/apparel";
import SoftImage from "@/components/ui/SoftImage";

export type ApparelGridProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  cover: string;
  colors: string[];
  sizes: string[];
  /** Apparel subcategory, or Accessories hub listings (e.g. Footwear Disinfectant). */
  subcategory: ApparelSubcategoryId | "accessories";
};

type ApparelProductGridProps = {
  products: ApparelGridProduct[];
};

export default function ApparelProductGrid({
  products,
}: ApparelProductGridProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
      {products.map((product) => {
        return (
          <Link
            key={product.id}
            href={`/products/${product.slug}`}
            prefetch
            className="group block outline-none transition-all duration-200 active:scale-[0.98]"
          >
            <div className="relative aspect-square overflow-hidden rounded-[2px] bg-[#FFFFFF] ring-1 ring-black/10 transition group-hover:shadow-xl group-hover:ring-black/15">
              <SoftImage
                key={product.cover}
                src={product.cover}
                alt={product.name}
                fill
                className="object-contain object-center transition duration-500 group-hover:scale-105"
                sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
              />
            </div>
            <div className="mt-4 px-0.5">
              <h3 className="text-[15px] font-semibold text-neutral-900 line-clamp-2">
                {product.name}
              </h3>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
