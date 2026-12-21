"use client";

import { useEffect } from "react";

/**
 * Force reload / fresh navigations to land at the top of the page.
 * Guards against scroll restoration fighting focus or late layout shifts
 * (e.g. apparel rail centering) that can jump the viewport downward.
 */
export default function ScrollToTopOnLoad() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "manual";
      }
    } catch {
      // ignore
    }

    const hasHash = Boolean(window.location.hash);
    if (hasHash) return;

    const reset = () => {
      window.scrollTo(0, 0);
    };

    reset();
    // Catch late layout that would otherwise leave the window mid-page.
    const t1 = window.setTimeout(reset, 0);
    const t2 = window.setTimeout(reset, 120);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return null;
}
