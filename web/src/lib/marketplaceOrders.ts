import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  isRecord,
  parseShippingFromRecord,
  type OrderAddress,
  type OrderCustomer,
  type OrderLineItem,
  type OrderShipping,
} from "@/lib/orderTypes";

/** Site / direct Voronyz checkout orders. */
export const SITE_ORDER_SOURCE = "voronyz.com";

/** Known marketplace sources for the admin dropdown + connectors. */
export const MARKETPLACE_SOURCES = [
  "etsy",
  "ebay",
  "amazon",
  "tiktok",
  "depop",
  "poshmark",
  "grailed",
  "instagram",
  "facebook",
  "other",
] as const;

export type MarketplaceSource = (typeof MARKETPLACE_SOURCES)[number];

export type MarketplaceIngestItemInput = {
  product: string;
  sizeLabel?: string | null;
  color?: string | null;
  quantity?: number;
  amountCents?: number;
};

export type MarketplaceIngestPayload = {
  source: string;
  externalOrderId: string;
  /** Deep link back to the order on Etsy / TikTok / eBay / Amazon. */
  externalOrderUrl?: string | null;
  /** ISO timestamp or YYYY-MM-DD when the marketplace order was placed. */
  orderDate?: string | null;
  amountPaidCents: number;
  marketplaceFeeCents?: number | null;
  netCents?: number | null;
  currency?: string;
  status?: string;
  buyerName?: string | null;
  buyer?: {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
  } | null;
  shipping?: {
    name?: string | null;
    address?: Partial<OrderAddress> | null;
  } | null;
  items: MarketplaceIngestItemInput[];
  /** Ship-by deadline (ISO or YYYY-MM-DD). */
  shipByDate?: string | null;
  trackingNumber?: string | null;
  /** Public HTTPS URL for a shipping label, or leave blank and send labelPdfBase64. */
  labelUrl?: string | null;
  /** Optional base64 (or data-URL) PDF/PNG label; stored in Blobs and linked as labelUrl. */
  labelPdfBase64?: string | null;
  notes?: string | null;
};

export type MarketplaceIngestValidationError = {
  field: string;
  message: string;
};

export type ValidatedMarketplaceIngest = {
  source: string;
  externalOrderId: string;
  externalOrderUrl: string | null;
  orderDate: Date | null;
  amountPaidCents: number;
  marketplaceFeeCents: number | null;
  netCents: number | null;
  currency: string;
  status: "paid" | "completed";
  buyer: OrderCustomer;
  shipping: OrderShipping | null;
  items: OrderLineItem[];
  shipByDate: string | null;
  trackingNumber: string | null;
  labelUrl: string | null;
  labelPdfBase64: string | null;
  notes: string | null;
};

export type MarketplaceManualFormInput = {
  source: string;
  externalOrderId: string;
  amountPaidCents: number | string;
  product: string;
  sizeLabel: string;
  color: string;
  buyerName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  notes?: string;
};

let marketplaceKeyTableReady: Promise<void> | null = null;

