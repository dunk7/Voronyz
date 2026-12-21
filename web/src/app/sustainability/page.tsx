import type { Metadata } from "next";
import SustainabilitySection from "@/components/sustainability/SustainabilitySection";

export const metadata: Metadata = {
  title: "Voronyz Sustainability & Ocean Cleanup",
  description:
    "Voronyz recycles PLA support filament, builds recyclable TPU footwear designed to last 2+ years, and hosts a customer-funded Ocean Cleanup leaderboard. Donations go directly to American Friends of The Ocean Cleanup.",
};

export default function SustainabilityPage() {
  return (
    <main className="bg-[#F4F8F6]">
      <SustainabilitySection variant="page" />
    </main>
  );
}
