import Image from "next/image";
import Link from "next/link";
import HeroParallax from "@/components/HeroParallax";
import { Suspense } from "react";
import ProductsContent from "@/app/products/ProductsContent";
import LogoLoader from "@/components/ui/LogoLoader";
import { V3_SLIDES_HERO_IMAGE } from "@/lib/footwear";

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
                  priority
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
    <div className="relative">
      <section className="hero-stage hero-industrial relative left-1/2 w-screen max-w-[100vw] -translate-x-1/2 overflow-hidden">
        <Image
          src={V3_SLIDES_HERO_IMAGE}
          alt="Voronyz Recovery Air Slides — flagship 3D-printed lattice footwear on white studio"
          fill
          priority
          sizes="100vw"
          className="hero-industrial-photo"
        />
        <div className="hero-industrial-scrim" aria-hidden />
        <div className="relative z-[1] mx-auto flex min-h-[inherit] w-full max-w-[90rem] flex-col justify-end px-4 pb-12 pt-24 sm:px-6 sm:pb-16 sm:pt-28 lg:px-10 lg:pb-20">
          <div className="max-w-3xl space-y-5 text-left sm:space-y-6">
            <h1 className="hero-industrial-title text-5xl font-semibold leading-[0.95] tracking-tight xs:text-6xl sm:text-7xl md:text-8xl">
              3D-printed footwear
            </h1>
            <p className="hero-industrial-support max-w-md text-base leading-relaxed sm:text-lg">
              Lattice-engineered slides, slip-ons, and sneakers — built as one piece.
            </p>
          </div>
        </div>
      </section>

      {/* Solid black below the industrial hero — hex honeycomb stays on /products and other shop pages. */}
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
            afterAboutBlock={<HomeSlide />}
          />
        </Suspense>
      </div>
    </div>
  );
}
