"use client";

import Link from "next/link";

const CTA_CLASS =
  "inline-flex min-h-11 items-center justify-center rounded-[2px] bg-neutral-900 px-7 py-3 text-sm font-medium text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2";

type TakeTheQuizPromoProps = {
  className?: string;
};

export default function TakeTheQuizPromo({ className = "" }: TakeTheQuizPromoProps) {
  return (
    <aside
      aria-labelledby="take-the-quiz-heading"
      className={`rounded-[2px] bg-white ring-1 ring-black/5 px-6 py-8 sm:px-10 sm:py-10 text-center ${className}`}
    >
      <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">Find your match</p>
      <h3
        id="take-the-quiz-heading"
        className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-neutral-900"
      >
        Take the Quiz
      </h3>
      <p className="mt-2 mx-auto max-w-md text-sm text-neutral-500">
        Match Recovery Air Slides, Sport Clogs, Loafers, Dragonflies, Alien Runners, or Apocalypse Boots.
      </p>
      <div className="mt-6 flex justify-center">
        <Link href="/quiz" className={CTA_CLASS}>
          Take the Quiz
        </Link>
      </div>
    </aside>
  );
}