/** Create MarketplaceOrderKey storage if migrations have not been applied yet. */
export async function ensureMarketplaceOrderKeyStore(): Promise<void> {
  if (!marketplaceKeyTableReady) {
    marketplaceKeyTableReady = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "MarketplaceOrderKey" (
          "id" TEXT NOT NULL,
          "source" TEXT NOT NULL,
          "externalOrderId" TEXT NOT NULL,
          "orderId" TEXT NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "MarketplaceOrderKey_pkey" PRIMARY KEY ("id")
        )
      `);
      await prisma.$executeRawUnsafe(`
        CREATE UNIQUE INDEX IF NOT EXISTS "MarketplaceOrderKey_source_externalOrderId_key"
          ON "MarketplaceOrderKey"("source", "externalOrderId")
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "MarketplaceOrderKey_orderId_idx"
          ON "MarketplaceOrderKey"("orderId")
      `);
    })().catch((error) => {
      marketplaceKeyTableReady = null;
      throw error;
    });
  }
  await marketplaceKeyTableReady;
}

export function getOrderIngestSecret(): string | undefined {
  return process.env.ORDER_INGEST_SECRET?.trim() || undefined;
}

export function isOrderIngestConfigured(): boolean {
  return Boolean(getOrderIngestSecret());
}

function safeEqualStrings(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/** Bearer secret or HMAC-SHA256 of the raw body (hex or sha256=<hex>). */
export function verifyOrderIngestAuth(
  headers: Headers,
  rawBody: string
): boolean {
  const secret = getOrderIngestSecret();
  if (!secret) return false;

  const auth = headers.get("authorization")?.trim() ?? "";
  if (auth.toLowerCase().startsWith("bearer ")) {
    const token = auth.slice(7).trim();
    if (token && safeEqualStrings(token, secret)) return true;
  }

  const signatureHeader =
    headers.get("x-voronyz-ingest-signature")?.trim() ||
    headers.get("x-signature")?.trim() ||
    "";
  if (!signatureHeader) return false;

  const provided = signatureHeader.replace(/^sha256=/i, "").trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(provided)) return false;

  const expected = createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  try {
    const a = Buffer.from(provided, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function normalizeMarketplaceSource(source: string | null | undefined): string {
  const trimmed = (source ?? "").trim().toLowerCase();
  if (!trimmed) return "";
  if (trimmed === "voronyz" || trimmed === "site" || trimmed === "website") {
    return SITE_ORDER_SOURCE;
  }
  if (trimmed === "tiktok shop" || trimmed === "tiktok_shop") return "tiktok";
  if (trimmed === "ig") return "instagram";
  if (trimmed === "fb" || trimmed === "meta") return "facebook";
  return trimmed;
}

export function displayOrderSource(source: string | null | undefined): string {
  const normalized = normalizeMarketplaceSource(source);
  return normalized || SITE_ORDER_SOURCE;
}

/** Friendly badge / filter labels for the /orders admin. */
export const ORDER_SOURCE_LABELS: Record<string, string> = {
  "voronyz.com": "voronyz.com",
  etsy: "Etsy",
  tiktok: "TikTok Shop",
  ebay: "eBay",
  amazon: "Amazon",
  depop: "Depop",
  poshmark: "Poshmark",
  grailed: "Grailed",
  instagram: "Instagram",
  facebook: "Facebook",
  other: "Other",
};

export function formatOrderSourceLabel(source: string | null | undefined): string {
  const normalized = displayOrderSource(source).toLowerCase();
  return ORDER_SOURCE_LABELS[normalized] ?? normalized;
}

export function isMarketplaceSource(source: string | null | undefined): boolean {
  const normalized = displayOrderSource(source);
  return normalized !== SITE_ORDER_SOURCE;
}

/** Parse labels like M11 / W9 / K5 into size + gender. */
export function parseMarketplaceSizeLabel(label: string | null | undefined): {
  size?: string;
  gender?: "men" | "women" | "kids";
  sizeLabel?: string;
} {
  const trimmed = (label ?? "").trim();
  if (!trimmed) return {};

  const match = /^(M|W|K)\s*(\d+(?:\.\d+)?)$/i.exec(trimmed);
  if (match) {
    const prefix = match[1]!.toUpperCase();
    const size = match[2]!;
    const gender =
      prefix === "W" ? "women" : prefix === "K" ? "kids" : ("men" as const);
    return {
      size,
      gender,
      sizeLabel: `${prefix}${size}`,
    };
  }

  return { size: trimmed, sizeLabel: trimmed };
}

function asNonNegativeInt(
  value: unknown,
  field: string,
  errors: MarketplaceIngestValidationError[],
  { required = false }: { required?: boolean } = {}
): number | null {
  if (value == null || value === "") {
    if (required) {
      errors.push({ field, message: `${field} is required` });
    }
    return null;
  }
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) {
    errors.push({
      field,
      message: `${field} must be a non-negative integer (cents)`,
    });
    return null;
  }
  return n;
}

function normalizeStatus(raw: unknown): "paid" | "completed" {
  const value = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (value === "shipped" || value === "completed") return "completed";
  return "paid";
}

function parseOptionalHttpUrl(
  value: unknown,
  field: string,
  errors: MarketplaceIngestValidationError[]
): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") {
    errors.push({ field, message: `${field} must be a string URL` });
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^https?:\/\//i.test(trimmed) || trimmed.length > 2000) {
    errors.push({
      field,
      message: `${field} must be an http(s) URL`,
    });
    return null;
  }
  return trimmed;
}

function parseOptionalDateString(
  value: unknown,
  field: string,
  errors: MarketplaceIngestValidationError[]
): { isoDate: string | null; date: Date | null } {
  if (value == null || value === "") return { isoDate: null, date: null };
  if (typeof value !== "string") {
    errors.push({ field, message: `${field} must be a string date` });
    return { isoDate: null, date: null };
  }
  const trimmed = value.trim();
  if (!trimmed) return { isoDate: null, date: null };
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    errors.push({
      field,
      message: `${field} must be a valid ISO date or YYYY-MM-DD`,
    });
    return { isoDate: null, date: null };
  }
  // Prefer YYYY-MM-DD for ship-by display when that's what we got.
  const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? trimmed
    : parsed.toISOString();
  return { isoDate, date: parsed };
}

function parseOptionalTracking(
  value: unknown,
  field: string,
  errors: MarketplaceIngestValidationError[]
): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") {
    errors.push({ field, message: `${field} must be a string` });
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > 120) {
    errors.push({ field, message: `${field} is too long` });
    return null;
  }
  return trimmed;
}

function parseOptionalLabelPdf(
  value: unknown,
  field: string,
  errors: MarketplaceIngestValidationError[]
): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") {
    errors.push({ field, message: `${field} must be a base64 string` });
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  // data:application/pdf;base64,.... or raw base64
  const raw = trimmed.includes(",")
    ? trimmed.slice(trimmed.indexOf(",") + 1)
    : trimmed;
  if (raw.length > 6_000_000) {
    errors.push({ field, message: `${field} is too large (max ~4.5MB)` });
    return null;
  }
  if (!/^[A-Za-z0-9+/=\s]+$/.test(raw)) {
    errors.push({ field, message: `${field} must be base64` });
    return null;
  }
  return trimmed;
}

export function validateMarketplaceIngestPayload(
  body: unknown
):
  | { ok: true; data: ValidatedMarketplaceIngest }
  | { ok: false; errors: MarketplaceIngestValidationError[] } {
  const errors: MarketplaceIngestValidationError[] = [];
  if (!isRecord(body)) {
    return {
      ok: false,
      errors: [{ field: "body", message: "JSON object required" }],
    };
  }

  const source = normalizeMarketplaceSource(
    typeof body.source === "string" ? body.source : ""
  );
  if (!source) {
    errors.push({ field: "source", message: "source is required" });
  } else if (source === SITE_ORDER_SOURCE) {
    errors.push({
      field: "source",
      message: "Use a marketplace source (not voronyz.com) for ingest",
    });
  }

  const externalOrderId =
    typeof body.externalOrderId === "string"
      ? body.externalOrderId.trim()
      : typeof body.external_order_id === "string"
        ? body.external_order_id.trim()
        : "";
  if (!externalOrderId) {
    errors.push({
      field: "externalOrderId",
      message: "externalOrderId is required",
    });
  } else if (externalOrderId.length > 200) {
    errors.push({
      field: "externalOrderId",
      message: "externalOrderId is too long",
    });
  }

  const amountPaidCents = asNonNegativeInt(
    body.amountPaidCents ?? body.amount_paid_cents,
    "amountPaidCents",
    errors,
    { required: true }
  );

  const marketplaceFeeCents = asNonNegativeInt(
    body.marketplaceFeeCents ?? body.marketplace_fee_cents,
    "marketplaceFeeCents",
    errors
  );
  const netCents = asNonNegativeInt(
    body.netCents ?? body.net_cents,
    "netCents",
    errors
  );

  const currencyRaw =
    typeof body.currency === "string" ? body.currency.trim().toLowerCase() : "usd";
  const currency = currencyRaw || "usd";
  if (!/^[a-z]{3}$/.test(currency)) {
    errors.push({ field: "currency", message: "currency must be a 3-letter code" });
  }

  if (
    body.status != null &&
    typeof body.status === "string" &&
    !["paid", "shipped", "completed"].includes(body.status.trim().toLowerCase())
  ) {
    errors.push({
      field: "status",
      message: 'status must be "paid", "shipped", or "completed"',
    });
  }
  const status = normalizeStatus(body.status);

  const buyerRecord = isRecord(body.buyer) ? body.buyer : null;
  const buyerName =
    (typeof body.buyerName === "string" && body.buyerName.trim()) ||
    (typeof body.buyer_name === "string" && body.buyer_name.trim()) ||
    (buyerRecord && typeof buyerRecord.name === "string" && buyerRecord.name.trim()) ||
    "";
  if (!buyerName) {
    errors.push({ field: "buyerName", message: "buyer name is required" });
  }

  const buyer: OrderCustomer = {
    name: buyerName || null,
    email:
      buyerRecord && typeof buyerRecord.email === "string"
        ? buyerRecord.email.trim() || null
        : null,
    phone:
      buyerRecord && typeof buyerRecord.phone === "string"
        ? buyerRecord.phone.trim() || null
        : null,
  };

  let shipping: OrderShipping | null = null;
  if (body.shipping != null) {
    if (!isRecord(body.shipping)) {
      errors.push({ field: "shipping", message: "shipping must be an object" });
    } else {
      shipping = parseShippingFromRecord(body.shipping);
      if (!shipping?.address) {
        // Allow name-only shipping; address optional for some marketplaces
        const name =
          typeof body.shipping.name === "string"
            ? body.shipping.name.trim()
            : buyerName;
        shipping = name ? { name, address: null } : null;
      } else if (!shipping.name) {
        shipping = { ...shipping, name: buyerName || null };
      }
    }
  } else if (buyerName) {
    shipping = { name: buyerName, address: null };
  }

  const rawItems = Array.isArray(body.items)
    ? body.items
    : Array.isArray(body.lineItems)
      ? body.lineItems
      : null;
  if (!rawItems || rawItems.length === 0) {
    errors.push({ field: "items", message: "At least one item is required" });
  }

  const items: OrderLineItem[] = [];
  if (rawItems) {
    rawItems.forEach((raw, index) => {
      if (!isRecord(raw)) {
        errors.push({
          field: `items[${index}]`,
          message: "item must be an object",
        });
        return;
      }
      const product =
        (typeof raw.product === "string" && raw.product.trim()) ||
        (typeof raw.productName === "string" && raw.productName.trim()) ||
        (typeof raw.name === "string" && raw.name.trim()) ||
        "";
      if (!product) {
        errors.push({
          field: `items[${index}].product`,
          message: "product is required",
        });
        return;
      }
      const sizeLabelRaw =
        (typeof raw.sizeLabel === "string" && raw.sizeLabel) ||
        (typeof raw.size_label === "string" && raw.size_label) ||
        (typeof raw.size === "string" && raw.size) ||
        "";
      const parsedSize = parseMarketplaceSizeLabel(sizeLabelRaw);
      const color =
        (typeof raw.color === "string" && raw.color.trim()) ||
        (typeof raw.baseColor === "string" && raw.baseColor.trim()) ||
        "";
      const quantity =
        typeof raw.quantity === "number" && Number.isInteger(raw.quantity) && raw.quantity > 0
          ? raw.quantity
          : 1;
      const amount =
        typeof raw.amountCents === "number" && Number.isInteger(raw.amountCents)
          ? raw.amountCents
          : typeof raw.amount === "number" && Number.isInteger(raw.amount)
            ? raw.amount
            : 0;

      items.push({
        name: product,
        productName: product,
        size: parsedSize.size,
        gender: parsedSize.gender,
        sizeLabel: parsedSize.sizeLabel,
        baseColor: color || undefined,
        quantity,
        amount,
      });
    });
  }

  const notesRaw =
    typeof body.notes === "string"
      ? body.notes
      : typeof body.adminNotes === "string"
        ? body.adminNotes
        : "";
  const notes = notesRaw.trim() ? notesRaw.trim().slice(0, 4000) : null;

  const externalOrderUrl = parseOptionalHttpUrl(
    body.externalOrderUrl ?? body.external_order_url ?? body.sourceUrl,
    "externalOrderUrl",
    errors
  );
  const orderDateParsed = parseOptionalDateString(
    body.orderDate ?? body.order_date ?? body.orderedAt,
    "orderDate",
    errors
  );
  const shipByParsed = parseOptionalDateString(
    body.shipByDate ?? body.ship_by_date ?? body.shipBy,
    "shipByDate",
    errors
  );
  const trackingNumber = parseOptionalTracking(
    body.trackingNumber ?? body.tracking_number,
    "trackingNumber",
    errors
  );
  const labelUrl = parseOptionalHttpUrl(
    body.labelUrl ?? body.label_url ?? body.shippingLabelUrl,
    "labelUrl",
    errors
  );
  const labelPdfBase64 = parseOptionalLabelPdf(
    body.labelPdfBase64 ?? body.label_pdf_base64 ?? body.labelPdf,
    "labelPdfBase64",
    errors
  );

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      source,
      externalOrderId,
      externalOrderUrl,
      orderDate: orderDateParsed.date,
      amountPaidCents: amountPaidCents!,
      marketplaceFeeCents,
      netCents,
      currency,
      status,
      buyer,
      shipping,
      items,
      shipByDate: shipByParsed.isoDate,
      trackingNumber,
      labelUrl,
      labelPdfBase64,
      notes,
    },
  };
}

/** Build / validate the admin "Add marketplace order" form into an ingest payload. */
export function validateMarketplaceManualForm(
  input: MarketplaceManualFormInput
):
  | { ok: true; data: ValidatedMarketplaceIngest }
  | { ok: false; errors: MarketplaceIngestValidationError[] } {
  const amount =
    typeof input.amountPaidCents === "string"
      ? Number(input.amountPaidCents)
      : input.amountPaidCents;

  const payload: MarketplaceIngestPayload = {
    source: input.source,
    externalOrderId: input.externalOrderId,
    amountPaidCents: Number.isFinite(amount) ? Math.round(amount) : -1,
    buyerName: input.buyerName,
    shipping: {
      name: input.buyerName,
      address: {
        line1: input.addressLine1,
        line2: input.addressLine2 || null,
        city: input.city,
        state: input.state,
        postal_code: input.postalCode,
        country: input.country || "US",
      },
    },
    items: [
      {
        product: input.product,
        sizeLabel: input.sizeLabel,
        color: input.color,
        quantity: 1,
        amountCents: Number.isFinite(amount) ? Math.round(amount) : 0,
      },
    ],
    notes: input.notes || null,
    status: "paid",
  };

  const validated = validateMarketplaceIngestPayload(payload);
  if (!validated.ok) return validated;

  // Manual form requires a shipping address line.
  if (!input.addressLine1?.trim() || !input.city?.trim()) {
    return {
      ok: false,
      errors: [
        {
          field: "address",
          message: "Shipping address line1 and city are required",
        },
      ],
    };
  }

  return validated;
}

function newMarketplaceKeyId(): string {
  return `mok_${createHash("sha256")
    .update(randomBytes(16))
    .digest("hex")
    .slice(0, 24)}`;
}

function buildOrderMetadata(
  data: ValidatedMarketplaceIngest,
  existing?: Record<string, unknown>
): Record<string, unknown> {
  const orderNumber =
    (typeof existing?.orderNumber === "string" && existing.orderNumber) ||
    `${data.source.toUpperCase()}-${data.externalOrderId}`.slice(0, 64);

  const next: Record<string, unknown> = {
    ...(existing ?? {}),
    orderNumber,
    source: data.source,
    externalOrderId: data.externalOrderId,
    amountPaidCents: data.amountPaidCents,
    marketplaceFeeCents: data.marketplaceFeeCents,
    netCents: data.netCents,
    customer: data.buyer,
    shipping: data.shipping,
    lineItems: data.items,
    paymentMethod: `marketplace:${data.source}`,
    marketplaceIngestedAt: new Date().toISOString(),
  };

  // Optional fields: only overwrite when the payload includes them so a
  // partial re-ingest does not wipe tracking/label/ship-by/notes/url.
  if (data.notes !== null) next.adminNotes = data.notes;
  if (data.externalOrderUrl) next.externalOrderUrl = data.externalOrderUrl;
  if (data.shipByDate) next.shipByDate = data.shipByDate;
  if (data.trackingNumber) next.trackingNumber = data.trackingNumber;
  if (data.labelUrl) next.labelUrl = data.labelUrl;
  if (data.orderDate) next.orderedAt = data.orderDate.toISOString();

  return next;
}

export type MarketplaceFulfillmentPatch = {
  source?: string;
  externalOrderId?: string;
  orderId?: string;
  status?: string;
  trackingNumber?: string | null;
  labelUrl?: string | null;
  labelPdfBase64?: string | null;
  shipByDate?: string | null;
  notes?: string | null;
  externalOrderUrl?: string | null;
};

export type MarketplaceFulfillmentPatchResult = {
  orderId: string;
  source: string;
  externalOrderId: string | null;
  status: string;
  trackingNumber: string | null;
  labelUrl: string | null;
  shipByDate: string | null;
};

export type MarketplaceUpsertResult = {
  orderId: string;
  created: boolean;
  source: string;
  externalOrderId: string;
  status: string;
  totalCents: number;
};

export async function upsertMarketplaceOrder(
  data: ValidatedMarketplaceIngest
): Promise<MarketplaceUpsertResult> {
  await ensureMarketplaceOrderKeyStore();

  const existingKeys = await prisma.$queryRawUnsafe<
    Array<{ id: string; orderId: string }>
  >(
    `SELECT "id", "orderId" FROM "MarketplaceOrderKey"
     WHERE "source" = $1 AND "externalOrderId" = $2
     LIMIT 1`,
    data.source,
    data.externalOrderId
  );

  const existingKey = existingKeys[0];

  if (existingKey) {
    const existingOrder = await prisma.order.findUnique({
      where: { id: existingKey.orderId },
    });

    const existingMetadata =
      existingOrder?.metadata &&
      typeof existingOrder.metadata === "object" &&
      !Array.isArray(existingOrder.metadata)
        ? { ...(existingOrder.metadata as Record<string, unknown>) }
        : {};

    // Do not regress a completed/shipped order back to paid on re-ingest
    // unless the payload explicitly asks for completed.
    let nextStatus = data.status;
    if (existingOrder?.status === "completed" && data.status === "paid") {
      nextStatus = "completed";
    }

    const metadata = buildOrderMetadata(data, existingMetadata);
    if (nextStatus === "completed") {
      metadata.completedAt =
        existingMetadata.completedAt ?? new Date().toISOString();
    }

    const updated = await prisma.order.update({
      where: { id: existingKey.orderId },
      data: {
        status: nextStatus,
        currency: data.currency,
        subtotalCents: data.amountPaidCents,
        totalCents: data.amountPaidCents,
        metadata: metadata as Prisma.InputJsonValue,
      },
    });

    await prisma.$executeRawUnsafe(
      `UPDATE "MarketplaceOrderKey" SET "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $1`,
      existingKey.id
    );

    return {
      orderId: updated.id,
      created: false,
      source: data.source,
      externalOrderId: data.externalOrderId,
      status: updated.status,
      totalCents: updated.totalCents,
    };
  }

  const metadata = buildOrderMetadata(data);
  if (data.status === "completed") {
    metadata.completedAt = new Date().toISOString();
  }

  const created = await prisma.order.create({
    data: {
      status: data.status,
      currency: data.currency,
      subtotalCents: data.amountPaidCents,
      totalCents: data.amountPaidCents,
      metadata: metadata as Prisma.InputJsonValue,
      ...(data.orderDate ? { createdAt: data.orderDate } : {}),
    },
  });

  const keyId = newMarketplaceKeyId();
  try {
    await prisma.$executeRawUnsafe(
      `INSERT INTO "MarketplaceOrderKey"
        ("id", "source", "externalOrderId", "orderId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      keyId,
      data.source,
      data.externalOrderId,
      created.id
    );
  } catch (error) {
    // Race: another ingest won the unique key — update that order instead.
    const raced = await prisma.$queryRawUnsafe<
      Array<{ id: string; orderId: string }>
    >(
      `SELECT "id", "orderId" FROM "MarketplaceOrderKey"
       WHERE "source" = $1 AND "externalOrderId" = $2
       LIMIT 1`,
      data.source,
      data.externalOrderId
    );
    if (raced[0]) {
      await prisma.order.delete({ where: { id: created.id } }).catch(() => null);
      return upsertMarketplaceOrder(data);
    }
    throw error;
  }

  return {
    orderId: created.id,
    created: true,
    source: data.source,
    externalOrderId: data.externalOrderId,
    status: created.status,
    totalCents: created.totalCents,
  };
}

const LABEL_BLOB_STORE = "order-shipping-labels";

export async function storeOrderLabelPdf(
  orderId: string,
  labelPdfBase64: string
): Promise<string> {
  const { getConfiguredBlobStore } = await import("@/lib/netlifyBlobStore");
  const raw = labelPdfBase64.includes(",")
    ? labelPdfBase64.slice(labelPdfBase64.indexOf(",") + 1)
    : labelPdfBase64;
  const buffer = Buffer.from(raw.replace(/\s+/g, ""), "base64");
  const isPng = buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50;
  const contentType = isPng ? "image/png" : "application/pdf";
  const key = `${orderId}.${isPng ? "png" : "pdf"}`;
  const store = getConfiguredBlobStore(LABEL_BLOB_STORE);
  const arrayBuffer = buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  ) as ArrayBuffer;
  await store.set(key, arrayBuffer, {
    metadata: { contentType, orderId },
  });
  // Admin cookie-gated download route (not a public CDN URL).
  return `/api/orders/admin/${orderId}/label`;
}

export async function readOrderLabelPdf(
  orderId: string
): Promise<{ body: Buffer; contentType: string } | null> {
  const { getConfiguredBlobStore } = await import("@/lib/netlifyBlobStore");
  const store = getConfiguredBlobStore(LABEL_BLOB_STORE);
  for (const ext of ["pdf", "png"] as const) {
    const key = `${orderId}.${ext}`;
    const data = await store.get(key, { type: "arrayBuffer" });
    if (!data) continue;
    return {
      body: Buffer.from(data as ArrayBuffer),
      contentType: ext === "png" ? "image/png" : "application/pdf",
    };
  }
  return null;
}

/** After upsert, persist an optional label PDF and stamp labelUrl on metadata. */
export async function attachMarketplaceLabelIfNeeded(
  orderId: string,
  data: ValidatedMarketplaceIngest
): Promise<string | null> {
  if (!data.labelPdfBase64) return data.labelUrl ?? null;
  let labelUrl: string;
  try {
    labelUrl = await storeOrderLabelPdf(orderId, data.labelPdfBase64);
  } catch (error) {
    // Order upsert already succeeded — keep import alive when Blobs is
    // unavailable (local/dev) or temporarily misconfigured. Prefer any
    // explicit HTTPS labelUrl from the payload.
    console.warn(
      "[marketplaceOrders] label PDF storage failed; falling back to labelUrl",
      error
    );
    return data.labelUrl ?? null;
  }
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return labelUrl;
  const existing =
    order.metadata && typeof order.metadata === "object" && !Array.isArray(order.metadata)
      ? { ...(order.metadata as Record<string, unknown>) }
      : {};
  existing.labelUrl = labelUrl;
  await prisma.order.update({
    where: { id: orderId },
    data: { metadata: existing as Prisma.InputJsonValue },
  });
  return labelUrl;
}

/**
 * Authenticated (ingest secret) partial update for label / tracking / status /
 * ship-by on an already-imported marketplace order.
 */
export async function patchMarketplaceFulfillment(
  input: MarketplaceFulfillmentPatch
): Promise<MarketplaceFulfillmentPatchResult> {
  await ensureMarketplaceOrderKeyStore();

  let orderId = typeof input.orderId === "string" ? input.orderId.trim() : "";
  let source =
    typeof input.source === "string"
      ? normalizeMarketplaceSource(input.source)
      : "";
  let externalOrderId =
    typeof input.externalOrderId === "string"
      ? input.externalOrderId.trim()
      : "";

  if (!orderId) {
    if (!source || !externalOrderId) {
      throw Object.assign(
        new Error("Provide orderId, or source + externalOrderId"),
        { statusCode: 400 }
      );
    }
    const keys = await prisma.$queryRawUnsafe<Array<{ orderId: string }>>(
      `SELECT "orderId" FROM "MarketplaceOrderKey"
       WHERE "source" = $1 AND "externalOrderId" = $2
       LIMIT 1`,
      source,
      externalOrderId
    );
    if (!keys[0]) {
      throw Object.assign(new Error("Order not found"), { statusCode: 404 });
    }
    orderId = keys[0].orderId;
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    throw Object.assign(new Error("Order not found"), { statusCode: 404 });
  }

  const existing =
    order.metadata && typeof order.metadata === "object" && !Array.isArray(order.metadata)
      ? { ...(order.metadata as Record<string, unknown>) }
      : {};

  if (!source) {
    source =
      typeof existing.source === "string"
        ? normalizeMarketplaceSource(existing.source)
        : "";
  }
  if (!externalOrderId && typeof existing.externalOrderId === "string") {
    externalOrderId = existing.externalOrderId;
  }

  const errors: MarketplaceIngestValidationError[] = [];
  if (input.trackingNumber !== undefined) {
    existing.trackingNumber = parseOptionalTracking(
      input.trackingNumber,
      "trackingNumber",
      errors
    );
  }
  if (input.labelUrl !== undefined) {
    existing.labelUrl = parseOptionalHttpUrl(input.labelUrl, "labelUrl", errors);
  }
  if (input.shipByDate !== undefined) {
    existing.shipByDate = parseOptionalDateString(
      input.shipByDate,
      "shipByDate",
      errors
    ).isoDate;
  }
  if (input.externalOrderUrl !== undefined) {
    existing.externalOrderUrl = parseOptionalHttpUrl(
      input.externalOrderUrl,
      "externalOrderUrl",
      errors
    );
  }
  if (input.notes !== undefined) {
    const notes =
      typeof input.notes === "string" ? input.notes.trim().slice(0, 4000) : "";
    existing.adminNotes = notes || null;
  }
  if (input.labelPdfBase64) {
    const pdf = parseOptionalLabelPdf(
      input.labelPdfBase64,
      "labelPdfBase64",
      errors
    );
    if (pdf && errors.length === 0) {
      try {
        existing.labelUrl = await storeOrderLabelPdf(orderId, pdf);
      } catch (error) {
        console.warn(
          "[marketplaceOrders] patch label PDF storage failed",
          error
        );
        errors.push({
          field: "labelPdfBase64",
          message:
            "Could not store label PDF (blob storage unavailable). Use labelUrl instead.",
        });
      }
    }
  }

  let nextStatus = order.status;
  if (input.status != null && input.status !== "") {
    if (typeof input.status !== "string") {
      errors.push({ field: "status", message: "status must be a string" });
    } else {
      const raw = input.status.trim().toLowerCase();
      if (!["paid", "shipped", "completed"].includes(raw)) {
        errors.push({
          field: "status",
          message: 'status must be "paid", "shipped", or "completed"',
        });
      } else {
        nextStatus = normalizeStatus(raw);
        if (nextStatus === "completed") {
          existing.completedAt =
            existing.completedAt ?? new Date().toISOString();
        } else if (order.status === "completed" && nextStatus === "paid") {
          // Explicit paid on a completed order reopens it for fulfillment.
          existing.completedAt = null;
        }
      }
    }
  }

  if (errors.length > 0) {
    throw Object.assign(new Error(errors.map((e) => e.message).join("; ")), {
      statusCode: 400,
      errors,
    });
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: nextStatus,
      metadata: existing as Prisma.InputJsonValue,
    },
  });

  const parsedUrl =
    typeof existing.labelUrl === "string" ? existing.labelUrl : null;
  const parsedTracking =
    typeof existing.trackingNumber === "string" ? existing.trackingNumber : null;
  const parsedShipBy =
    typeof existing.shipByDate === "string" ? existing.shipByDate : null;

  return {
    orderId: updated.id,
    source: source || displayOrderSource(String(existing.source ?? "")),
    externalOrderId: externalOrderId || null,
    status: updated.status,
    trackingNumber: parsedTracking,
    labelUrl: parsedUrl,
    shipByDate: parsedShipBy,
  };
}
