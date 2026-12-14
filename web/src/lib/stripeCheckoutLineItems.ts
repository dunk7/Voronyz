/**
 * Stripe Checkout line_items reject any unknown keys.
 * Cart builders attach ephemeral `__…` metadata for Celtic Mist / creator pricing;
 * strip those before session.create.
 */

export type StripeCheckoutLineItemLike = {
  quantity?: number;
  price_data?: {
    currency?: string;
    unit_amount?: number;
    product_data?: {
      name?: string;
      description?: string;
      images?: string[];
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
  [key: string]: unknown;
};

/** True when a key is checkout-internal metadata (never send to Stripe). */
export function isPrivateStripeLineItemKey(key: string): boolean {
  return key.startsWith("__");
}

/**
 * Return Stripe-safe line items (no `__…` fields).
 * Does not mutate the input array or objects.
 */
export function toStripeCheckoutLineItems<T extends StripeCheckoutLineItemLike>(
  lineItems: readonly T[]
): Array<Omit<T, `$${string}`> & StripeCheckoutLineItemLike> {
  return lineItems.map((line) => {
    const clean: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(line)) {
      if (isPrivateStripeLineItemKey(key)) continue;
      clean[key] = value;
    }
    return clean as Omit<T, `$${string}`> & StripeCheckoutLineItemLike;
  });
}

/** Collect private keys still present (for tests / diagnostics). */
export function findPrivateStripeLineItemKeys(
  lineItems: readonly StripeCheckoutLineItemLike[]
): string[] {
  const found = new Set<string>();
  for (const line of lineItems) {
    for (const key of Object.keys(line)) {
      if (isPrivateStripeLineItemKey(key)) found.add(key);
    }
  }
  return [...found].sort();
}
