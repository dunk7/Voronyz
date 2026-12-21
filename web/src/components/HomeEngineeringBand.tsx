/**
 * "Feel the Difference" engineering band — obsidian technical grid +
 * 2×2 graphite spec cards. Safety-orange accents, no icons.
 */

const SPECS = [
  {
    title: "Multi-density lattice",
    body: "Firmer where you need support. Softer under heel and forefoot. Cushion is printed into the structure.",
  },
  {
    title: "Engineered in-house",
    body: "Geometry, materials, and finishing designed by Voronyz — from lattice cells to sole tread.",
  },
  {
    title: "Printed to order",
    body: "Each pair starts as a file and becomes a one-piece print. No warehouse foam slabs waiting to flatten.",
  },
  {
    title: "One-piece print",
    body: "Sole and upper as one continuous structure. No glue lines. No stitched seams. Built to stay whole.",
  },
] as const;

export default function HomeEngineeringBand() {
  return (
    <section
      className="home-eng-band tech-obsidian"
      aria-labelledby="feel-the-difference-heading"
    >
      <div className="tech-grid" aria-hidden />
      <div className="home-eng-band__inner">
        <p className="tech-eyebrow">
          <span aria-hidden>— </span>Engineered to be worn
        </p>
        <h2
          id="feel-the-difference-heading"
          className="home-eng-band__title"
        >
          Feel the{" "}
          <span className="tech-accent">Difference</span>
        </h2>
        <p className="home-eng-band__lede">
          Lattice, not foam. Printed as one continuous piece — open cells that
          rebound, density tuned to the foot.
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
