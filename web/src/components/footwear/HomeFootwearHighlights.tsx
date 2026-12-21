"use client";

import Link from "next/link";
import HomeProductSpotlight from "@/components/footwear/HomeProductSpotlight";

/** Main wearable shoes highlighted individually on the home page.
 *  Dragonfly stays in All Footwear only — a third spotlight took too much space. */
const SPOTLIGHT_SLUGS = ["v3-slides", "slip-ons"] as const;

type Props = {
  /**
   * Homepage already leads with "Step Into the Future" in the editorial hero —
   * hide the duplicate heading when embedded there.
   */
  hideHeading?: boolean;
};

export default function HomeFootwearHighlights({ hideHeading = false }: Props) {
  return (
    <div id="footwear" className="space-y-16 sm:space-y-24">
      {hideHeading ? null : (
        <header className="text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-neutral-900 sm:text-[1.75rem]">
            <Link
              href="/products"
              className="rounded-sm text-inherit no-underline transition-colors hover:text-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
            >
              Step into the future
            </Link>
          </h2>
        </header>
      )}

      <section aria-label="Recovery Air Slides">
        <HomeProductSpotlight slug={SPOTLIGHT_SLUGS[0]} />
      </section>

      <section aria-label="Sport Clogs">
        <HomeProductSpotlight slug={SPOTLIGHT_SLUGS[1]} />
      </section>
    </div>
  );
}
