"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { isWinterPairSeason, writeWinterPairOptIn } from "@/lib/winterPair";
import { WINTER_PROMO_BANNER_DISMISSED_KEY } from "@/lib/winterPromoBanner";

export { WINTER_PROMO_BANNER_DISMISSED_KEY, winterPromoBannerBootScript } from "@/lib/winterPromoBanner";

/** Resets on a full reload unless sessionStorage also says dismissed. */
let dismissedThisLoad = false;

/** Fixed chrome height of the Winter announcement bar (matches `h-10`). */
export const WINTER_PROMO_BANNER_HEIGHT_CLASS = "h-10";

function readSessionDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(WINTER_PROMO_BANNER_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

function writeSessionDismissed(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(WINTER_PROMO_BANNER_DISMISSED_KEY, "1");
  } catch {
    /* private mode */
  }
}

function hiddenPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname.startsWith("/orders") ||
    pathname.startsWith("/message") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/account")
  );
}

export function shouldShowWinterPromoBanner(
  pathname: string | null,
  now = new Date(),
  opts?: { readSession?: boolean },
): boolean {
  // Module flag covers SPA navigations after × in this JS load.
  if (dismissedThisLoad) return false;
  // sessionStorage / dataset: skip on the SSR-matching first paint so hydration
  // stays stable; boot script + CSS already hide the bar before paint (CLS = 0).
  if (opts?.readSession !== false) {
    if (readSessionDismissed()) return false;
    if (
      typeof document !== "undefined" &&
      document.documentElement.dataset.winterBannerDismissed === "1"
    ) {
      return false;
    }
  }
  if (!isWinterPairSeason(now)) return false;
  if (hiddenPath(pathname)) return false;
  return true;
}

export function markWinterPromoBannerDismissed() {
  dismissedThisLoad = true;
  writeSessionDismissed();
  if (typeof document !== "undefined") {
    document.documentElement.dataset.winterBannerDismissed = "1";
  }
}

/**
 * Slim, text-only Winter announcement bar — lives inside the fixed header stack
 * so it stays 100% visible above the nav on desktop and mobile.
 * No photo — a seasonal <img> was hijacking LCP.
 * Cart discount still auto-applies via writeWinterPairOptIn().
 */
export default function WinterPairPopup({
  onVisibilityChange,
}: {
  onVisibilityChange?: (visible: boolean) => void;
} = {}) {
  const pathname = usePathname();
  // SSR + first client paint: ignore session so markup matches (CLS / hydration).
  const [visible, setVisible] = useState(() =>
    shouldShowWinterPromoBanner(pathname, new Date(), { readSession: false }),
  );

  useEffect(() => {
    const next = shouldShowWinterPromoBanner(pathname);
    setVisible(next);
    if (next) writeWinterPairOptIn();
  }, [pathname]);

  useEffect(() => {
    onVisibilityChange?.(visible);
  }, [visible, onVisibilityChange]);

  function dismiss() {
    markWinterPromoBannerDismissed();
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      className={`${WINTER_PROMO_BANNER_HEIGHT_CLASS} relative flex shrink-0 items-center border-b border-[#111111] bg-[#111111] text-[#FFFFFF]`}
      role="region"
      aria-label="Winter promotion"
      data-winter-promo-banner=""
    >
      <div className="relative mx-auto flex w-full max-w-7xl items-center justify-center px-10 sm:px-12">
        <p className="text-center text-[11px] font-medium uppercase tracking-[0.14em] text-[#FFFFFF] sm:text-xs sm:tracking-[0.16em]">
          <span className="md:hidden">WINTER · 50% OFF 2ND ITEM</span>
          <span className="hidden md:inline">
            <span className="font-semibold">Winter</span>
            <span className="mx-1.5 text-white/50">·</span>
            <span className="normal-case tracking-wide">
              Half off the second item
            </span>
          </span>
        </p>
        <button
          type="button"
          onClick={dismiss}
          className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[2px] text-base font-medium leading-none text-white/75 transition hover:bg-white/10 hover:text-white sm:right-3"
          aria-label="Dismiss winter promotion"
        >
          ×
        </button>
      </div>
    </div>
  );
}
