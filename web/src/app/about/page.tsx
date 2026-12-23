import type { Metadata } from "next";
import TakeTheQuizPromo from "@/components/apparel/TakeTheQuizPromo";
import AboutStory from "@/components/about/AboutStory";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Voronyz — About",
  description:
    "Voronyz is a next-generation 3D-printed footwear brand engineering precision Voronoi lattice Recovery Air Slides, Sport Clogs, Dragonflies, Alien Runners, and Apocalypse Boots. Learn our story at voronyz.com.",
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

        <TakeTheQuizPromo />
      </div>
    </div>
  );
}


