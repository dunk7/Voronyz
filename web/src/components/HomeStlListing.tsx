import Link from "next/link";
import SoftImage from "@/components/ui/SoftImage";
import {
  STL_FILES_PRICE_CENTS,
  STL_FILES_SLUG,
  STL_FILES_WHY_ONE_DOLLAR,
  STL_SHOE_FILES,
  stlShoeCover,
} from "@/lib/stlFiles";
import { formatCentsAsCurrency } from "@/lib/money";

/**
 * MakerWorld / Thingiverse-inspired Print-Your-Own portal for the homepage.
 * Full-color studio renders only — never grayscale textured stubs.
 * Gators stay excluded from STL_SHOE_FILES.
 */
export default function HomeStlListing() {
  const price = formatCentsAsCurrency(STL_FILES_PRICE_CENTS);
  const featured = STL_SHOE_FILES[0]!;
  const stacked = STL_SHOE_FILES.slice(1);
  const libraryHref = `/products/${STL_FILES_SLUG}`;
  const featuredHref = `${libraryHref}?primary=${encodeURIComponent(featured.id)}`;

  return (
    <div className="stl-portal">
      <div className="stl-portal__header">
        <p className="stl-portal__eyebrow">
          <span aria-hidden>— </span>Printable files
        </p>
        <h3 className="stl-portal__title">Print your own Voronyz</h3>
        <p className="stl-portal__lede">
          Maker-ready STL + 3MF footwear files. Real lattice textures. $1 each.
        </p>
      </div>

      <div className="stl-portal__stage">
        <Link
          href={featuredHref}
          className="stl-portal__featured group"
          aria-label={`${featured.name} STL file — ${price}. Open the printable files library.`}
        >
          <div className="stl-portal__featured-media">
            <SoftImage
              src={stlShoeCover(featured.id)}
              alt={`${featured.name} — full-color Voronyz STL preview`}
              fill
              className="object-contain object-center transition duration-500 group-hover:scale-[1.03]"
              sizes="(max-width: 900px) 100vw, 55vw"
              priority
            />
          </div>
          <div className="stl-portal__featured-copy">
            <p className="stl-portal__featured-kicker">Featured model</p>
            <h4 className="stl-portal__featured-name">{featured.name}</h4>
            <p className="stl-portal__featured-price">{price} · Instant download</p>
            <div className="stl-portal__badges" aria-label="Print metadata">
              <span className="stl-portal__badge">STL + 3MF</span>
              <span className="stl-portal__badge">TPU 90A</span>
              <span className="stl-portal__badge">Build-plate only</span>
              <span className="stl-portal__badge">$1 Instant Download</span>
            </div>
          </div>
        </Link>

        <div className="stl-portal__stack" role="list">
          {stacked.map((shoe) => {
            const href = `${libraryHref}?primary=${encodeURIComponent(shoe.id)}`;
            return (
              <Link
                key={shoe.id}
                href={href}
                role="listitem"
                className="stl-portal__stack-card group"
                aria-label={`${shoe.name} STL file — ${price}`}
              >
                <div className="stl-portal__stack-media">
                  <SoftImage
                    src={stlShoeCover(shoe.id)}
                    alt={`${shoe.name} — full-color Voronyz STL preview`}
                    fill
                    className="object-contain object-center transition duration-300 group-hover:scale-[1.04]"
                    sizes="(max-width: 900px) 40vw, 12rem"
                  />
                </div>
                <div className="stl-portal__stack-meta">
                  <span className="stl-portal__stack-name">{shoe.name}</span>
                  <span className="stl-portal__stack-price">{price}</span>
                  <span className="stl-portal__stack-tags">STL / 3MF · TPU 90A</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="stl-portal__footer">
        <p className="stl-portal__why">
          <span className="font-semibold text-neutral-900">Why $1?</span>{" "}
          {STL_FILES_WHY_ONE_DOLLAR}
        </p>
        <Link href={libraryHref} className="stl-portal__cta">
          Browse the STL library →
        </Link>
      </div>
    </div>
  );
}
