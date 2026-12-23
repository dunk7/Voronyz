import type { Metadata } from "next";
import HomeStlListing from "@/components/HomeStlListing";
import { absoluteUrl } from "@/lib/seo";
import { STL_FILES_DESCRIPTION_SHORT, STL_FILES_THUMBNAIL_URL } from "@/lib/stlFiles";

export const revalidate = 60;

const TITLE = "Voronyz — Blueprints";
const DESCRIPTION = STL_FILES_DESCRIPTION_SHORT;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/blueprints" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/blueprints",
    siteName: "Voronyz",
    type: "website",
    images: [
      {
        url: absoluteUrl(STL_FILES_THUMBNAIL_URL),
        alt: "Voronyz Blueprints — raw 3D geometry files",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [absoluteUrl(STL_FILES_THUMBNAIL_URL)],
  },
};

/**
 * Dedicated Blueprints destination — tucked away from finished footwear.
 * /digital-files redirects here; PDP remains at /products/super-high-tech-stl.
 */
export default function BlueprintsPage() {
  return (
    <main className="bg-[#FFFFFF]">
      <section
        id="blueprints"
        aria-labelledby="blueprints-heading"
        className="home-lab-section"
      >
        <div className="tech-grid tech-grid--arch" aria-hidden />
        <div className="home-lab-section__inner">
          <h1 id="blueprints-heading" className="sr-only">
            Blueprints
          </h1>
          <HomeStlListing />
        </div>
      </section>
    </main>
  );
}
