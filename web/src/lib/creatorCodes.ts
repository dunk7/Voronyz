import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { isSlidesProduct } from "@/lib/discountPricing";

/** $10 refundable deposit for exactly one pair of Recovery Air Slides. */
export const CREATOR_DEPOSIT_CENTS = 1000;

export const CREATOR_CODE_PREFIX = "CREATOR-";

/** Alphabet without ambiguous 0/O/1/I. */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type CreatorCodeRecord = {
  id: string;
  code: string;
  creatorName: string;
  note: string | null;
  depositRefunded: boolean;
  usedAt: string | null;
  orderId: string | null;
  reservedStripeId: string | null;
  createdAt: string;
  updatedAt: string;
  status: "unused" | "used" | "deposit_refunded";
};

export type CreatorCodeResolveResult = {
  id: string;
  code: string;
  creatorName: string;
  note: string | null;
};

let creatorTableReady: Promise<void> | null = null;

/** Create CreatorCode storage if migrations have not been applied yet. */
export async function ensureCreatorCodeStore(): Promise<void> {
  if (!creatorTableReady) {
    creatorTableReady = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "CreatorCode" (
          "id" TEXT NOT NULL,
          "code" TEXT NOT NULL,
          "creatorName" TEXT NOT NULL,
          "note" TEXT,
          "depositRefunded" BOOLEAN NOT NULL DEFAULT false,
          "usedAt" TIMESTAMP(3),
          "orderId" TEXT,
          "reservedStripeId" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "CreatorCode_pkey" PRIMARY KEY ("id")
        )
      `);
      await prisma.$executeRawUnsafe(`
        CREATE UNIQUE INDEX IF NOT EXISTS "CreatorCode_code_key"
          ON "CreatorCode"("code")
      `);
      await prisma.$executeRawUnsafe(`
        CREATE UNIQUE INDEX IF NOT EXISTS "CreatorCode_reservedStripeId_key"
          ON "CreatorCode"("reservedStripeId")
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "CreatorCode_createdAt_idx"
          ON "CreatorCode"("createdAt")
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "CreatorCode_usedAt_idx"
          ON "CreatorCode"("usedAt")
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "CreatorCode_orderId_idx"
          ON "CreatorCode"("orderId")
      `);
    })().catch((error) => {
      creatorTableReady = null;
      throw error;
    });
  }
  await creatorTableReady;
}

export function normalizeCreatorCode(code: string | null | undefined): string | null {
  const trimmed = (code ?? "").trim().toUpperCase();
  return trimmed || null;
}

/** True when the string matches the CREATOR-XXXXXX shape (not whether it exists in DB). */
export function looksLikeCreatorCode(code: string | null | undefined): boolean {
  const normalized = normalizeCreatorCode(code);
  if (!normalized) return false;
  return /^CREATOR-[A-Z0-9]{6,12}$/.test(normalized);
}

export function generateCreatorCodeValue(): string {
  const bytes = randomBytes(8);
  let suffix = "";
  for (let i = 0; i < 8; i++) {
    suffix += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length];
  }
  return `${CREATOR_CODE_PREFIX}${suffix}`;
}

function newCreatorCodeId(): string {
  return `cc_${createHash("sha256")
    .update(randomBytes(16))
    .digest("hex")
    .slice(0, 24)}`;
}

function statusForRow(row: {
  usedAt: Date | null;
  depositRefunded: boolean;
}): CreatorCodeRecord["status"] {
  if (row.depositRefunded) return "deposit_refunded";
  if (row.usedAt) return "used";
  return "unused";
}

function toRecord(row: {
  id: string;
  code: string;
  creatorName: string;
  note: string | null;
  depositRefunded: boolean;
  usedAt: Date | null;
  orderId: string | null;
  reservedStripeId: string | null;
  createdAt: Date;
  updatedAt: Date;
}): CreatorCodeRecord {
  return {
    id: row.id,
    code: row.code,
    creatorName: row.creatorName,
    note: row.note,
    depositRefunded: row.depositRefunded,
    usedAt: row.usedAt ? row.usedAt.toISOString() : null,
    orderId: row.orderId,
    reservedStripeId: row.reservedStripeId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    status: statusForRow(row),
  };
}

export async function createCreatorCode(input: {
  creatorName: string;
  note?: string | null;
}): Promise<CreatorCodeRecord> {
  await ensureCreatorCodeStore();
  const creatorName = input.creatorName.trim();
  if (!creatorName) {
    throw new Error("Creator name is required.");
  }
  const note = input.note?.trim() || null;

  for (let attempt = 0; attempt < 8; attempt++) {
    const code = generateCreatorCodeValue();
    try {
      const row = await prisma.creatorCode.create({
        data: {
          id: newCreatorCodeId(),
          code,
          creatorName,
          note,
        },
      });
      return toRecord(row);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes("Unique constraint") || message.includes("unique")) {
        continue;
      }
      throw err;
    }
  }
  throw new Error("Could not allocate a unique creator code.");
}

export async function listCreatorCodes(): Promise<CreatorCodeRecord[]> {
  await ensureCreatorCodeStore();
  const rows = await prisma.creatorCode.findMany({
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toRecord);
}

export async function findCreatorCodeByCode(
  code: string | null | undefined
): Promise<CreatorCodeRecord | null> {
  const normalized = normalizeCreatorCode(code);
  if (!normalized || !looksLikeCreatorCode(normalized)) return null;
  await ensureCreatorCodeStore();
  const row = await prisma.creatorCode.findUnique({ where: { code: normalized } });
  return row ? toRecord(row) : null;
}

/** Unused creator code ready for checkout, or null. */
export async function resolveUnusedCreatorCode(
  code: string | null | undefined
): Promise<CreatorCodeResolveResult | null> {
  const row = await findCreatorCodeByCode(code);
  if (!row || row.usedAt) return null;
  return {
    id: row.id,
    code: row.code,
    creatorName: row.creatorName,
    note: row.note,
  };
}

export async function setCreatorCodeDepositRefunded(
  id: string,
  depositRefunded: boolean
): Promise<CreatorCodeRecord | null> {
  await ensureCreatorCodeStore();
  try {
    const row = await prisma.creatorCode.update({
      where: { id },
      data: { depositRefunded, updatedAt: new Date() },
    });
    return toRecord(row);
  } catch {
    return null;
  }
}

/**
 * Claim an unused creator code for a Stripe/Nano checkout.
 * Returns false if the code was already used (race).
 */
export async function claimCreatorCode(input: {
  code: string;
  reservedStripeId?: string | null;
  orderId?: string | null;
}): Promise<boolean> {
  const normalized = normalizeCreatorCode(input.code);
  if (!normalized) return false;
  await ensureCreatorCodeStore();
  const result = await prisma.creatorCode.updateMany({
    where: { code: normalized, usedAt: null },
    data: {
      usedAt: new Date(),
      reservedStripeId: input.reservedStripeId ?? null,
      orderId: input.orderId ?? null,
      updatedAt: new Date(),
    },
  });
  return result.count === 1;
}

/** Attach the paid order id after payment succeeds (idempotent). */
export async function attachCreatorCodeOrder(input: {
  code: string | null | undefined;
  orderId: string;
  reservedStripeId?: string | null;
}): Promise<void> {
  const normalized = normalizeCreatorCode(input.code);
  if (!normalized || !input.orderId) return;
  await ensureCreatorCodeStore();
  const existing = await prisma.creatorCode.findUnique({
    where: { code: normalized },
  });
  if (!existing) return;

  if (!existing.usedAt) {
    await prisma.creatorCode.update({
      where: { code: normalized },
      data: {
        usedAt: new Date(),
        orderId: input.orderId,
        reservedStripeId: input.reservedStripeId ?? existing.reservedStripeId,
        updatedAt: new Date(),
      },
    });
    return;
  }

  if (existing.orderId === input.orderId) return;

  // Prefer binding when reserved for this Stripe session, or order not set yet.
  if (
    !existing.orderId ||
    (input.reservedStripeId &&
      existing.reservedStripeId === input.reservedStripeId)
  ) {
    await prisma.creatorCode.update({
      where: { code: normalized },
      data: {
        orderId: input.orderId,
        reservedStripeId: input.reservedStripeId ?? existing.reservedStripeId,
        updatedAt: new Date(),
      },
    });
  }
}

/** Release a claimed code when Stripe checkout expires unpaid. */
export async function releaseCreatorCodeReservation(
  reservedStripeId: string
): Promise<void> {
  if (!reservedStripeId) return;
  await ensureCreatorCodeStore();
  await prisma.creatorCode.updateMany({
    where: {
      reservedStripeId,
      orderId: null,
    },
    data: {
      usedAt: null,
      reservedStripeId: null,
      updatedAt: new Date(),
    },
  });
}

export function cartHasSlidesForCreatorCode(
  lines: readonly {
    productSlug?: string | null;
    productName?: string | null;
    quantity?: number | null;
  }[]
): boolean {
  for (const line of lines) {
    if (!isSlidesProduct(line.productSlug || undefined, line.productName || undefined)) {
      continue;
    }
    const qty = line.quantity;
    if (typeof qty === "number" && Number.isFinite(qty) && qty > 0) {
      return true;
    }
  }
  return false;
}

type QuantityPricedLine = {
  quantity: number;
  unitCents: number;
  productSlug?: string | null;
  productName?: string | null;
  name?: string | null;
};

/** Price exactly one slides unit at the $10 deposit; leave other units/items full price. */
export function applyCreatorDepositToQuantityPricedLines<T extends QuantityPricedLine>(
  lines: T[]
): T[] {
  const idx = lines.findIndex((line) =>
    isSlidesProduct(
      line.productSlug || undefined,
      line.productName || line.name || undefined
    )
  );
  if (idx < 0) return lines;
  const item = lines[idx]!;
  const qty = item.quantity > 0 ? Math.floor(item.quantity) : 1;
  if (qty === 1) {
    lines[idx] = { ...item, unitCents: CREATOR_DEPOSIT_CENTS };
    return lines;
  }
  lines[idx] = { ...item, quantity: qty - 1 };
  lines.splice(idx + 1, 0, {
    ...item,
    quantity: 1,
    unitCents: CREATOR_DEPOSIT_CENTS,
  });
  return lines;
}

type StripeLikePricedLine = {
  quantity?: number;
  __productSlug?: string | null;
  __productName?: string | null;
  price_data?: {
    unit_amount?: number;
    product_data?: {
      name?: string;
      description?: string;
      images?: string[];
    };
  };
};

/** Apply $10 deposit to one slides unit on Stripe Checkout line items. */
export function applyCreatorDepositToStripeLineItems<T extends StripeLikePricedLine>(
  lineItems: T[]
): T[] {
  const idx = lineItems.findIndex((line) =>
    isSlidesProduct(
      line.__productSlug || undefined,
      line.__productName || line.price_data?.product_data?.name || undefined
    )
  );
  if (idx < 0) return lineItems;
  const item = lineItems[idx]!;
  if (!item.price_data) return lineItems;
  const qty = item.quantity && item.quantity > 0 ? item.quantity : 1;
  if (qty === 1) {
    item.price_data.unit_amount = CREATOR_DEPOSIT_CENTS;
    if (item.price_data.product_data) {
      const existing = item.price_data.product_data.description;
      item.price_data.product_data.description = [
        existing,
        "Creator program $10 refundable deposit",
      ]
        .filter(Boolean)
        .join(" — ");
    }
    return lineItems;
  }
  item.quantity = qty - 1;
  const productData = item.price_data.product_data
    ? { ...item.price_data.product_data }
    : {};
  const depositLine = {
    ...item,
    quantity: 1,
    price_data: {
      ...item.price_data,
      unit_amount: CREATOR_DEPOSIT_CENTS,
      product_data: {
        ...productData,
        name: productData.name || "Recovery Air Slides",
        description: [
          productData.description,
          "Creator program $10 refundable deposit",
        ]
          .filter(Boolean)
          .join(" — "),
      },
    },
  } as T;
  lineItems.splice(idx + 1, 0, depositLine);
  return lineItems;
}

/**
 * Cart display: cents saved by applying the creator deposit to one slides unit.
 * Other lines stay full price (creator codes do not stack with catalog discounts).
 */
export function getCreatorDepositOffCents(
  lines: readonly {
    productSlug?: string | null;
    productName?: string | null;
    quantity?: number | null;
    unitCents: number;
  }[]
): number {
  for (const line of lines) {
    if (!isSlidesProduct(line.productSlug || undefined, line.productName || undefined)) {
      continue;
    }
    const qty = line.quantity;
    if (typeof qty !== "number" || !Number.isFinite(qty) || qty <= 0) continue;
    if (!Number.isFinite(line.unitCents) || line.unitCents <= CREATOR_DEPOSIT_CENTS) {
      return 0;
    }
    return Math.floor(line.unitCents) - CREATOR_DEPOSIT_CENTS;
  }
  return 0;
}
