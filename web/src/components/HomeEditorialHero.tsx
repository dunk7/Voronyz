import Image from "next/image";

/**
 * Flagship homepage hero — dark architectural grid frames a lifestyle photo
 * in place of the former multi-model lineup. Editorial type sits bottom-left.
 * Brand wordmark lives in the navbar only (never repeat "Voronyz" here).
 * Shop Footwear CTA lives below the footwear showroom (not in this hero).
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
              fetchPriority="high"
              quality={75}
              sizes="(max-width: 768px) 92vw, 720px"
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
          Next-generation Voronoi lattice footwear — Recovery Air Slides, Sport
          Clogs, Dragonflies, Alien Runners, and Apocalypse Boots engineered for
          unmatched comfort, durability, and futuristic design.
        </p>
      </div>
    </section>
  );
}
