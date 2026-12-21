/**
 * Engineering band — obsidian technical grid + 2×2 graphite spec cards.
 * Prestigious luxury-technical voice (not generic 3D-print basics).
 */

const SPECS = [
  {
    title: "Tri-Density Cushion",
    body: "Three calibrated density zones under one foot — structured heel lock, responsive arch, cloud-soft strike.",
  },
  {
    title: "Breathable Geometry",
    body: "Open-cell lattice architecture channels heat out with every step instead of trapping it inside foam.",
  },
  {
    title: "Studio-Made to Order",
    body: "Zero warehouse overstock. Every pair is produced directly in our studio in your exact size and colorway.",
  },
  {
    title: "Built to Outlast",
    body: "Engineered elastic lattice rebounds mile after mile without collapsing flat like conventional EVA.",
  },
] as const;

export default function HomeEngineeringBand() {
  return (
    <section
      className="home-eng-band tech-obsidian"
      aria-labelledby="beyond-foam-heading"
    >
      <div className="tech-grid" aria-hidden />
      <div className="home-eng-band__inner">
        <p className="tech-eyebrow">
          <span aria-hidden>— </span>Architectural Footwear
        </p>
        <h2 id="beyond-foam-heading" className="home-eng-band__title">
          Beyond <span className="tech-accent">Foam.</span>
        </h2>
        <p className="home-eng-band__lede">
          Sculpted in our studio. Tuned in three densities. Made to order for
          those who don&apos;t wait for mass production.
        </p>

        <div className="home-eng-band__grid">
          {SPECS.map((spec) => (
            <article key={spec.title} className="tech-spec-card">
              <h3 className="tech-spec-card__title">{spec.title}</h3>
              <p className="tech-spec-card__body">{spec.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
