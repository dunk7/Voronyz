"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  captureLandingAttribution,
  flushAnalytics,
  getAnalyticsVisitorId,
  installAnalyticsLifecycle,
  trackPageView,
  trackProductTime,
  trackProductView,
  trackScrollDepth,
} from "@/lib/analyticsClient";

const SCROLL_MARKS = [25, 50, 75, 100] as const;

/**
 * Global first-party tracker: page views, landing attribution, product scroll /
 * time-on-page. Mount once in the root layout (Suspense for useSearchParams).
 */
export default function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const productEnteredAt = useRef<number | null>(null);
  const productSlugRef = useRef<string | null>(null);
  const scrollMarksRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    installAnalyticsLifecycle();
    getAnalyticsVisitorId();
  }, []);

  // Capture first-touch UTM / click ids on landing.
  useEffect(() => {
    captureLandingAttribution(
      searchParams?.toString() ? `?${searchParams.toString()}` : window.location.search,
      document.referrer
    );
  }, [searchParams]);

  // Page views + product_view on PDP routes.
  useEffect(() => {
    if (!pathname) return;
    // Skip admin / private surfaces
    if (
      pathname.startsWith("/orders") ||
      pathname.startsWith("/message") ||
      pathname.startsWith("/api")
    ) {
      return;
    }

    // Flush prior product time before switching pages
    if (productSlugRef.current && productEnteredAt.current != null) {
      trackProductTime(
        productSlugRef.current,
        Date.now() - productEnteredAt.current
      );
      void flushAnalytics();
    }

    trackPageView(pathname);

    const productMatch = pathname.match(/^\/products\/([^/]+)\/?$/);
    if (productMatch) {
      const slug = decodeURIComponent(productMatch[1]);
      productSlugRef.current = slug;
      productEnteredAt.current = Date.now();
      scrollMarksRef.current = new Set();
      trackProductView(slug, pathname);
    } else {
      productSlugRef.current = null;
      productEnteredAt.current = null;
      scrollMarksRef.current = new Set();
    }
  }, [pathname]);

  // Scroll depth on product pages.
  useEffect(() => {
    if (!pathname?.startsWith("/products/")) return;

    const onScroll = () => {
      const slug = productSlugRef.current;
      if (!slug) return;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const depth = Math.min(
        100,
        Math.round((window.scrollY / scrollable) * 100)
      );
      for (const mark of SCROLL_MARKS) {
        if (depth >= mark && !scrollMarksRef.current.has(mark)) {
          scrollMarksRef.current.add(mark);
          trackScrollDepth(slug, mark);
        }
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // Final product time on unload.
  useEffect(() => {
    const onHide = () => {
      if (productSlugRef.current && productEnteredAt.current != null) {
        trackProductTime(
          productSlugRef.current,
          Date.now() - productEnteredAt.current
        );
        productEnteredAt.current = Date.now();
      }
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, []);

  return null;
}
