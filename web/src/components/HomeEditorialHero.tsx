import Image from "next/image";
import Link from "next/link";

/**
 * Flagship homepage hero — full-bleed obsidian studio with a pulled-back
 * multi-model side-profile lineup. Editorial type sits bottom-left.
 * Brand wordmark lives in the navbar only (never repeat "Voronyz" here).
 */

const LINEUP = [
  {
    src: "/images/showroom/slides/black/side.webp",
    alt: "Recovery Air Slides — side profile",
    className: "home-editorial-hero__shoe home-editorial-hero__shoe--slides",
    /** Cutout faces left — mirror so every hero shoe toes right. */
    mirrorX: true,
  },
  {
    src: "/images/showroom/slip-ons/black/hero.webp",
    alt: "Slip-Ons — side profile",
    className: "home-editorial-hero__shoe home-editorial-hero__shoe--slipons",
    mirrorX: true,
  },
  {
    src: "/images/showroom/dragonflies/black/hero.webp",
    alt: "Dragonflies — side profile",
    className: "home-editorial-hero__shoe home-editorial-hero__shoe--dragonflies",
    mirrorX: false,
  },
  {
    src: "/images/showroom/apocalypse-boots/hero.webp",
    alt: "Apocalypse Boots — side profile",
    className: "home-editorial-hero__shoe home-editorial-hero__shoe--boots",
    mirrorX: false,
  },
  {
    src: "/images/showroom/alien-runners/side.webp",
    alt: "Alien Runners — side profile",
    className: "home-editorial-hero__shoe home-editorial-hero__shoe--alien",
    mirrorX: false,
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
                className={`home-editorial-hero__shoe-img${
                  shoe.mirrorX ? " home-editorial-hero__shoe-img--mirror" : ""
                }`}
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
