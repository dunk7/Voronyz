import type { Metadata } from "next";
import ShowroomExperience from "@/components/showroom/ShowroomExperience";
import { brandTitle, brandDescription } from "@/lib/seo";

export const metadata: Metadata = {
  title: brandTitle("Showroom"),
  description: brandDescription(
    "Explore Voronyz 3D-printed footwear and apparel in an interactive showroom — glass shelves, hanging rack, and live add-to-bag."
  ),
  alternates: { canonical: "/showroom" },
};

export default function ShowroomPage() {
  return <ShowroomExperience sections="both" includeSeoHeading />;
}
