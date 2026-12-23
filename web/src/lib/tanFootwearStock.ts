import {
  BISQUE_COLOR,
  BISQUE_DISPLAY_NAME,
  isBisqueColorKey,
} from "@/lib/bisqueFootwear";
import { FOOTWEAR_SLUGS } from "@/lib/footwear";
import { isRecord } from "@/lib/orderTypes";
import { prisma } from "@/lib/prisma";

/** Shared sitewide cap for Bisque footwear units (slides, slip-ons, sneakers, boots/clogs, insoles). */
export const TAN_FOOTWEAR_LIMIT = 3;
export const BISQUE_FOOTWEAR_LIMIT = TAN_FOOTWEAR_LIMIT;

/** Active catalog color key. Legacy paid orders may still say "tan". */
export const TAN_FOOTWEAR_COLOR = BISQUE_COLOR;

/** Order statuses that consume Bisque inventory (money collected / reserved). */
export const TAN_FOOTWEAR_CONSUMING_STATUSES = [
  "paid",
  "preorder",
  "completed",
] as const;

const FOOTWEAR_SLUG_SET = new Set(
  FOOTWEAR_SLUGS.map((slug) => slug.trim().toLowerCase())
);

type CacheEntry = { at: number; remaining: number; sold: number };
let cache: CacheEntry | null = null;
const CACHE_MS = 15_000;

export function isTanFootwearSlug(slug: string | null | undefined): boolean {
  return FOOTWEAR_SLUG_SET.has((slug || "").trim().toLowerCase());
}

export function isTanColor(color: string | null | undefined): boolean {
  // Counts both "bisque" (current) and legacy "tan" order/catalog keys.
  return isBisqueColorKey(color);
}

function quantityOf(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : 1;
}

