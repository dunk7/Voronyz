"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import SoftImage from "@/components/ui/SoftImage";
import {
  STL_FILES_SLUG,
  STL_SHOE_FILES,
  stlShoeCover,
  stlShoeHasFile,
  type StlShoeId,
} from "@/lib/stlFiles";

/**
 * Blueprints library for the maker PDP.
 * Full-color studio thumbs matching All Footwear — Gators never appear.
 * Active shoe comes from `?primary=` so the parent PDP can stay static.
 */
export default function StlMakerLibrary({
  activeShoeId,
}: {
  activeShoeId?: string | null;
} = {}) {
  const searchParams = useSearchParams();
  const urlPrimary = (searchParams.get("primary") || "").trim().toLowerCase();
  const activeId = (activeShoeId || urlPrimary || null) as StlShoeId | null;
  const libraryBase = `/products/${STL_FILES_SLUG}`;

  return (
    <section className="stl-library" aria-labelledby="stl-library-heading">
      <div className="stl-library__intro">
        <p className="stl-library__eyebrow">Makers</p>
        <h2 id="stl-library-heading" className="stl-library__title">
          Blueprints
        </h2>
        <p className="stl-library__lede">
          Raw 3D geometry only. Finished footwear is engineered separately.
        </p>
      </div>

      <div className="stl-library__grid" role="list">
        {STL_SHOE_FILES.map((shoe, index) => {
          const inStock = stlShoeHasFile(shoe);
          const href = `${libraryBase}?primary=${encodeURIComponent(shoe.id)}#stl-detail`;
          const active = shoe.id === activeId;
          return (
            <Link
              key={shoe.id}
              href={href}
              role="listitem"
              className={`stl-library__card group${active ? " stl-library__card--active" : ""}`}
              aria-label={inStock ? shoe.name : `${shoe.name} — Out of stock`}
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
                  {!inStock ? (
                    <span className="stl-library__card-price">Sold out</span>
                  ) : null}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
