import Image from "next/image";
import Link from "next/link";

/**
 * Flagship homepage hero — dark architectural grid frames a lifestyle photo
 * in place of the former multi-model lineup. Editorial type sits bottom-left.
 * Brand wordmark lives in the navbar only (never repeat "Voronyz" here).
 */

export default function HomeEditorialHero() {
  return (
    <section
      className="home-editorial-hero tech-obsidian"
      aria-label="3D-printed footwear"
    >
      <div className="tech-grid" aria-hidden />
      <div className="home-editorial-hero__glow" aria-hidden />

      <div className="home-editorial-hero__visual">
        <div className="home-editorial-hero__photo-frame">
          <div className="home-editorial-hero__photo">
            <Image
              src="/images/sf-jogger-hero.jpg"
              alt="Voronyz athlete sprinting down a San Francisco street in Dragonflies"
              fill
              priority
              sizes="(max-width: 640px) 100vw, (max-width: 1200px) 92vw, 1100px"
              className="home-editorial-hero__photo-img"
            />
          </div>
        </div>
      </div>

      <div className="home-editorial-hero__fade" aria-hidden />

      <div className="home-editorial-hero__inner">
        <p className="home-editorial-hero__eyebrow">
          <span aria-hidden>— </span>Step Into the Future
        </p>
        <h1 className="home-editorial-hero__title">3D-printed footwear</h1>
        <p className="home-editorial-hero__sub">
          Lattice-engineered slides, slip-ons, sneakers, and boots — built as
          one piece.
        </p>
        <div className="home-editorial-hero__cta">
          <Link href="/products" className="tech-cta-orange">
            Shop Footwear
          </Link>
        </div>
      </div>
    </section>
  );
}
