import type { Metadata } from "next";
import SustainabilitySection from "@/components/sustainability/SustainabilitySection";

export const metadata: Metadata = {
  title: "Voronyz Sustainability & Ocean Cleanup",
  description:
    "Voronyz recycles PLA support filament and builds recyclable TPU footwear designed to last 2+ years. Co-founder Alex Chapman’s mission is to clean our oceans — donate directly to The Ocean Cleanup on theoceancleanup.com. Voronyz never collects donation funds.",
  alternates: { canonical: "/sustainability" },
};

export default function SustainabilityPage() {
  return (
    <main className="studio-white-page bg-[#FFFFFF]">
      <SustainabilitySection />
    </main>
  );
}
