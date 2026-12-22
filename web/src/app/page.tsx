import { Suspense } from "react";
import type { Metadata } from "next";
import ProductsContent from "@/app/products/ProductsContent";
import LogoLoader from "@/components/ui/LogoLoader";
import ShowroomExperience from "@/components/showroom/ShowroomExperience";
import HomeEditorialHero from "@/components/HomeEditorialHero";
import TakeTheQuizPromo from "@/components/apparel/TakeTheQuizPromo";
import Image from "next/image";
import Link from "next/link";
import { V3_SLIDES_HERO_IMAGE } from "@/lib/footwear";
import {
  BRAND_DESCRIPTION,
  BRAND_NAME,
  BRAND_TAGLINE,
  DEFAULT_OG_IMAGE_PATH,
} from "@/lib/seo";

/** ISR — homepage must not die on Netlify cold starts / slow DB. */
export const revalidate = 60;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    title: `${BRAND_NAME} — ${BRAND_TAGLINE}`,
    description: BRAND_DESCRIPTION,
    url: "/",
    images: [
      {
        url: DEFAULT_OG_IMAGE_PATH,
        width: 2000,
        height: 2000,
        alt: "Voronyz Recovery Air Slides — 3D-printed lattice footwear",
      },
    ],
  },
};

function HomeSlide() {
  return (
    <section className="hero-stage relative left-1/2 my-16 w-screen max-w-[100vw] -translate-x-1/2 overflow-hidden bg-white sm:my-24">
      <div className="relative z-[1] mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <Link
          href="/products/v3-slides"
          className="group block outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
          aria-label="Shop Voronyz Recovery Air Slides — 3D printed lattice footwear"
        >
          <div className="lg:ml-auto lg:w-2/3">
            <div className="relative aspect-[4/3] w-full cursor-pointer overflow-visible bg-white">
              <Image
                src={V3_SLIDES_HERO_IMAGE}
                alt="Voronyz Recovery Air Slides — 3D printed lattice footwear side view"
                fill
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-contain object-center bg-white transition duration-300 group-hover:opacity-95"
              />
            </div>
          </div>
          <div className="mt-4 max-w-xl text-left">
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-neutral-500 transition-colors group-hover:text-neutral-800">
              Recovery Air Slides
            </p>
            <p className="mt-2 text-base leading-relaxed text-neutral-700 sm:text-lg">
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
      {/* 1) All Footwear lineup — horizontal luxury scroll of studio renders. */}
      <ShowroomExperience includeSeoHeading={false} sections="footwear" />

      {/* Shop Footwear CTA sits below the footwear rail. */}
      <div className="flex justify-center bg-white px-4 pb-10 pt-1 sm:pb-12">
        <Link href="/products" className="shop-footwear-cta">
          Shop Footwear
        </Link>
      </div>

      {/* 2) Editorial lifestyle hero. */}
      <HomeEditorialHero />

      {/* 3) Take the Quiz — prominent, before apparel & STLs. */}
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

    </div>
  );
}
