"use client";

import { useMemo, useState } from "react";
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

type FilterId = "all" | "footwear" | "tpu90a" | "instant";

const FILTERS: Array<{ id: FilterId; label: string }> = [
  { id: "all", label: "All" },
  { id: "footwear", label: "Footwear" },
  { id: "tpu90a", label: "TPU 90A" },
  { id: "instant", label: "Instant download" },
];

/**
 * MakerWorld / Thingiverse-style model library for the Voronyz STL PDP.
 * Full-color studio thumbs only — Gators never appear.
 */
export default function StlMakerLibrary({
  activeShoeId,
}: {
  activeShoeId?: string | null;
}) {
  const [filter, setFilter] = useState<FilterId>("all");
  const price = formatCentsAsCurrency(STL_FILES_PRICE_CENTS);
  const libraryBase = `/products/${STL_FILES_SLUG}`;

  const featured =
    STL_SHOE_FILES.find((shoe) => shoe.id === activeShoeId) ?? STL_SHOE_FILES[0]!;

  const models = useMemo(() => {
    // All current files are footwear / TPU 90A / instant — filters stay useful chrome.
    if (filter === "all" || filter === "footwear" || filter === "tpu90a" || filter === "instant") {
      return [...STL_SHOE_FILES];
    }
    return [...STL_SHOE_FILES];
  }, [filter]);

  return (
    <section className="stl-library" aria-labelledby="stl-library-heading">
      <div className="stl-library__intro">
        <p className="stl-library__eyebrow">Digital files library</p>
        <h2 id="stl-library-heading" className="stl-library__title">
          Printable footwear models
        </h2>
        <p className="stl-library__lede">
          Full-color Voronyz lattice previews. Pick a model, pay $1, download STL + 3MF.
        </p>
      </div>

      <Link
        href={`${libraryBase}?primary=${encodeURIComponent(featured.id)}`}
        className="stl-library__spotlight group"
        aria-label={`Featured: ${featured.name} — ${price}`}
      >
        <div className="stl-library__spotlight-media">
          <SoftImage
            src={stlShoeCover(featured.id)}
            alt={`${featured.name} — full-color printable preview`}
            fill
            className="object-contain object-center transition duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 900px) 100vw, 50vw"
            priority
          />
        </div>
        <div className="stl-library__spotlight-copy">
          <p className="stl-library__spotlight-kicker">Featured model</p>
          <h3 className="stl-library__spotlight-name">{featured.name}</h3>
          <p className="stl-library__spotlight-price">{price}</p>
          <div className="stl-library__badges">
            <span className="stl-library__badge">STL / 3MF</span>
            <span className="stl-library__badge">TPU 90A</span>
            <span className="stl-library__badge">Build-plate only</span>
            <span className="stl-library__badge">Instant download</span>
          </div>
          <span className="stl-library__spotlight-cta">Select this file ↓</span>
        </div>
      </Link>

      <div
        className="stl-library__filters"
        role="tablist"
        aria-label="Filter printable models"
      >
        {FILTERS.map((item) => {
          const selected = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`stl-library__filter${selected ? " stl-library__filter--active" : ""}`}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="stl-library__grid" role="list">
        {models.map((shoe) => {
          const inStock = stlShoeHasFile(shoe);
          const href = `${libraryBase}?primary=${encodeURIComponent(shoe.id)}`;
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
              <div className="stl-library__card-media">
                <SoftImage
                  src={stlShoeCover(shoe.id)}
                  alt={`${shoe.name} — full-color Voronyz texture preview`}
                  fill
                  className="object-contain object-center transition duration-300 group-hover:scale-[1.04]"
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 14rem"
                />
              </div>
              <div className="stl-library__card-body">
                <div className="stl-library__card-top">
                  <h3 className="stl-library__card-name">{shoe.name}</h3>
                  <span className="stl-library__card-price">
                    {inStock ? price : "Sold out"}
                  </span>
                </div>
                <div className="stl-library__card-tags">
                  <span>STL / 3MF</span>
                  <span>TPU 90A</span>
                  {inStock ? <span>Instant download</span> : null}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
