/**
 * Trybe Orders API adapter (custom / non-Shopify stores).
 *
 * Docs (brand portal): https://jointrybe.com/help/brand-guides/trybe-pixel-and-orders-api
 * Endpoint: POST https://jointrybe.com/attribution/v1/orders
 * Auth: apiKey in JSON body (Orders API key from Trybe Brand Portal)
 *
 * Required env (Netlify → Site settings → Environment variables):
 *   TRYBE_API_KEY          — Orders API key (server-only; silent no-op when unset)
 * Optional for pixel / visitor cookie fallback:
 *   NEXT_PUBLIC_TRYBE_PIXEL_CODE
 *   NEXT_PUBLIC_TRYBE_STORE_ID
 *   NEXT_PUBLIC_TRYBE_PIXEL_DOMAIN  — e.g. https://track.voronyz.com
 */

export const TRYBE_ORDERS_API_URL =
  "https://jointrybe.com/attribution/v1/orders";

export const TRYBE_CLICK_COOKIE = "trybe_click";
export const TRYBE_CLICK_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // ~30 days

export type TrybeOrderItem = {
  productId: string;
  productName?: string;
  quantity: number;
  price: number;
};

export type TrybeOrderPayload = {
  apiKey: string;
  orderId: string;
  value: number;
  currency: string;
  vid: string;
  email?: string;
  orderTime?: string;
  items?: TrybeOrderItem[];
};

export type ReportTrybeOrderInput = {
  orderId: string;
  /** Order total in USD cents (or minor units of currency). */
  totalCents: number;
  currency?: string | null;
  /** Prefer ?trybe= click id; fall back to pixel ugc_vid cookie. */
  vid?: string | null;
  email?: string | null;
  orderTime?: string | Date | null;
  items?: Array<{
    productId?: string | null;
    productSlug?: string | null;
    productName?: string | null;
    name?: string | null;
    quantity?: number | null;
    /** Unit amount in cents. */
    amountCents?: number | null;
  }>;
};

export function getTrybeApiKey(): string | null {
  const key = process.env.TRYBE_API_KEY?.trim();
  return key || null;
}

export function normalizeTrybeCurrency(currency: string | null | undefined): string {
  const raw = (currency || "USD").trim().toUpperCase();
  if (raw === "XNO") return "USD";
  return raw.length === 3 ? raw : "USD";
}

export function resolveTrybeVid(
  trybeClick: string | null | undefined,
  pixelVid: string | null | undefined
): string | null {
  const click = (trybeClick || "").trim();
  if (click) return click;
  const vid = (pixelVid || "").trim();
  return vid || null;
}

export function buildTrybeOrderPayload(
  input: ReportTrybeOrderInput,
  apiKey: string
): TrybeOrderPayload | null {
  const orderId = (input.orderId || "").trim();
  const vid = (input.vid || "").trim();
  if (!orderId || !vid) return null;

  const value = Number((input.totalCents / 100).toFixed(2));
  if (!Number.isFinite(value) || value <= 0 || value > 1_000_000) {
    return null;
  }

  const currency = normalizeTrybeCurrency(input.currency);
  const email = input.email?.trim() || undefined;
  let orderTime: string | undefined;
  if (input.orderTime instanceof Date) {
    orderTime = input.orderTime.toISOString();
  } else if (typeof input.orderTime === "string" && input.orderTime.trim()) {
    orderTime = input.orderTime.trim();
  }

  const items: TrybeOrderItem[] | undefined = input.items
    ?.map((item) => {
      const productId = (
        item.productId ||
        item.productSlug ||
        item.name ||
        "item"
      )
        .toString()
        .trim();
      const quantity =
        typeof item.quantity === "number" && item.quantity > 0
          ? Math.floor(item.quantity)
          : 1;
      const price =
        typeof item.amountCents === "number" && Number.isFinite(item.amountCents)
          ? Number((item.amountCents / 100).toFixed(2))
          : 0;
      return {
        productId,
        productName: (item.productName || item.name || undefined)?.toString(),
        quantity,
        price,
      };
    })
    .filter((item) => item.productId);

  const payload: TrybeOrderPayload = {
    apiKey,
    orderId,
    value,
    currency,
    vid,
    ...(email && { email }),
    ...(orderTime && { orderTime }),
    ...(items && items.length > 0 && { items }),
  };
  return payload;
}

/**
 * Report a paid order to Trybe. Never throws to callers — checkout must not break.
 * Silent no-op when TRYBE_API_KEY is unset or vid/orderId/value is missing.
 */
export async function reportTrybeOrder(
  input: ReportTrybeOrderInput
): Promise<{ ok: boolean; skipped?: string; status?: number }> {
  try {
    const apiKey = getTrybeApiKey();
    if (!apiKey) {
      return { ok: true, skipped: "TRYBE_API_KEY unset" };
    }

    const payload = buildTrybeOrderPayload(input, apiKey);
    if (!payload) {
      return { ok: true, skipped: "missing vid, orderId, or invalid value" };
    }

    const res = await fetch(TRYBE_ORDERS_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (res.ok || res.status === 409) {
      // 409 = duplicate orderId — treat as success for idempotent retries.
      return { ok: true, status: res.status };
    }

    const body = await res.text().catch(() => "");
    console.error(
      `Trybe Orders API error ${res.status}:`,
      body.slice(0, 500) || res.statusText
    );
    return { ok: false, status: res.status };
  } catch (err) {
    console.error("Trybe Orders API request failed:", err);
    return { ok: false };
  }
}

/** Fire-and-forget wrapper for payment success paths. */
export function notifyTrybePaidOrder(input: ReportTrybeOrderInput): void {
  void reportTrybeOrder(input).catch((err) => {
    console.error("notifyTrybePaidOrder failed:", err);
  });
}
