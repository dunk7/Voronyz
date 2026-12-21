import { Suspense } from "react";
import ProductsContent from "@/app/products/ProductsContent";
import LogoLoader from "@/components/ui/LogoLoader";
import ShowroomExperience from "@/components/showroom/ShowroomExperience";
import HomeAdvancedFootwear from "@/components/footwear/HomeAdvancedFootwear";
import Image from "next/image";
import Link from "next/link";
import HeroParallax from "@/components/HeroParallax";
import { V3_SLIDES_HERO_IMAGE } from "@/lib/footwear";

/** ISR — homepage must not die on Netlify cold starts / slow DB. */
export const revalidate = 60;

function HomeSlide() {
  return (
    <section className="hero-stage relative left-1/2 my-16 w-screen max-w-[100vw] -translate-x-1/2 overflow-hidden bg-black sm:my-24">
      <div className="relative z-[1] mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <Link
          href="/products/v3-slides"
          className="group block outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          aria-label="Shop Voronyz Recovery Air Slides — 3D printed one-piece lattice footwear"
        >
          <div className="lg:ml-auto lg:w-2/3">
            <HeroParallax>
              <div className="relative aspect-[4/3] w-full cursor-pointer overflow-visible bg-black">
                <Image
                  src={V3_SLIDES_HERO_IMAGE}
                  alt="Voronyz Recovery Air Slides — 3D printed one-piece lattice footwear studio hero"
                  fill
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-contain object-center bg-black transition duration-300 group-hover:opacity-95"
                />
              </div>
            </HeroParallax>
          </div>
          <div className="mt-4 max-w-xl text-left">
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-neutral-400 transition-colors group-hover:text-neutral-200">
              Recovery Air Slides
            </p>
            <p className="mt-2 text-base leading-relaxed text-neutral-200 sm:text-lg">
              3D-printed as one piece.
            </p>
          </div>
        </Link>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="relative bg-black">
      {/* SEO H1 — visible brand grid leads; keep a clean document heading. */}
      <h1 className="sr-only">3D-printed footwear</h1>

      {/* 1) Advanced Footwear MUST be the first section at the top. */}
      <HomeAdvancedFootwear />

      {/* 2) Footwear showroom + apparel rack stacked (no floating mode toggle). */}
      <ShowroomExperience includeSeoHeading={false} sections="both" />

      {/* 3) Remaining shop sections (Advanced Footwear omitted — already above). */}
      <div className="bg-black">
        <Suspense
          fallback={
            <div className="container flex min-h-[40vh] items-center justify-center py-16">
              <LogoLoader size="lg" label="Loading" />
            </div>
          }
        >
          <ProductsContent
            showScrollCue
            embedded
            omitAdvancedFootwear
            afterAboutBlock={<HomeSlide />}
          />
        </Suspense>
      </div>
    </div>
  );
}
