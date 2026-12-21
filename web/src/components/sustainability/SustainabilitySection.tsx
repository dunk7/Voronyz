import Link from "next/link";
import OceanCleanupLeaderboard from "@/components/sustainability/OceanCleanupLeaderboard";
import { OCEAN_CLEANUP_DONATE_URL } from "@/lib/oceanCleanup";

type Props = {
  /** Compact homepage teaser vs full /sustainability page content. */
  variant?: "page" | "home";
};

export default function SustainabilitySection({ variant = "page" }: Props) {
  const isHome = variant === "home";

  return (
    <section
      className={
        isHome
          ? "home-lab-section"
          : "relative overflow-hidden bg-[#F4F8F6] text-neutral-900"
      }
      aria-labelledby={
        isHome ? "home-sustainability-heading" : "sustainability-heading"
      }
    >
      {isHome ? <div className="tech-grid tech-grid--lab" aria-hidden /> : null}
      <div
        className={
          isHome
            ? "home-lab-section__inner"
            : "relative mx-auto max-w-5xl px-4 py-14 sm:px-8 sm:py-20"
        }
      >
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-800/70">
            Sustainability
          </p>
          <h2
            id={isHome ? "home-sustainability-heading" : "sustainability-heading"}
            className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl"
          >
            Built cleaner. Worn longer. Cleanup funded by the community.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-[15px]">
            Voronyz footwear is recyclable TPU printed on demand — designed to last
            2+ years — while we recycle our own PLA support filament and invite
            customers to fund ocean plastic cleanup directly.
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
              <h3 className="text-[15px] font-semibold tracking-tight text-neutral-950">
                {card.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                {card.body}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href={OCEAN_CLEANUP_DONATE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-full bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
          >
            Donate
          </a>
          {isHome ? (
            <Link
              href="/sustainability"
              className="inline-flex items-center justify-center rounded-full bg-neutral-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
            >
              Full sustainability story
            </Link>
          ) : null}
        </div>

        {!isHome ? (
          <div className="mt-12">
            <OceanCleanupLeaderboard />
          </div>
        ) : (
          <p className="mx-auto mt-6 max-w-2xl text-center text-xs leading-relaxed text-neutral-500">
            Donations go directly to American Friends of The Ocean Cleanup
            (501(c)(3)). Voronyz does not collect, hold, or process charitable funds.
          </p>
        )}
      </div>
    </section>
  );
}
