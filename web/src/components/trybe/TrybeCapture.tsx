"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  parseTrybeClickFromSearch,
  writeTrybeClickCookie,
} from "@/lib/trybeClient";

/**
 * Persist Trybe creator-link click ids (?trybe=) for ~30 days so checkout
 * can attribute the eventual paid order.
 */
export default function TrybeCapture() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const fromParams = searchParams.get("trybe")?.trim();
    const fromSearch =
      fromParams ||
      parseTrybeClickFromSearch(
        typeof window !== "undefined" ? window.location.search : null
      );
    if (fromSearch) {
      writeTrybeClickCookie(fromSearch);
    }
  }, [searchParams]);

  return null;
}
