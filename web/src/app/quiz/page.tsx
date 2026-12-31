import type { Metadata } from "next";
import QuizClient from "./QuizClient";

export const metadata: Metadata = {
  title: "Take the Quiz | Voronyz",
  description:
    "Answer a few easy questions to match Recovery Air Slides, Sport Clogs, Loafers, Dragonflies, Alien Runners, T-Rexes, or Apocalypse Boots.",
  alternates: { canonical: "/quiz" },
};

export default function QuizPage() {
  return (
    <div className="studio-white-page relative min-h-[70vh] overflow-hidden bg-[#FFFFFF]">
      <div className="relative container py-14 sm:py-20 space-y-10">
        <div className="max-w-2xl mx-auto text-center hero-stagger-1">
          <p className="uppercase tracking-[0.28em] text-xs font-bold text-[#374151] mb-4">
            Voronyz
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#111111]">
            Take the Quiz
          </h1>
          <p className="mt-4 text-[#374151] text-base sm:text-lg leading-relaxed">
            Find the Right Pair
          </p>
        </div>

        <div className="relative hero-stagger-2">
          <QuizClient />
        </div>
      </div>
    </div>
  );
}
