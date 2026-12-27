import { isDigitalProductSlug } from "@/lib/stlFiles";

/** Optional shipping insurance: $20 per shipped item. Strictly opt-in — never auto-applied. */

export const SHIPPING_INSURANCE_CENTS_PER_ITEM = 2000;

export const SHIPPING_INSURANCE_PRODUCT_NAME = "Shipping Insurance";

export const SHIPPING_INSURANCE_DESCRIPTION =
  "Covers loss or damage while your order is in transit. Shipping itself remains free.";

/**
 * Default for new carts and any visitor without an explicit opt-in.
 * Insurance must never be auto-enabled from missing/stale stored values.
 */
export const DEFAULT_SHIPPING_INSURANCE = false;

type InsurableCartItem = {
  quantity?: number;
  fulfillment?: string | null;
  attributes?: { fulfillment?: string | null } | null;
  productSlug?: string | null;
};

function itemFulfillment(item: InsurableCartItem): string | null | undefined {
  return item.fulfillment ?? item.attributes?.fulfillment;
}

/** Physical items that actually ship (not pickup, not a digital STL). */
export function itemNeedsShipping(item: InsurableCartItem): boolean {
  if (itemFulfillment(item) === "pickup") return false;
  if (isDigitalProductSlug(item.productSlug)) return false;
  return true;
}

export function cartNeedsShippingAddress(items: InsurableCartItem[]): boolean {
  return items.some(itemNeedsShipping);
}

/** Items fulfilled via pickup or digital download are not insurable. */
export function isInsurableCartItem(item: InsurableCartItem): boolean {
  return itemNeedsShipping(item);
}

/** Total quantity of items that can be covered by shipping insurance. */
export function getInsurableItemQuantity(items: InsurableCartItem[]): number {
  return items.reduce((sum, item) => {
    if (!isInsurableCartItem(item)) return sum;
    const qty = typeof item.quantity === "number" && item.quantity > 0 ? item.quantity : 0;
    return sum + qty;
  }, 0);
}

export function cartHasInsurableItems(items: InsurableCartItem[]): boolean {
  return getInsurableItemQuantity(items) > 0;
}

/** Cost in cents when insurance is selected ($20 × insurable quantity). */
export function getShippingInsuranceCents(items: InsurableCartItem[]): number {
  return getInsurableItemQuantity(items) * SHIPPING_INSURANCE_CENTS_PER_ITEM;
}

/**
 * True only for an explicit customer opt-in.
 * Missing, null, undefined, false, "false", 0, and other stale/ambiguous
 * values all resolve to off — insurance is never inferred as on.
 */
export function isShippingInsuranceRequested(value: unknown): boolean {
  return value === true || value === "true" || value === 1 || value === "1";
}

/**
 * Normalize a persisted cart preference to a strict boolean.
 * Use this when reading localStorage / shared cart payloads so a missing
 * field or stale non-boolean never auto-enables insurance.
 */
export function resolveStoredShippingInsurance(value: unknown): boolean {
  return isShippingInsuranceRequested(value) ? true : DEFAULT_SHIPPING_INSURANCE;
}

export function buildShippingInsuranceLineItem(quantity: number) {
  return {
    name: SHIPPING_INSURANCE_PRODUCT_NAME,
    quantity,
    unitCents: SHIPPING_INSURANCE_CENTS_PER_ITEM,
    amount: SHIPPING_INSURANCE_CENTS_PER_ITEM,
    description: SHIPPING_INSURANCE_DESCRIPTION,
  };
}

export type ShippingInsuranceCheckoutState = {
  /** Whether insurance should affect totals / Stripe line items. */
  enabled: boolean;
  quantity: number;
  cents: number;
  lineItem: ReturnType<typeof buildShippingInsuranceLineItem> | null;
};

/**
 * Single source of truth for cart totals and checkout payloads.
 * Insurance is included only when the customer explicitly opted in
 * AND the cart has insurable (shipped) quantity.
 */
export function getShippingInsuranceCheckoutState(
  items: InsurableCartItem[],
  requested: unknown
): ShippingInsuranceCheckoutState {
  const quantity = getInsurableItemQuantity(items);
  const enabled =
    resolveStoredShippingInsurance(requested) && quantity > 0;
  if (!enabled) {
    return { enabled: false, quantity: 0, cents: 0, lineItem: null };
  }
  return {
    enabled: true,
    quantity,
    cents: quantity * SHIPPING_INSURANCE_CENTS_PER_ITEM,
    lineItem: buildShippingInsuranceLineItem(quantity),
  };
}
