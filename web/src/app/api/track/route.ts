import { NextRequest, NextResponse } from "next/server";
import {
  checkAnalyticsRateLimit,
  hashAnalyticsIp,
  isAnalyticsBotUserAgent,
  recordAnalyticsEvents,
  type IncomingAnalyticsEvent,
} from "@/lib/analytics";

export const dynamic = "force-dynamic";

function clientIp(req: NextRequest): string | null {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || null;
}

function deviceFromUa(ua: string | null): string | null {
  if (!ua) return null;
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone|iPod/i.test(ua)) return "mobile";
  return "desktop";
}

export async function POST(request: NextRequest) {
  const ua = request.headers.get("user-agent");
  if (isAnalyticsBotUserAgent(ua)) {
    return NextResponse.json({ ok: true, skipped: "bot" });
  }

  const ip = clientIp(request);
  const ipHash = hashAnalyticsIp(ip);
  const rateKey = ipHash || "anon";
  if (!checkAnalyticsRateLimit(rateKey, 120, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const rawEvents = Array.isArray(record.events)
    ? record.events
    : record.name
      ? [record]
      : null;

  if (!rawEvents || !rawEvents.length) {
    return NextResponse.json({ error: "No events" }, { status: 400 });
  }

  const visitorId =
    typeof record.visitorId === "string" ? record.visitorId : undefined;
  const sessionId =
    typeof record.sessionId === "string" ? record.sessionId : undefined;
  const source = typeof record.source === "string" ? record.source : undefined;
  const device =
    typeof record.device === "string"
      ? record.device
      : deviceFromUa(ua) || undefined;

  const events: IncomingAnalyticsEvent[] = rawEvents
    .filter((e): e is Record<string, unknown> => !!e && typeof e === "object")
    .map((e) => ({
      name: typeof e.name === "string" ? e.name : "",
      visitorId:
        typeof e.visitorId === "string" ? e.visitorId : visitorId,
      sessionId:
        typeof e.sessionId === "string" ? e.sessionId : sessionId,
      path: typeof e.path === "string" ? e.path : undefined,
      referrer: typeof e.referrer === "string" ? e.referrer : undefined,
      productSlug:
        typeof e.productSlug === "string" ? e.productSlug : undefined,
      orderId: typeof e.orderId === "string" ? e.orderId : undefined,
      amountCents:
        typeof e.amountCents === "number" ? e.amountCents : undefined,
      source: typeof e.source === "string" ? e.source : source,
      device: typeof e.device === "string" ? e.device : device,
      payload:
        e.payload && typeof e.payload === "object" && !Array.isArray(e.payload)
          ? (e.payload as Record<string, unknown>)
          : undefined,
      ts: typeof e.ts === "number" ? e.ts : undefined,
    }));

  try {
    const inserted = await recordAnalyticsEvents({
      events,
      ipHash,
      fallbackDevice: device,
    });
    return NextResponse.json({ ok: true, inserted });
  } catch (err) {
    console.error("POST /api/track failed:", err);
    // Soft-fail so the storefront never breaks on analytics outages.
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
