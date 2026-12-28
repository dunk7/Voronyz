import { Suspense } from "react";
import type { Metadata } from "next";
import ProductsContent from "@/app/products/ProductsContent";
import LogoLoader from "@/components/ui/LogoLoader";
import ShowroomExperience from "@/components/showroom/ShowroomExperience";
import HomeEditorialHero from "@/components/HomeEditorialHero";
import TakeTheQuizPromo from "@/components/apparel/TakeTheQuizPromo";
import Link from "next/link";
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

export default function Home() {
  return (
    <div className="relative bg-white">
      {/* 1) Hero first — introduce Voronyz before the product rail. */}
      <HomeEditorialHero />

      {/* 2) Footwear showcase on white architectural grid. */}
      <section className="home-arch-section" aria-label="Footwear collection">
        <div className="tech-grid tech-grid--arch" aria-hidden />
        <div className="home-arch-section__inner home-arch-section__inner--flush">
          <ShowroomExperience includeSeoHeading={false} sections="footwear" />
          <div className="flex justify-center px-4 pb-10 pt-1 sm:pb-12">
            <Link href="/products" className="shop-footwear-cta">
              Shop Footwear
            </Link>
          </div>
        </div>
      </section>

      {/* 3) Apparel studio grid — no scroll-hijack. */}
      <section
        className="home-arch-section home-arch-section--apparel"
        aria-label="Apparel"
      >
        <div className="tech-grid tech-grid--arch" aria-hidden />
        <div className="home-arch-section__inner home-arch-section__inner--flush">
          <ShowroomExperience includeSeoHeading={false} sections="apparel" />
        </div>
      </section>

      {/* 4) Engineering (Celtic Mist lives under Apparel → Accessories) */}
      <div className="bg-white">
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
          />
        </Suspense>
      </div>

      {/* 5) Take the Quiz — last content block before the site footer. */}
      <div className="home-arch-section !py-10 sm:!py-12">
        <div className="tech-grid tech-grid--arch" aria-hidden />
        <div className="home-arch-section__inner">
          <TakeTheQuizPromo />
        </div>
      </div>
    </div>
  );
}
