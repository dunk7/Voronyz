import {
  isValidDiscountCode,
  normalizeDiscountCode,
} from "@/lib/discountPricing";

type StoredCart = {
  items: unknown[];
  discountCode: string | null;
  shippingInsurance?: boolean;
};

type ValidateResult = {
  valid: boolean;
  code?: string;
};

/**
 * Ask the server whether a single code is still accepted.
 * Never fetches or caches an enumerated list of private codes.
 */
async function validateDiscountCode(code: string): Promise<ValidateResult> {
  try {
    const res = await fetch("/api/discounts/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      valid?: boolean;
      code?: string;
    };
    if (!res.ok || !data.valid || typeof data.code !== "string") {
      return { valid: false };
    }
    return { valid: true, code: data.code };
  } catch {
    // Transient failure: allow known catalog codes; checkout still enforces.
    if (isValidDiscountCode(code)) return { valid: true, code };
    return { valid: false };
  }
}

/**
 * Write a validated discount code into localStorage cart (same shape CartClient uses).
 * Returns the normalized code when applied, or null if invalid / deleted.
 */
export async function applyDiscountCodeToCartStorage(
  code: string | null | undefined
): Promise<string | null> {
  if (typeof window === "undefined") return null;

  const normalized = normalizeDiscountCode(code);
  if (!normalized) return null;

  const result = await validateDiscountCode(normalized);
  if (!result.valid || !result.code) return null;

  let cart: StoredCart = {
    items: [],
    discountCode: null,
    shippingInsurance: false,
  };

  try {
    const raw = window.localStorage.getItem("cart");
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        cart = {
          items: parsed,
          discountCode: null,
          shippingInsurance: false,
        };
      } else if (parsed && typeof parsed === "object") {
        const obj = parsed as Record<string, unknown>;
        cart = {
          items: Array.isArray(obj.items) ? obj.items : [],
          discountCode:
            typeof obj.discountCode === "string" ? obj.discountCode : null,
          shippingInsurance: Boolean(obj.shippingInsurance),
        };
      }
    }
  } catch {
    // Start fresh if cart JSON is corrupt.
  }

  cart.discountCode = result.code;
  window.localStorage.setItem("cart", JSON.stringify(cart));
  window.dispatchEvent(new Event("cartUpdated"));
  return result.code;
}
