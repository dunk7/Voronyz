import Image from "next/image";

/**
 * Flagship homepage hero — real 3D-model product lineup on technical obsidian.
 * Replaces the former AI lifestyle photo with studio cutouts of the live footwear.
 * Brand wordmark lives in the navbar only (never repeat "Voronyz" here).
 * Shop Footwear CTA lives below the footwear showroom (not in this hero).
 */

const LINEUP = [
  {
    src: "/images/hero/lineup/recovery-air-slides.webp",
    alt: "Voronyz Recovery Air Slides — one-piece 3D-printed TPU slide",
    width: 981,
    height: 428,
  },
  {
    src: "/images/hero/lineup/sport-clogs.webp",
    alt: "Voronyz Sport Clogs — one-piece 3D-printed TPU clog",
    width: 970,
    height: 426,
  },
  {
    src: "/images/hero/lineup/dragonflies.webp",
    alt: "Voronyz Dragonflies — one-piece 3D-printed TPU sneaker",
    width: 1071,
    height: 837,
  },
  {
    src: "/images/hero/lineup/alien-runners.webp",
    alt: "Voronyz Alien Runners — one-piece 3D-printed TPU clog",
    width: 1085,
    height: 835,
  },
  {
    src: "/images/hero/lineup/apocalypse-boots.webp",
    alt: "Voronyz Apocalypse Boots — one-piece 3D-printed TPU boot",
    width: 882,
    height: 659,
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

      <div className="home-editorial-hero__visual">
        <ul className="home-editorial-hero__lineup">
          {LINEUP.map((shoe, index) => (
            <li key={shoe.src} className="home-editorial-hero__shoe">
              <Image
                src={shoe.src}
                alt={shoe.alt}
                width={shoe.width}
                height={shoe.height}
                priority={index < 3}
                fetchPriority={index < 3 ? "high" : "auto"}
                quality={80}
                sizes="(max-width: 640px) 32vw, (max-width: 1024px) 20vw, 260px"
                className="home-editorial-hero__shoe-img"
              />
            </li>
          ))}
        </ul>
      </div>

      <div className="home-editorial-hero__inner">
        <p className="home-editorial-hero__eyebrow">
          <span aria-hidden>— </span>Step Into the Future
        </p>
        <h1 className="home-editorial-hero__title">3D-printed footwear</h1>
        <p className="home-editorial-hero__sub">
          Footwear built for unmatched comfort, durability, and fit.
        </p>
      </div>
    </section>
  );
}
