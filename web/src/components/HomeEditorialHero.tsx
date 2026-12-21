import Image from "next/image";
import Link from "next/link";

/**
 * Flagship homepage hero — full-bleed obsidian studio with a pulled-back
 * multi-model side-profile lineup. Editorial type sits bottom-left.
 * Brand wordmark lives in the navbar only (never repeat "Voronyz" here).
 * All five Black cutouts face uniformly right — no CSS horizontal flip.
 */

const LINEUP = [
  {
    src: "/images/showroom/cutouts/recovery-air-slides.webp",
    alt: "Voronyz Recovery Air Slides — side profile lattice cutout",
    className: "home-editorial-hero__shoe home-editorial-hero__shoe--slides",
  },
  {
    src: "/images/showroom/cutouts/slip-ons.webp",
    alt: "Voronyz Slip-Ons — side profile lattice cutout",
    className: "home-editorial-hero__shoe home-editorial-hero__shoe--slipons",
  },
  {
    src: "/images/showroom/cutouts/dragonflies.webp",
    alt: "Voronyz Dragonflies — side profile lattice cutout",
    className: "home-editorial-hero__shoe home-editorial-hero__shoe--dragonflies",
  },
  {
    src: "/images/showroom/cutouts/apocalypse-boots.webp",
    alt: "Voronyz Apocalypse Boots — side profile lattice cutout",
    className: "home-editorial-hero__shoe home-editorial-hero__shoe--boots",
  },
  {
    src: "/images/showroom/cutouts/alien-runners.webp",
    alt: "Voronyz Alien Runners — side profile lattice cutout",
    className: "home-editorial-hero__shoe home-editorial-hero__shoe--alien",
  },
] as const;

export default function HomeEditorialHero() {
  return (
    <section
      className="home-editorial-hero tech-obsidian"
      aria-label="3D-printed footwear"
    >
      <div className="tech-grid" aria-hidden />
      <div className="home-editorial-hero__glow" aria-hidden />

      <div className="home-editorial-hero__lineup" aria-hidden={false}>
        <div className="home-editorial-hero__lineup-track">
          {LINEUP.map((shoe) => (
            <div key={shoe.src} className={shoe.className}>
              <Image
                src={shoe.src}
                alt={shoe.alt}
                width={800}
                height={800}
                priority
                sizes="(max-width: 640px) 28vw, (max-width: 1024px) 18vw, 14vw"
                className="home-editorial-hero__shoe-img"
              />
            </div>
          ))}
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
