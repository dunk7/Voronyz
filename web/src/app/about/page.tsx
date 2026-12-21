import type { Metadata } from "next";
import TakeTheQuizPromo from "@/components/apparel/TakeTheQuizPromo";
import AboutStory from "@/components/about/AboutStory";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Voronyz — About",
  description:
    "Voronyz is 3D-printed footwear from voronyz.com — lattice slides and shoes engineered with foamed TPU for comfort and durability. Learn our story.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="bg-texture-white">
      <div className="container py-20 space-y-16">
        <div className="text-center max-w-4xl mx-auto">
          <p className="uppercase tracking-[0.25em] text-xs text-neutral-500 mb-6">Voronyz Engineering</p>
          <h1 className="text-4xl md:text-5xl font-bold text-neutral-900 mb-8">About Voronyz</h1>
        </div>

        <AboutStory priority />

        <TakeTheQuizPromo />
      </div>
    </div>
  );
}


