import OceanCleanupDonateCard from "@/components/sustainability/OceanCleanupDonateCard";

export default function SustainabilitySection() {
  return (
    <section
      className="relative overflow-hidden bg-[#F4F8F6] text-neutral-900"
      aria-labelledby="sustainability-heading"
    >
      <div className="relative mx-auto max-w-5xl px-4 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-800/70">
            Sustainability
          </p>
          <h1
            id="sustainability-heading"
            className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl"
          >
            Built cleaner. Worn longer.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-[15px]">
            Recyclable TPU printed on demand — engineered to last 2+ years — while
            we recycle our own PLA support filament instead of tossing it.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:mt-12 sm:grid-cols-3">
          {[
            {
              title: "Recycled PLA support filament",
              body: "We collect PLA support material and production scrap from our own printers, then recycle it back into the workflow instead of treating it as disposable waste.",
            },
            {
              title: "Recyclable TPU footwear, 2+ years",
              body: "Voronyz TPU pairs are recyclable and built for real durability — lasting 2+ years of wear instead of falling apart like disposable glued foam shoes.",
            },
            {
              title: "Why this beats traditional manufacturing",
              body: "Traditional shoes lean on toxic glues, inseparable multi-material layers that can’t be recycled, factory overproduction, global shipping waste, and millions of tons of shoes in landfills every year. We print cleaner TPU on demand and recycle PLA supports.",
            },
          ].map((card) => (
            <article
              key={card.title}
              className="rounded-[1.35rem] bg-white/90 px-5 py-6 ring-1 ring-black/5"
            >
              <h2 className="text-[15px] font-semibold tracking-tight text-neutral-950">
                {card.title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                {card.body}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-12">
          <OceanCleanupDonateCard />
        </div>
      </div>
    </section>
  );
}
