/** Client-safe analytics helpers (no Node/Prisma imports). */

/** Infer first-touch channel from UTM / click ids / referrer. */
export function inferTrafficSource(input: {
  utmSource?: string | null;
  utmMedium?: string | null;
  fbclid?: string | null;
  gclid?: string | null;
  ttclid?: string | null;
  referrer?: string | null;
}): string {
  const utm = (input.utmSource || "").trim().toLowerCase();
  const medium = (input.utmMedium || "").trim().toLowerCase();
  if (input.fbclid) return "meta";
  if (input.gclid) return "google";
  if (input.ttclid) return "tiktok";

  if (utm) {
    if (/facebook|fb|meta|ig|instagram/.test(utm)) {
      if (/instagram|ig/.test(utm)) return "instagram";
      return "meta";
    }
    if (/google|gads|adwords/.test(utm)) return "google";
    if (/tiktok|tt/.test(utm)) return "tiktok";
    if (/twitter|x\.com|t\.co/.test(utm)) return "x";
    if (/youtube|yt/.test(utm)) return "youtube";
    if (/email|newsletter/.test(utm) || medium === "email") return "email";
    return utm.replace(/[^a-z0-9_-]/g, "_").slice(0, 32) || "other";
  }

  const ref = (input.referrer || "").trim().toLowerCase();
  if (!ref) return "direct";
  try {
    const host = new URL(ref).hostname.replace(/^www\./, "");
    if (/facebook\.com|fb\.com|instagram\.com|l\.instagram\.com|m\.facebook\.com/.test(host)) {
      if (host.includes("instagram")) return "instagram";
      return "meta";
    }
    if (/google\.|googlesyndication|doubleclick/.test(host)) return "google";
    if (/tiktok\.com|vm\.tiktok/.test(host)) return "tiktok";
    if (/twitter\.com|x\.com|t\.co/.test(host)) return "x";
    if (/youtube\.com|youtu\.be/.test(host)) return "youtube";
    if (/reddit\.com/.test(host)) return "reddit";
    if (host.includes("voronyz.com")) return "direct";
    return host.slice(0, 32) || "referral";
  } catch {
    return "referral";
  }
}

export const ANALYTICS_EVENT_NAMES = [
  "page_view",
  "product_view",
  "size_selected",
  "color_selected",
  "add_to_cart",
  "cart_view",
  "checkout_started",
  "purchase",
  "viewer_360_drag",
  "scroll_depth",
  "product_time",
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];

export function isAnalyticsEventName(name: string): name is AnalyticsEventName {
  return (ANALYTICS_EVENT_NAMES as readonly string[]).includes(name);
}

export type AnalyticsRange = "today" | "7d" | "30d";

export type AnalyticsSummary = {
  range: AnalyticsRange;
  from: string;
  to: string;
  visitors: number;
  sessions: number;
  pageViews: number;
  funnel: Array<{
    step: string;
    label: string;
    count: number;
    conversionFromPrevious: number;
    dropOffFromPrevious: number;
  }>;
  sources: Array<{
    source: string;
    visitors: number;
    purchases: number;
    conversion: number;
  }>;
  topPages: Array<{ path: string; views: number }>;
  devices: { mobile: number; desktop: number; tablet: number; unknown: number };
  avgProductTimeSeconds: number | null;
};
