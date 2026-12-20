type PrintedFootwearEducationProps = {
  className?: string;
};

const TOPICS = [
  {
    title: "Printed as one piece",
    body: "No glue lines. No stitched seams. No foam slab waiting to flatten and peel. Sole and upper print as one continuous structure, so the shoe stays whole.",
  },
  {
    title: "Open Voronoi lattice",
    body: "The cells underfoot compress where you land and spring back. Flat EVA packs down and stays flat. This geometry keeps its bounce.",
  },
  {
    title: "Tuned density zones",
    body: "Firmer where you need grip and stability. Softer under the heel and forefoot. The cushion is built into the print, zone by zone.",
  },
  {
    title: "Ready for real days",
    body: "Naturally breathable. Water-friendly. Rinse clean and wear again. Made to go everywhere you actually go.",
  },
] as const;

export default function PrintedFootwearEducation({
  className = "",
}: PrintedFootwearEducationProps) {
  return (
    <section
      aria-labelledby="printed-footwear-education-heading"
      className={`rounded-2xl bg-white ring-1 ring-black/5 px-6 py-8 sm:px-10 sm:py-10 ${className}`}
    >
      <p className="text-xs uppercase tracking-[0.2em] text-neutral-500 text-center">
        Why it feels different
      </p>
      <h2
        id="printed-footwear-education-heading"
        className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-neutral-900 text-center"
      >
        Lattice, not foam
      </h2>
      <p className="mt-3 mx-auto max-w-2xl text-sm leading-6 text-neutral-600 text-center">
        Printed in one continuous piece. Open cells that rebound. Density tuned
        to the foot. Built to wear hard and rinse clean.
      </p>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 max-w-4xl mx-auto">
        {TOPICS.map((topic) => (
          <article key={topic.title} className="text-left">
            <h3 className="text-sm font-medium text-neutral-900">{topic.title}</h3>
            <p className="mt-2 text-sm leading-6 text-neutral-600">{topic.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
