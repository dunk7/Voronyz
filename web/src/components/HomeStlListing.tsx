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
 * Zellerfeld-inspired Digital Files grid for the homepage.
 * Same clean white studio renders as All Footwear — never grayscale stubs.
 */
export default function HomeStlListing() {
  const price = formatCentsAsCurrency(STL_FILES_PRICE_CENTS);
  const libraryHref = `/products/${STL_FILES_SLUG}`;

  return (
    <div className="stl-portal">
      <div className="stl-portal__header">
        <p className="stl-portal__eyebrow">Digital Files</p>
        <h3 className="stl-portal__title">STL Files</h3>
        <p className="stl-portal__lede">
          Five footwear models. One dollar each. Instant download.
        </p>
      </div>

      <div className="stl-portal__grid" role="list">
        {STL_SHOE_FILES.map((shoe, index) => {
          const href = `${libraryHref}?primary=${encodeURIComponent(shoe.id)}#stl-detail`;
          return (
            <Link
              key={shoe.id}
              href={href}
              role="listitem"
              className="stl-portal__card group"
              aria-label={`${shoe.name} — ${price}`}
            >
              <div className="stl-portal__card-media" data-footwear-white-stage="">
                <SoftImage
                  src={stlShoeCover(shoe.id)}
                  alt={`${shoe.name} — Voronyz studio render`}
                  fill
                  className="object-contain object-center transition duration-300 group-hover:scale-[1.03]"
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 16rem"
                  priority={index < 2}
                />
              </div>
              <div className="stl-portal__card-body">
                <h4 className="stl-portal__card-name">{shoe.name}</h4>
                <p className="stl-portal__card-price">{price}</p>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="stl-portal__footer">
        <p className="stl-portal__why">{STL_FILES_WHY_ONE_DOLLAR}</p>
        <Link href={libraryHref} className="stl-portal__cta">
          View Digital Files
        </Link>
      </div>
    </div>
  );
}
