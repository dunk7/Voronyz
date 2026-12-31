import type { Metadata } from "next";
import TakeTheQuizPromo from "@/components/apparel/TakeTheQuizPromo";
import AboutNameOrigin from "@/components/about/AboutNameOrigin";
import AboutStory from "@/components/about/AboutStory";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Voronyz — About",
  description:
    "Voronyz takes its name from the Voronoi pattern. Learn how that geometry shapes our 3D-printed footwear and lattice structures — Recovery Air Slides, Sport Clogs, Loafers, Dragonflies, Alien Runners, and Apocalypse Boots.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="studio-white-page bg-[#FFFFFF]">
      <div className="container py-20 space-y-16">
        <div className="text-center max-w-4xl mx-auto">
          <p className="uppercase tracking-[0.25em] text-xs font-bold text-[#374151] mb-6">Voronyz Engineering</p>
          <h1 className="text-4xl md:text-5xl font-bold text-[#111111] mb-8">About Voronyz</h1>
        </div>

        <AboutStory priority />

        <AboutNameOrigin />

        <TakeTheQuizPromo />
      </div>
    </div>
  );
}


