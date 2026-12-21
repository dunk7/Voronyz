import Link from "next/link";
import { STL_FILES_SLUG } from "@/lib/stlFiles";

/**
 * High-impact safety-orange CTA strip for $1 printable STL files.
 * Sits after the Apparel Rack on the homepage.
 */
export default function HomeStlPromoStrip() {
  return (
    <section
      className="home-stl-strip"
      aria-labelledby="stl-promo-heading"
    >
      <div className="home-stl-strip__inner">
        <div className="home-stl-strip__copy">
          <p className="home-stl-strip__eyebrow">
            <span aria-hidden>— </span>3D-printed footwear
          </p>
          <h2 id="stl-promo-heading" className="home-stl-strip__title">
            $1 Printable STL Files for Makers
          </h2>
          <p className="home-stl-strip__lede">
            Open the files. Slice. Print real TPU lattice shoes — Recovery Air
            Slides, Slip-Ons, Dragonflies, Apocalypse Boots, Alien Runners.
          </p>
        </div>
        <div className="home-stl-strip__actions">
          <Link
            href={`/products/${STL_FILES_SLUG}`}
            className="home-stl-strip__cta home-stl-strip__cta--primary"
          >
            Get STL Files
          </Link>
          <Link href="/products" className="home-stl-strip__cta home-stl-strip__cta--ghost">
            Shop Footwear
          </Link>
        </div>
      </div>
    </section>
  );
}
