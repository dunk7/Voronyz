"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { isWinterPairSeason, writeWinterPairOptIn } from "@/lib/winterPair";

/** Resets on a full reload, so a refresh can show the banner again. */
let shownThisLoad = false;

function hiddenPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname.startsWith("/orders") ||
    pathname.startsWith("/message") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/account")
  );
}

/**
 * Slim, text-only Winter announcement bar (desktop).
 * No photo modal — a large seasonal <img> was hijacking LCP even when delayed.
 * Cart discount still auto-applies on desktop and mobile via writeWinterPairOptIn().
 */
export default function WinterPairPopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isWinterPairSeason() || hiddenPath(pathname)) return;

    // Cart discount auto-applies identically on desktop and mobile — opt in
    // immediately so /cart math never waits on a Continue tap.
    writeWinterPairOptIn();

    // Mobile never shows the seasonal banner (keeps the header clean).
    const mq = window.matchMedia("(max-width: 767.98px)");
    if (mq.matches) return;
    if (shownThisLoad) return;

    shownThisLoad = true;
    setOpen(true);
  }, [pathname]);

  // Never keep the seasonal banner open under the mobile breakpoint.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767.98px)");
    const sync = () => {
      if (mq.matches) setOpen(false);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  function dismiss() {
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div
      className="relative z-[45] hidden border-b border-[#111111] bg-[#111111] text-[#FFFFFF] md:block"
      role="region"
      aria-label="Winter promotion"
      data-winter-promo-banner=""
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-4 py-2.5 sm:px-6">
        <p className="text-center text-xs font-medium tracking-wide text-[#FFFFFF] sm:text-sm">
          <span className="font-semibold uppercase tracking-[0.16em]">Winter</span>
          <span className="mx-1.5 text-white/50">·</span>
          <span>Half off the second item</span>
        </p>
        <button
          type="button"
          onClick={dismiss}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-[2px] px-2 py-1 text-xs font-medium uppercase tracking-[0.12em] text-white/70 transition hover:bg-white/10 hover:text-white sm:right-5"
          aria-label="Dismiss winter promotion"
        >
          Close
        </button>
      </div>
    </div>
  );
}
