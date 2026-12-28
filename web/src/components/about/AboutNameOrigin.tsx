/**
 * Subtle Voronoi cell line-art — muted, geometric, decorative only.
 */
function VoronoiAccent({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M18 36 L36 12 L60 8 L84 18 L102 36 L90 56 L60 64 L30 56 Z"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M36 12 L48 36 L30 56 M48 36 L84 18 M48 36 L90 56 M48 36 L60 8 M48 36 L60 64"
        stroke="currentColor"
        strokeWidth="0.75"
        strokeLinejoin="round"
      />
      <circle cx="48" cy="36" r="1.4" fill="currentColor" />
      <circle cx="36" cy="12" r="1.1" fill="currentColor" />
      <circle cx="84" cy="18" r="1.1" fill="currentColor" />
      <circle cx="90" cy="56" r="1.1" fill="currentColor" />
      <circle cx="30" cy="56" r="1.1" fill="currentColor" />
      <circle cx="60" cy="8" r="1.1" fill="currentColor" />
      <circle cx="60" cy="64" r="1.1" fill="currentColor" />
    </svg>
  );
}

export default function AboutNameOrigin() {
  return (
    <section
      aria-labelledby="about-name-origin-heading"
      className="max-w-3xl mx-auto text-center"
    >
      <VoronoiAccent className="mx-auto mb-8 h-14 w-auto text-neutral-300" />

      <p className="uppercase tracking-[0.25em] text-xs font-bold text-[#374151] mb-4">
        The Name
      </p>
      <h2
        id="about-name-origin-heading"
        className="text-3xl md:text-4xl font-bold text-[#111111] mb-8"
      >
        Why Voronyz
      </h2>

      <div className="prose prose-lg text-[#374151] leading-relaxed space-y-5 mx-auto text-left sm:text-center">
        <p>
          Voronyz takes its name from the{" "}
          <span className="text-[#111111] font-medium">Voronoi pattern</span>{" "}
          — a mathematical geometry that divides space into organic,
          interlocking cells.
        </p>
        <p>
          That geometry appears throughout life and biology: cellular
          structures, bone trabeculae, leaf veins, dragonfly wings. Nature&apos;s
          own way of balancing strength, lightness, and flexibility.
        </p>
      </div>

      <h3 className="mt-12 text-xl md:text-2xl font-semibold text-[#111111] mb-5">
        From Voronoi Pattern to Lattice Structures
      </h3>

      <div className="prose prose-lg text-[#374151] leading-relaxed space-y-5 mx-auto text-left sm:text-center">
        <p>
          Our first models used Voronoi patterns heavily. Working with them
          shaped the engineered lattice structures in our 3D-printed footwear
          today — some evolved into new lattices over time; others remain in
          the footwear we make now. Multi-density lattice engineering, built
          on the same structural logic.
        </p>
      </div>
    </section>
  );
}
