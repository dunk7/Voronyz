import { Suspense } from "react";
import ProductsContent from "@/app/products/ProductsContent";
import LogoLoader from "@/components/ui/LogoLoader";
import ShowroomExperience from "@/components/showroom/ShowroomExperience";
import HomeEditorialHero from "@/components/HomeEditorialHero";
import TakeTheQuizPromo from "@/components/apparel/TakeTheQuizPromo";
import SustainabilitySection from "@/components/sustainability/SustainabilitySection";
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
          aria-label="Shop Voronyz Recovery Air Slides — 3D printed lattice footwear"
        >
          <div className="lg:ml-auto lg:w-2/3">
            <HeroParallax>
              <div className="relative aspect-[4/3] w-full cursor-pointer overflow-visible bg-black">
                <Image
                  src={V3_SLIDES_HERO_IMAGE}
                  alt="Voronyz Recovery Air Slides — 3D printed lattice footwear side view"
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
              Soft lattice underfoot. Built for everyday comfort.
            </p>
          </div>
        </Link>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="relative bg-[#0A0A0B]">
      {/* 1) Dark Matte Obsidian — SF runner hero. */}
      <HomeEditorialHero />

      {/* 2) ONE footwear universe — Zellerfeld spotlight showroom. */}
      <ShowroomExperience includeSeoHeading={false} sections="footwear" />

      {/* Shop Footwear CTA sits below the footwear rail (not in the hero). */}
      <div className="flex justify-center bg-[#0A0A0B] px-4 pb-10 pt-1 sm:pb-12">
        <Link href="/products" className="tech-cta-orange">
          Shop Footwear
        </Link>
      </div>

      {/* 3) Take the Quiz — prominent, right below footwear, before apparel & STLs. */}
      <div className="home-lab-section !py-10 sm:!py-12">
        <div className="tech-grid tech-grid--lab" aria-hidden />
        <div className="home-lab-section__inner">
          <TakeTheQuizPromo />
        </div>
      </div>

      {/* 4) Warm Studio Lab Alabaster — Apparel Rack (only apparel surface). */}
      <ShowroomExperience includeSeoHeading={false} sections="apparel" />

      {/* 5) STL → Celtic Mist → Engineering → scroll clip (no Reviews on home). */}
      <div className="bg-[var(--tech-lab)]">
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
            omitStepIntoHeading
            omitHomeFootwearHighlights
            omitHomeApparelTeaser
            afterAboutBlock={<HomeSlide />}
          />
        </Suspense>
      </div>

      {/* 6) Sustainability + customer-funded Ocean Cleanup. */}
      <SustainabilitySection variant="home" />
    </div>
  );
}
