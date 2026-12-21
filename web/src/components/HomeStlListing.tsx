import Link from "next/link";
import SoftImage from "@/components/ui/SoftImage";
import {
  STL_FILES_PRICE_CENTS,
  STL_FILES_SLUG,
  STL_FILES_WHY_ONE_DOLLAR,
  STL_SHOE_FILES,
  STL_SHOE_MEDIA,
} from "@/lib/stlFiles";
import { formatCentsAsCurrency } from "@/lib/money";

const CARD_TINTS = [
  "linear-gradient(160deg, #dff7c8 0%, #ffffff 58%)",
  "linear-gradient(160deg, #d9ecff 0%, #ffffff 58%)",
  "linear-gradient(160deg, #ffe3c4 0%, #ffffff 58%)",
  "linear-gradient(160deg, #f3dff8 0%, #ffffff 58%)",
  "linear-gradient(160deg, #d8f3ef 0%, #ffffff 58%)",
] as const;

/**
 * Compact, colorful $1 STL product listing for the homepage (above Celtic Mist).
 * Gators stay excluded from STL_SHOE_FILES.
 */
export default function HomeStlListing() {
  const price = formatCentsAsCurrency(STL_FILES_PRICE_CENTS);

  return (
    <div className="home-stl-listing">
      <div className="home-stl-listing__header">
        <p className="home-stl-listing__eyebrow">
          <span aria-hidden>— </span>Printable files
        </p>
        <h3 className="home-stl-listing__title">$1 STL Printable Files</h3>
        <p className="home-stl-listing__lede">
          Open the files. Slice. Print real TPU lattice shoes.
        </p>
      </div>

      <div className="home-stl-listing__grid" role="list">
        {STL_SHOE_FILES.map((shoe, index) => {
          const cover =
            STL_SHOE_MEDIA[shoe.id]?.images[0] ??
            "/products/stl-files/cover-slip-on.jpg";
          const href = `/products/${STL_FILES_SLUG}?primary=${encodeURIComponent(shoe.id)}`;
          return (
            <Link
              key={shoe.id}
              href={href}
              role="listitem"
              className="home-stl-listing__card group"
              aria-label={`${shoe.name} STL file — ${price}`}
              style={{ ["--stl-card-bg" as string]: CARD_TINTS[index % CARD_TINTS.length] }}
            >
              <div className="home-stl-listing__media">
                <SoftImage
                  src={cover}
                  alt={`${shoe.name} — printable Voronyz STL`}
                  fill
                  className="object-contain object-center transition duration-300 group-hover:scale-[1.03]"
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 12rem"
                />
              </div>
              <div className="home-stl-listing__meta">
                <span className="home-stl-listing__name">{shoe.name}</span>
                <span className="home-stl-listing__price">{price}</span>
              </div>
            </Link>
          );
        })}
      </div>

      <p className="home-stl-listing__why">
        <span className="font-semibold text-neutral-900">Why $1?</span>{" "}
        {STL_FILES_WHY_ONE_DOLLAR}
      </p>
    </div>
  );
}
