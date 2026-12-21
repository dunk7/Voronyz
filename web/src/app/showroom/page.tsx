import type { Metadata } from "next";
import ShowroomExperience from "@/components/showroom/ShowroomExperience";
import { brandTitle, brandDescription } from "@/lib/seo";

/** ISR — avoid a fresh serverless+DB round-trip on every visit. */
export const revalidate = 60;

export const metadata: Metadata = {
  title: brandTitle("Showroom"),
  description: brandDescription(
    "Explore Voronyz 3D-printed footwear and apparel in the showroom — footwear rail, apparel rack, and direct product pages."
  ),
  alternates: { canonical: "/showroom" },
};

export default function ShowroomPage() {
  return <ShowroomExperience sections="both" includeSeoHeading />;
}
