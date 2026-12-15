/**
 * Tiny first-party analytics client. No PII — anonymous visitor + session ids only.
 * Batches events and flushes via sendBeacon / keepalive fetch so rendering stays free.
 */

import { inferTrafficSource } from "@/lib/analyticsShared";

export type ClientAnalyticsEvent = {
  name: string;
  path?: string;
  referrer?: string;
  productSlug?: string;
  orderId?: string;
  amountCents?: number;
  source?: string;
  device?: string;
  payload?: Record<string, unknown>;
  ts?: number;
};

const VISITOR_KEY = "vz_aid";
const SESSION_KEY = "vz_sid";
const SESSION_TS_KEY = "vz_sid_ts";
const SOURCE_KEY = "vz_src";
const SESSION_TTL_MS = 30 * 60 * 1000;
const FLUSH_MS = 2000;
const MAX_QUEUE = 40;

let queue: ClientAnalyticsEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let installed = false;

function randomId(prefix: string): string {
  const bytes =
    typeof crypto !== "undefined" && crypto.getRandomValues
      ? crypto.getRandomValues(new Uint8Array(12))
      : null;
  if (bytes) {
    return (
      prefix +
      Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
    );
  }
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* private mode / quota */
  }
  try {
    const maxAge = 60 * 60 * 24 * 365;
    const secure =
      typeof location !== "undefined" && location.protocol === "https:"
        ? "; Secure"
        : "";
    document.cookie = `${key}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
  } catch {
    /* ignore */
  }
}

function readCookie(name: string): string | null {
  try {
    const match = document.cookie.match(
      new RegExp(`(?:^|; )${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=([^;]*)`)
    );
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

export function getAnalyticsVisitorId(): string {
  if (typeof window === "undefined") return "server";
  const existing = readStorage(VISITOR_KEY) || readCookie(VISITOR_KEY);
  if (existing && /^[a-zA-Z0-9_-]+$/.test(existing)) return existing;
  const id = randomId("v_");
  writeStorage(VISITOR_KEY, id);
  return id;
}

export function getAnalyticsSessionId(): string {
  if (typeof window === "undefined") return "server";
  const now = Date.now();
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    const tsRaw = sessionStorage.getItem(SESSION_TS_KEY);
    const ts = tsRaw ? Number(tsRaw) : 0;
    if (existing && now - ts < SESSION_TTL_MS) {
      sessionStorage.setItem(SESSION_TS_KEY, String(now));
      return existing;
    }
  } catch {
    /* ignore */
  }
  const id = randomId("s_");
  try {
    sessionStorage.setItem(SESSION_KEY, id);
    sessionStorage.setItem(SESSION_TS_KEY, String(now));
  } catch {
    /* ignore */
  }
  return id;
}

export function detectDevice(): "mobile" | "desktop" | "tablet" {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone|iPod/i.test(ua)) return "mobile";
  if (typeof window !== "undefined" && window.matchMedia) {
    try {
      if (window.matchMedia("(max-width: 768px)").matches) return "mobile";
    } catch {
      /* ignore */
    }
  }
  return "desktop";
}

export function captureLandingAttribution(search?: string, referrer?: string): string {
  if (typeof window === "undefined") return "direct";
  const existing = readStorage(SOURCE_KEY) || readCookie(SOURCE_KEY);
  if (existing) return existing;

  const params = new URLSearchParams(
    search ?? (typeof window !== "undefined" ? window.location.search : "")
  );
  const source = inferTrafficSource({
    utmSource: params.get("utm_source"),
    utmMedium: params.get("utm_medium"),
    fbclid: params.get("fbclid"),
    gclid: params.get("gclid"),
    ttclid: params.get("ttclid"),
    referrer: referrer ?? document.referrer ?? "",
  });
  writeStorage(SOURCE_KEY, source);
  return source;
}

export function getFirstTouchSource(): string {
  if (typeof window === "undefined") return "direct";
  return (
    readStorage(SOURCE_KEY) ||
    readCookie(SOURCE_KEY) ||
    captureLandingAttribution()
  );
}

function scheduleFlush(): void {
  if (flushTimer != null) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushAnalytics();
  }, FLUSH_MS);
}

export function track(event: ClientAnalyticsEvent): void {
  if (typeof window === "undefined") return;
  if (queue.length >= MAX_QUEUE) queue.shift();
  queue.push({
    ...event,
    ts: event.ts ?? Date.now(),
    source: event.source || getFirstTouchSource(),
    device: event.device || detectDevice(),
    path: event.path || window.location.pathname,
    referrer:
      event.referrer === undefined ? document.referrer || undefined : event.referrer,
  });
  scheduleFlush();
}

export async function flushAnalytics(): Promise<void> {
  if (typeof window === "undefined") return;
  if (flushTimer != null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (!queue.length) return;

  const batch = queue.splice(0, MAX_QUEUE);
  const body = JSON.stringify({
    visitorId: getAnalyticsVisitorId(),
    sessionId: getAnalyticsSessionId(),
    source: getFirstTouchSource(),
    device: detectDevice(),
    events: batch,
  });

  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      const ok = navigator.sendBeacon("/api/track", blob);
      if (ok) return;
    }
    await fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
      cache: "no-store",
    });
  } catch {
    // Re-queue a small amount on failure so soft network blips don't lose everything.
    queue = batch.slice(0, 10).concat(queue).slice(0, MAX_QUEUE);
  }
}

export function installAnalyticsLifecycle(): void {
  if (typeof window === "undefined" || installed) return;
  installed = true;
  const onHide = () => {
    void flushAnalytics();
  };
  window.addEventListener("pagehide", onHide);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") onHide();
  });
}

/** Helpers for product / cart wiring. */
export function trackPageView(path?: string): void {
  track({ name: "page_view", path });
}

export function trackProductView(productSlug: string, path?: string): void {
  track({ name: "product_view", productSlug, path });
}

export function trackSizeSelected(productSlug: string, size: string): void {
  track({
    name: "size_selected",
    productSlug,
    payload: { size },
  });
}

export function trackColorSelected(productSlug: string, color: string): void {
  track({
    name: "color_selected",
    productSlug,
    payload: { color },
  });
}

export function trackAddToCart(productSlug: string, payload?: Record<string, unknown>): void {
  track({ name: "add_to_cart", productSlug, payload });
}

export function trackCartView(): void {
  track({ name: "cart_view", path: "/cart" });
}

export function trackCheckoutStarted(payload?: Record<string, unknown>): void {
  track({ name: "checkout_started", path: "/cart", payload });
}

export function trackViewer360Drag(productSlug = "v3-slides"): void {
  track({ name: "viewer_360_drag", productSlug, path: `/products/${productSlug}` });
}

export function trackScrollDepth(productSlug: string, depth: number): void {
  track({
    name: "scroll_depth",
    productSlug,
    payload: { depth },
  });
}

export function trackProductTime(productSlug: string, durationMs: number): void {
  if (durationMs < 1000) return;
  track({
    name: "product_time",
    productSlug,
    payload: { durationMs: Math.round(durationMs) },
  });
}
