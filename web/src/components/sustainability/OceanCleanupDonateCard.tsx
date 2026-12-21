import Image from "next/image";
import {
  OCEAN_CLEANUP_CTA_LABEL,
  OCEAN_CLEANUP_DONATE_URL,
  OCEAN_CLEANUP_FUND_HOST,
  OCEAN_CLEANUP_ORG_NAME,
  OCEAN_CLEANUP_PREVIEW_IMAGE,
  OCEAN_CLEANUP_SITE_HOST,
} from "@/lib/oceanCleanup";

/**
 * Destination card for The Ocean Cleanup — external donate only.
 * No forms, no name/amount inputs, no funds touch Voronyz.
 */
export default function OceanCleanupDonateCard() {
  return (
    <section
      className="overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-black/5"
      aria-labelledby="ocean-cleanup-donate-heading"
    >
      <div className="grid lg:grid-cols-[1.15fr_1fr]">
        <a
          href={OCEAN_CLEANUP_DONATE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group relative block min-h-[220px] overflow-hidden bg-sky-950 sm:min-h-[280px]"
          aria-label={`${OCEAN_CLEANUP_CTA_LABEL} — opens ${OCEAN_CLEANUP_FUND_HOST}`}
        >
          <Image
            src={OCEAN_CLEANUP_PREVIEW_IMAGE}
            alt="The Ocean Cleanup System 03 collecting plastic from the ocean"
            fill
            sizes="(max-width: 1024px) 100vw, 55vw"
            className="object-cover transition duration-500 group-hover:scale-[1.02]"
            priority
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent"
            aria-hidden
          />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 sm:p-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/75">
                Independent nonprofit
              </p>
              <p className="mt-1 text-lg font-semibold tracking-tight text-white sm:text-xl">
                The Ocean Cleanup
              </p>
              <p className="mt-1 text-sm text-white/80">{OCEAN_CLEANUP_SITE_HOST}</p>
            </div>
            <span
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-lg text-white ring-1 ring-white/25 backdrop-blur-sm transition group-hover:bg-white/25"
              aria-hidden
            >
              ↗
            </span>
          </div>
        </a>

        <div className="flex flex-col justify-center px-5 py-7 sm:px-8 sm:py-9">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-700/80">
            Direct to {OCEAN_CLEANUP_FUND_HOST}
          </p>
          <h2
            id="ocean-cleanup-donate-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl"
          >
            Clean the oceans. Not a Voronyz donation.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-[15px]">
            Co-founder Alex Chapman’s mission is to clean our oceans — so we send
            supporters straight to The Ocean Cleanup.{" "}
            <span className="font-medium text-neutral-900">
              100% goes directly to {OCEAN_CLEANUP_ORG_NAME}
            </span>
            . Voronyz never collects, holds, or touches donation funds.
          </p>

          <p className="mt-4 inline-flex w-fit items-center rounded-full bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-950 ring-1 ring-sky-100">
            100% goes directly to The Ocean Cleanup — not Voronyz
          </p>

          <a
            href={OCEAN_CLEANUP_DONATE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex w-fit items-center justify-center rounded-full bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
          >
            {OCEAN_CLEANUP_CTA_LABEL}
          </a>
          <p className="mt-3 text-xs leading-relaxed text-neutral-500">
            Opens {OCEAN_CLEANUP_DONATE_URL}. You donate on their site — we never
            take a cut.
          </p>
        </div>
      </div>
    </section>
  );
}
