"use client";

import Link from "next/link";
import SoftImage from "@/components/ui/SoftImage";
import {
  STL_FILES_PRICE_CENTS,
  STL_FILES_SLUG,
  STL_SHOE_FILES,
  stlShoeCover,
  stlShoeHasFile,
  type StlShoeId,
} from "@/lib/stlFiles";
import { formatCentsAsCurrency } from "@/lib/money";

/**
 * Blueprints library for the $1 maker PDP.
 * Full-color studio thumbs matching All Footwear — Gators never appear.
 */
export default function StlMakerLibrary({
  activeShoeId,
}: {
  activeShoeId?: string | null;
}) {
  const price = formatCentsAsCurrency(STL_FILES_PRICE_CENTS);
  const libraryBase = `/products/${STL_FILES_SLUG}`;

  return (
    <section className="stl-library" aria-labelledby="stl-library-heading">
      <div className="stl-library__intro">
        <p className="stl-library__eyebrow">Makers</p>
        <h2 id="stl-library-heading" className="stl-library__title">
          Blueprints
        </h2>
        <p className="stl-library__lede">
          Raw 3D geometry only — $1 each. Finished footwear is engineered separately.
        </p>
      </div>

      <div className="stl-library__grid" role="list">
        {STL_SHOE_FILES.map((shoe, index) => {
          const inStock = stlShoeHasFile(shoe);
          const href = `${libraryBase}?primary=${encodeURIComponent(shoe.id)}#stl-detail`;
          const active = shoe.id === (activeShoeId as StlShoeId);
          return (
            <Link
              key={shoe.id}
              href={href}
              role="listitem"
              className={`stl-library__card group${active ? " stl-library__card--active" : ""}`}
              aria-label={`${shoe.name} — ${inStock ? price : "Out of stock"}`}
              aria-current={active ? "page" : undefined}
            >
              <div className="stl-library__card-media" data-footwear-white-stage="">
                <SoftImage
                  src={stlShoeCover(shoe.id)}
                  alt={`${shoe.name} — Voronyz studio render`}
                  fill
                  className="object-contain object-center transition duration-300 group-hover:scale-[1.04]"
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 14rem"
                  priority={index < 2}
                />
              </div>
              <div className="stl-library__card-body">
                <div className="stl-library__card-top">
                  <h3 className="stl-library__card-name">{shoe.name}</h3>
                  <span className="stl-library__card-price">
                    {inStock ? price : "Sold out"}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
