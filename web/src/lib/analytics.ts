import { createHash, randomBytes } from "crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  isAnalyticsEventName,
  type AnalyticsEventName,
  type AnalyticsRange,
  type AnalyticsSummary,
} from "@/lib/analyticsShared";

export {
  ANALYTICS_EVENT_NAMES,
  inferTrafficSource,
  isAnalyticsEventName,
  type AnalyticsEventName,
  type AnalyticsRange,
  type AnalyticsSummary,
} from "@/lib/analyticsShared";

export type IncomingAnalyticsEvent = {
  name: string;
  visitorId?: string | null;
  sessionId?: string | null;
  path?: string | null;
  referrer?: string | null;
  productSlug?: string | null;
  orderId?: string | null;
  amountCents?: number | null;
  source?: string | null;
  device?: string | null;
  payload?: Record<string, unknown> | null;
  ts?: number | null;
};

const MAX_BATCH = 25;
const MAX_STRING = 500;
const BOT_UA =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegram|preview|headless|phantom|selenium|puppeteer|httpclient|python-requests|curl|wget|go-http|scrapy/i;

let analyticsTableReady: Promise<void> | null = null;

/** Create AnalyticsEvent storage if migrations have not been applied yet. */
export async function ensureAnalyticsStore(): Promise<void> {
  if (!analyticsTableReady) {
    analyticsTableReady = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "AnalyticsEvent" (
          "id" TEXT NOT NULL,
          "name" TEXT NOT NULL,
          "visitorId" TEXT NOT NULL,
          "sessionId" TEXT NOT NULL,
          "path" TEXT,
          "referrer" TEXT,
          "productSlug" TEXT,
          "orderId" TEXT,
          "amountCents" INTEGER,
          "source" TEXT,
          "device" TEXT,
          "payload" JSONB,
          "ipHash" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "AnalyticsEvent_pkey" PRIMARY KEY ("id")
        )
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "AnalyticsEvent_name_createdAt_idx"
        ON "AnalyticsEvent"("name", "createdAt")
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "AnalyticsEvent_visitorId_createdAt_idx"
        ON "AnalyticsEvent"("visitorId", "createdAt")
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "AnalyticsEvent_sessionId_createdAt_idx"
        ON "AnalyticsEvent"("sessionId", "createdAt")
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "AnalyticsEvent_createdAt_idx"
        ON "AnalyticsEvent"("createdAt")
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "AnalyticsEvent_source_createdAt_idx"
        ON "AnalyticsEvent"("source", "createdAt")
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "AnalyticsEvent_path_createdAt_idx"
        ON "AnalyticsEvent"("path", "createdAt")
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "AnalyticsEvent_orderId_idx"
        ON "AnalyticsEvent"("orderId")
      `);
    })().catch((error) => {
      analyticsTableReady = null;
      throw error;
    });
  }
  await analyticsTableReady;
}

export function hashAnalyticsIp(ip: string | null | undefined): string | null {
  const value = (ip || "").trim();
  if (!value) return null;
  return createHash("sha256")
    .update(`voronyz-analytics:${value}`)
    .digest("hex")
    .slice(0, 32);
}

export function isAnalyticsBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua || !ua.trim()) return true;
  return BOT_UA.test(ua);
}

function clip(value: string | null | undefined, max = MAX_STRING): string | null {
  const trimmed = (value || "").trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function normalizeId(value: string | null | undefined, fallbackPrefix: string): string {
  const clipped = clip(value, 80);
  if (clipped && /^[a-zA-Z0-9_-]+$/.test(clipped)) return clipped;
  return `${fallbackPrefix}_${randomBytes(8).toString("hex")}`;
}

function normalizeDevice(value: string | null | undefined): string | null {
  const v = (value || "").trim().toLowerCase();
  if (v === "mobile" || v === "desktop" || v === "tablet") return v;
  return null;
}

function normalizeSource(value: string | null | undefined): string | null {
  const v = clip(value, 64);
  if (!v) return null;
  return v.toLowerCase().replace(/[^a-z0-9_-]/g, "_").slice(0, 32);
}

export function rangeStart(range: AnalyticsRange, now = new Date()): Date {
  const start = new Date(now);
  if (range === "today") {
    start.setHours(0, 0, 0, 0);
    return start;
  }
  const days = range === "7d" ? 7 : 30;
  start.setTime(start.getTime() - days * 24 * 60 * 60 * 1000);
  return start;
}

export function parseAnalyticsRange(value: string | null | undefined): AnalyticsRange {
  if (value === "today" || value === "7d" || value === "30d") return value;
  return "7d";
}

type RateBucket = number[];
const rateBuckets = new Map<string, RateBucket>();

/** Simple sliding-window rate limit (per warm instance). */
export function checkAnalyticsRateLimit(
  key: string,
  limit = 60,
  windowMs = 60_000
): boolean {
  const now = Date.now();
  const prev = rateBuckets.get(key) || [];
  const next = prev.filter((t) => now - t < windowMs);
  if (next.length >= limit) {
    rateBuckets.set(key, next);
    return false;
  }
  next.push(now);
  rateBuckets.set(key, next);
  // Cap map size in long-lived processes
  if (rateBuckets.size > 5000) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey) rateBuckets.delete(oldestKey);
  }
  return true;
}

export async function recordAnalyticsEvents(input: {
  events: IncomingAnalyticsEvent[];
  ipHash?: string | null;
  fallbackDevice?: string | null;
}): Promise<number> {
  const events = input.events.slice(0, MAX_BATCH);
  if (!events.length) return 0;

  await ensureAnalyticsStore();

  const rows = events
    .filter((e) => e && isAnalyticsEventName(String(e.name || "")))
    .map((e) => {
      const name = String(e.name) as AnalyticsEventName;
      const visitorId = normalizeId(e.visitorId, "v");
      const sessionId = normalizeId(e.sessionId, "s");
      const amount =
        typeof e.amountCents === "number" && Number.isFinite(e.amountCents)
          ? Math.max(0, Math.round(e.amountCents))
          : null;
      const payload: Prisma.InputJsonValue | undefined =
        e.payload && typeof e.payload === "object" && !Array.isArray(e.payload)
          ? (e.payload as Prisma.InputJsonValue)
          : undefined;

      return {
        name,
        visitorId,
        sessionId,
        path: clip(e.path, 300),
        referrer: clip(e.referrer, 500),
        productSlug: clip(e.productSlug, 120),
        orderId: clip(e.orderId, 80),
        amountCents: amount,
        source: normalizeSource(e.source),
        device: normalizeDevice(e.device) || normalizeDevice(input.fallbackDevice),
        payload,
        ipHash: input.ipHash ?? null,
      } satisfies Prisma.AnalyticsEventCreateManyInput;
    });

  if (!rows.length) return 0;

  // Prefer createMany; fall back to sequential inserts if the Prisma client
  // was generated before this model existed in a given deploy.
  try {
    const result = await prisma.analyticsEvent.createMany({ data: rows });
    return result.count;
  } catch (err) {
    console.error("analytics createMany failed, trying sequential:", err);
    let inserted = 0;
    for (const row of rows) {
      try {
        await prisma.analyticsEvent.create({ data: row });
        inserted += 1;
      } catch (inner) {
        console.error("analytics create failed:", inner);
      }
    }
    return inserted;
  }
}

export type PurchaseAnalyticsInput = {
  orderId: string;
  totalCents: number;
  visitorId?: string | null;
  sessionId?: string | null;
  source?: string | null;
  device?: string | null;
  path?: string | null;
  productSlug?: string | null;
};

/** Idempotent purchase event keyed by orderId. */
export async function recordPurchaseAnalytics(
  input: PurchaseAnalyticsInput
): Promise<void> {
  const orderId = clip(input.orderId, 80);
  if (!orderId) return;

  try {
    await ensureAnalyticsStore();
    const existing = await prisma.analyticsEvent.findFirst({
      where: { name: "purchase", orderId },
      select: { id: true },
    });
    if (existing) return;

    await prisma.analyticsEvent.create({
      data: {
        name: "purchase",
        visitorId: normalizeId(input.visitorId, "v"),
        sessionId: normalizeId(input.sessionId, "s"),
        orderId,
        amountCents: Math.max(0, Math.round(input.totalCents || 0)),
        source: normalizeSource(input.source),
        device: normalizeDevice(input.device),
        path: clip(input.path, 300) || "/checkout/success",
        productSlug: clip(input.productSlug, 120),
      },
    });
  } catch (err) {
    console.error("recordPurchaseAnalytics failed:", err);
  }
}

export function notifyPurchaseAnalytics(input: PurchaseAnalyticsInput): void {
  void recordPurchaseAnalytics(input).catch((err) => {
    console.error("notifyPurchaseAnalytics failed:", err);
  });
}

function pct(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.round((part / whole) * 1000) / 10;
}

export async function getAnalyticsSummary(
  range: AnalyticsRange
): Promise<AnalyticsSummary> {
  await ensureAnalyticsStore();
  const to = new Date();
  const from = rangeStart(range, to);

  const events = await prisma.analyticsEvent.findMany({
    where: { createdAt: { gte: from, lte: to } },
    select: {
      name: true,
      visitorId: true,
      sessionId: true,
      path: true,
      source: true,
      device: true,
      payload: true,
      orderId: true,
    },
  });

  const visitors = new Set<string>();
  const sessions = new Set<string>();
  let pageViews = 0;

  const funnelVisitors: Record<string, Set<string>> = {
    product_view: new Set(),
    size_selected: new Set(),
    add_to_cart: new Set(),
    checkout_started: new Set(),
    purchase: new Set(),
  };

  const sourceVisitors = new Map<string, Set<string>>();
  const sourcePurchases = new Map<string, Set<string>>();
  const pageCounts = new Map<string, number>();
  const devices = { mobile: 0, desktop: 0, tablet: 0, unknown: 0 };
  const deviceVisitors = new Map<string, string>();
  const productTimes: number[] = [];

  for (const e of events) {
    visitors.add(e.visitorId);
    sessions.add(e.sessionId);

    if (e.name === "page_view") {
      pageViews += 1;
      const path = e.path || "/";
      pageCounts.set(path, (pageCounts.get(path) || 0) + 1);
    }

    if (funnelVisitors[e.name]) {
      funnelVisitors[e.name].add(e.visitorId);
    }

    const source = (e.source || "direct").toLowerCase();
    if (!sourceVisitors.has(source)) sourceVisitors.set(source, new Set());
    sourceVisitors.get(source)!.add(e.visitorId);
    if (e.name === "purchase") {
      if (!sourcePurchases.has(source)) sourcePurchases.set(source, new Set());
      sourcePurchases.get(source)!.add(e.visitorId);
    }

    if (e.device && !deviceVisitors.has(e.visitorId)) {
      deviceVisitors.set(e.visitorId, e.device);
    }

    if (e.name === "product_time") {
      const payload =
        e.payload && typeof e.payload === "object" && !Array.isArray(e.payload)
          ? (e.payload as Record<string, unknown>)
          : null;
      const ms = typeof payload?.durationMs === "number" ? payload.durationMs : null;
      if (ms != null && ms > 0 && ms < 60 * 60 * 1000) {
        productTimes.push(ms);
      }
    }
  }

  for (const device of deviceVisitors.values()) {
    if (device === "mobile") devices.mobile += 1;
    else if (device === "desktop") devices.desktop += 1;
    else if (device === "tablet") devices.tablet += 1;
    else devices.unknown += 1;
  }
  devices.unknown += Math.max(0, visitors.size - deviceVisitors.size);

  const funnelSteps = [
    { step: "product_view", label: "Product view" },
    { step: "size_selected", label: "Size selected" },
    { step: "add_to_cart", label: "Add to cart" },
    { step: "checkout_started", label: "Checkout started" },
    { step: "purchase", label: "Purchase" },
  ] as const;

  const funnel = funnelSteps.map((step, index) => {
    const count = funnelVisitors[step.step].size;
    const prev =
      index === 0 ? count : funnelVisitors[funnelSteps[index - 1].step].size;
    const conversionFromPrevious = index === 0 ? 100 : pct(count, prev);
    const dropOffFromPrevious =
      index === 0 ? 0 : Math.max(0, Math.round((100 - conversionFromPrevious) * 10) / 10);
    return {
      step: step.step,
      label: step.label,
      count,
      conversionFromPrevious,
      dropOffFromPrevious,
    };
  });

  const sources = [...sourceVisitors.entries()]
    .map(([source, vids]) => {
      const purchases = sourcePurchases.get(source)?.size || 0;
      return {
        source,
        visitors: vids.size,
        purchases,
        conversion: pct(purchases, vids.size),
      };
    })
    .sort((a, b) => b.visitors - a.visitors || b.purchases - a.purchases)
    .slice(0, 12);

  const topPages = [...pageCounts.entries()]
    .map(([path, views]) => ({ path, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 12);

  const avgProductTimeSeconds =
    productTimes.length > 0
      ? Math.round(
          productTimes.reduce((sum, ms) => sum + ms, 0) / productTimes.length / 1000
        )
      : null;

  return {
    range,
    from: from.toISOString(),
    to: to.toISOString(),
    visitors: visitors.size,
    sessions: sessions.size,
    pageViews,
    funnel,
    sources,
    topPages,
    devices,
    avgProductTimeSeconds,
  };
}
