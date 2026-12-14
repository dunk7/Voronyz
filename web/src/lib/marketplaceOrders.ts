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
  notes?: string | null;
};

export type MarketplaceIngestValidationError = {
  field: string;
  message: string;
};

export type ValidatedMarketplaceIngest = {
  source: string;
  externalOrderId: string;
  amountPaidCents: number;
  marketplaceFeeCents: number | null;
  netCents: number | null;
  currency: string;
  status: "paid" | "completed";
  buyer: OrderCustomer;
  shipping: OrderShipping | null;
  items: OrderLineItem[];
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

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      source,
      externalOrderId,
      amountPaidCents: amountPaidCents!,
      marketplaceFeeCents,
      netCents,
      currency,
      status,
      buyer,
      shipping,
      items,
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

  return {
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
    adminNotes: data.notes,
    marketplaceIngestedAt: new Date().toISOString(),
  };
}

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