/** Pull a body color from Stripe / Nano / admin line-item shapes. */
export function extractLineItemColor(raw: Record<string, unknown>): string {
  for (const key of ["baseColor", "color", "variantName", "variant"]) {
    const value = raw[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim().toLowerCase();
    }
  }

  // Stripe description fallback: "Recovery Air Slides - Bisque size 10 (Men's)" (or legacy Tan / V3)
  if (typeof raw.name === "string") {
    const match = raw.name.match(/\s-\s+([A-Za-z#][A-Za-z0-9#-]*)\b/);
    if (match?.[1]) return match[1].trim().toLowerCase();
  }

  return "";
}

export function extractLineItemSlug(raw: Record<string, unknown>): string {
  if (typeof raw.productSlug === "string" && raw.productSlug.trim()) {
    return raw.productSlug.trim().toLowerCase();
  }
  return "";
}

/** Units of tan footwear on one order's metadata (lineItems + cartItems backup). */
export function tanFootwearUnitsFromMetadata(metadata: unknown): number {
  if (!isRecord(metadata)) return 0;

  let total = 0;

  if (Array.isArray(metadata.lineItems) && metadata.lineItems.length > 0) {
    for (const raw of metadata.lineItems) {
      if (!isRecord(raw)) continue;
      const slug = extractLineItemSlug(raw);
      if (!isTanFootwearSlug(slug)) continue;
      if (!isTanColor(extractLineItemColor(raw))) continue;
      total += quantityOf(raw.quantity);
    }
    return total;
  }

  // Nano / compact Stripe metadata may keep color only on cartItems.
  if (typeof metadata.cartItems === "string") {
    try {
      const cartItems = JSON.parse(metadata.cartItems) as unknown;
      if (Array.isArray(cartItems)) {
        for (const raw of cartItems) {
          if (!isRecord(raw)) continue;
          const slug = extractLineItemSlug(raw);
          if (!isTanFootwearSlug(slug)) continue;
          if (!isTanColor(extractLineItemColor(raw))) continue;
          total += quantityOf(raw.quantity);
        }
      }
    } catch {
      // Ignore malformed cartItems JSON.
    }
  }

  return total;
}

export function countTanFootwearUnitsInCart(
  items: Array<{
    productSlug?: string | null;
    variantName?: string | null;
    color?: string | null;
    quantity?: number | null;
  }>
): number {
  let total = 0;
  for (const item of items) {
    if (!isTanFootwearSlug(item.productSlug)) continue;
    const color = (item.variantName || item.color || "").trim().toLowerCase();
    if (!isTanColor(color)) continue;
    total += quantityOf(item.quantity);
  }
  return total;
}

export async function countSoldTanFootwearUnits(): Promise<number> {
  const orders = await prisma.order.findMany({
    where: { status: { in: [...TAN_FOOTWEAR_CONSUMING_STATUSES] } },
    select: { metadata: true },
  });

  let sold = 0;
  for (const order of orders) {
    sold += tanFootwearUnitsFromMetadata(order.metadata);
  }
  return sold;
}

export function invalidateTanFootwearStockCache(): void {
  cache = null;
}

export async function getTanFootwearStock(options?: {
  fresh?: boolean;
}): Promise<{ remaining: number; sold: number; limit: number }> {
  if (!options?.fresh && cache && Date.now() - cache.at < CACHE_MS) {
    return {
      remaining: cache.remaining,
      sold: cache.sold,
      limit: TAN_FOOTWEAR_LIMIT,
    };
  }

  const sold = await countSoldTanFootwearUnits();
  const remaining = Math.max(0, TAN_FOOTWEAR_LIMIT - sold);
  cache = { at: Date.now(), remaining, sold };
  return { remaining, sold, limit: TAN_FOOTWEAR_LIMIT };
}

export async function getTanFootwearRemaining(options?: {
  fresh?: boolean;
}): Promise<number> {
  const stock = await getTanFootwearStock(options);
  return stock.remaining;
}

/**
 * Resolve cart lines against the DB when possible, then reject if the shared
 * tan footwear pool would go negative.
 */
export async function assertCartTanFootwearWithinLimit(
  items: Array<{
    productSlug?: string | null;
    variantId?: string | null;
    variantName?: string | null;
    color?: string | null;
    quantity?: number | null;
  }>
): Promise<
  | { ok: true; requested: number; remaining: number }
  | { ok: false; requested: number; remaining: number; message: string }
> {
  let requested = 0;

  for (const item of items) {
    let slug = (item.productSlug || "").trim().toLowerCase();
    let color = (item.variantName || item.color || "").trim().toLowerCase();

    if (item.variantId) {
      try {
        const variant = await prisma.variant.findUnique({
          where: { id: item.variantId },
          select: {
            color: true,
            product: { select: { slug: true } },
          },
        });
        if (variant) {
          slug = variant.product.slug.trim().toLowerCase();
          color = variant.color.trim().toLowerCase();
        }
      } catch {
        // Fall back to cart fields when the DB lookup fails.
      }
    }

    if (isTanFootwearSlug(slug) && isTanColor(color)) {
      requested += quantityOf(item.quantity);
    }
  }

  if (requested <= 0) {
    const remaining = await getTanFootwearRemaining({ fresh: true });
    return { ok: true, requested: 0, remaining };
  }

  const remaining = await getTanFootwearRemaining({ fresh: true });
  if (requested > remaining) {
    const message =
      remaining <= 0
        ? `${BISQUE_DISPLAY_NAME} footwear is sold out.`
        : `Only ${remaining} ${BISQUE_DISPLAY_NAME} footwear unit${remaining === 1 ? "" : "s"} left across all styles.`;
    return { ok: false, requested, remaining, message };
  }

  return { ok: true, requested, remaining };
}

/** Write the shared remaining count onto every footwear Bisque variant. */
export async function syncTanFootwearVariantStock(): Promise<number> {
  const remaining = await getTanFootwearRemaining({ fresh: true });
  const products = await prisma.product.findMany({
    where: { slug: { in: [...FOOTWEAR_SLUGS] } },
    select: { id: true },
  });
  const productIds = products.map((product) => product.id);
  if (productIds.length === 0) return remaining;

  // Rename any legacy "tan" rows first, then set shared remaining on Bisque.
  await prisma.variant.updateMany({
    where: {
      productId: { in: productIds },
      color: "tan",
    },
    data: { color: BISQUE_COLOR },
  });
  await prisma.variant.updateMany({
    where: {
      productId: { in: productIds },
      color: BISQUE_COLOR,
    },
    data: { stock: remaining },
  });

  return remaining;
}

/** Override Bisque variant stock on a loaded product for PDP / AddToCart. */
export function applyTanFootwearRemainingToVariants<
  T extends { color: string; stock: number },
>(variants: T[], remaining: number): T[] {
  return variants.map((variant) =>
    isTanColor(variant.color) ? { ...variant, stock: remaining } : variant
  );
}
