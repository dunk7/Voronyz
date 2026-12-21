import {
  FILAMENT_SLUG,
  FILAMENT_YOUNG_PRICE_CENTS,
} from "@/lib/filament";

type DiscountPricingContext = {
  productSlug?: string;
  productName?: string;
  /** Total slides units in the cart (needed for pink2 group deal). */
  slidesQuantityInCart?: number;
};

export const VALID_DISCOUNT_CODES = [
  "fam45",
  "famzero",
  "superdeal35",
  "maximus27",
  "emptyaus",
  "aryan10",
  "aryan50",
  "arabella50",
  "super20",
  "chud25",
  "pedro30",
  "nicole50",
  "andy50",
  "young",
  "winter25",
  "pink2",
  "tonight10",
  /** Newsletter / drop-alert welcome — 10% off footwear pairs. */
  "drop10",
] as const;

export const DROP10_DISCOUNT_CODE = "drop10";

/** Makes exactly one cart unit free (highest-priced item). */
export const ONE_ITEM_FREE_DISCOUNT_CODE = "famzero";

/** $10 off exactly one slides pair (other pairs stay full price). */
export const TONIGHT10_DISCOUNT_CODE = "tonight10";
export const TONIGHT10_OFF_CENTS = 1000;

/** Any quantity of slides at this unit price when pink2 is applied. */
export const PINK2_MIN_SLIDES_PAIRS = 1;
export const PINK2_SLIDES_UNIT_CENTS = 6000;

const validDiscountCodeSet = new Set<string>(VALID_DISCOUNT_CODES);

export const KNOWN_DISCOUNTED_UNIT_PRICES = new Set<number>([
  6000,
  5000,
  4500,
  3500,
  3200,
  3000,
  2500,
  2000,
  1000,
]);

export function normalizeDiscountCode(code: string | null | undefined): string | null {
  const trimmed = (code ?? "").trim().toLowerCase();
  return trimmed || null;
}

export function isValidDiscountCode(code: string | null | undefined): boolean {
  const normalized = normalizeDiscountCode(code);
  return normalized ? validDiscountCodeSet.has(normalized) : false;
}

/** Short admin-facing summary of what a configured discount code does. */
export function getDiscountCodeDescription(
  code: string | null | undefined
): string {
  const normalized = normalizeDiscountCode(code);
  switch (normalized) {
    case "fam45":
      return "$50 fixed unit price";
    case "famzero":
      return "One item completely free";
    case "superdeal35":
      return "$35 fixed unit price";
    case "maximus27":
      return "$32 fixed unit price";
    case "emptyaus":
      return "$20 on Dragonfly";
    case "aryan10":
      return "$10 on V3 slides";
    case "aryan50":
    case "arabella50":
      return "$5 off any item";
    case "super20":
      return "$20 fixed unit price";
    case "chud25":
      return "$50 fixed unit price";
    case "pedro30":
      return "$30 fixed unit price";
    case "nicole50":
      return "$50 fixed unit price";
    case "andy50":
      return "$50 fixed unit price";
    case "young":
      return "$20/spool TPU-90A (checkout-only)";
    case "winter25":
      return "$25 fixed unit price";
    case "pink2":
      return "PINK2: slides $60 each";
    case "tonight10":
      return "$10 off one pair of slides";
    case "drop10":
      return "10% off footwear";
    default:
      return "$5 off the whole order";
  }
}

/**
 * Shopper-facing copy for urgency banners — what the code actually does.
 * Keep this marketing-friendly; admin copy stays in getDiscountCodeDescription.
 */
export function getDiscountCodeShopperDescription(
  code: string | null | undefined
): string {
  const normalized = normalizeDiscountCode(code);
  switch (normalized) {
    case "fam45":
    case "chud25":
    case "nicole50":
    case "andy50":
      return "All items just $50 each";
    case "famzero":
      return "One item free";
    case "superdeal35":
      return "All items just $35 each";
    case "maximus27":
      return "All items just $32 each";
    case "pedro30":
      return "All items just $30 each";
    case "super20":
      return "All items just $20 each";
    case "winter25":
      return "All items just $25 each";
    case "aryan50":
    case "arabella50":
      return "$5 off every item";
    case "emptyaus":
      return "Dragonfly for only $20";
    case "aryan10":
      return "Recovery Air Slides for only $10";
    case "young":
      return "TPU-90A filament $20/spool";
    case "pink2":
      return "PINK2: slides $60 each";
    case "tonight10":
      return "$10 off one pair of slides";
    case "drop10":
      return "10% off your first pair";
    default:
      return "$5 off your whole order";
  }
}

export function isSlidesProduct(productSlug?: string, productName?: string): boolean {
  const slug = (productSlug || "").toLowerCase();
  const name = (productName || "").toLowerCase();
  return slug === "v3-slides" || slug.includes("slide") || name.includes("slide");
}

/** Physical footwear pairs eligible for DROP10 (not STL / apparel / mist). */
export function isDrop10FootwearProduct(
  productSlug?: string,
  productName?: string,
): boolean {
  const slug = (productSlug || "").trim().toLowerCase();
  if (
    slug === "v3-slides" ||
    slug === "slip-ons" ||
    slug === "dragonfly" ||
    slug === "gators"
  ) {
    return true;
  }
  const name = (productName || "").toLowerCase();
  if (!name) return false;
  return (
    name.includes("recovery air") ||
    name.includes("slip on") ||
    name.includes("dragonfly") ||
    name.includes("gator")
  );
}

export function isDrop10DiscountCode(code: string | null | undefined): boolean {
  return normalizeDiscountCode(code) === DROP10_DISCOUNT_CODE;
}

/** 10% off unit price for DROP10 footwear lines. */
export function drop10UnitCents(baseUnitCents: number): number {
  const base = Math.max(0, Math.floor(baseUnitCents));
  return Math.max(0, Math.round(base * 0.9));
}

/** Count slide pairs across cart/checkout lines (for pink2). */
export function countSlidesQuantityInCart(
  lines: readonly {
    productSlug?: string | null;
    productName?: string | null;
    quantity?: number | null;
  }[]
): number {
  let total = 0;
  for (const line of lines) {
    if (!isSlidesProduct(line.productSlug || undefined, line.productName || undefined)) {
      continue;
    }
    const qty = line.quantity;
    if (typeof qty === "number" && Number.isFinite(qty) && qty > 0) {
      total += Math.floor(qty);
    }
  }
  return total;
}

export function isPink2GroupDealCode(code: string | null | undefined): boolean {
  return normalizeDiscountCode(code) === "pink2";
}

export function getDiscountedUnitPriceCents(
  baseUnitPriceCents: number,
  discountCode: string | null | undefined,
  context: DiscountPricingContext = {}
): number {
  const normalizedCode = normalizeDiscountCode(discountCode);
  if (!normalizedCode) return baseUnitPriceCents;

  const productSlug = (context.productSlug || "").toLowerCase();
  const productName = context.productName || "";

  if (normalizedCode === "emptyaus" && productSlug === "dragonfly") return 2000;
  if (normalizedCode === "aryan10" && isSlidesProduct(productSlug, productName)) return 1000;
  if (
    normalizedCode === DROP10_DISCOUNT_CODE &&
    isDrop10FootwearProduct(productSlug, productName)
  ) {
    return drop10UnitCents(baseUnitPriceCents);
  }
  // pink2: any quantity of slides at $60 each.
  if (
    normalizedCode === "pink2" &&
    isSlidesProduct(productSlug, productName) &&
    (context.slidesQuantityInCart ?? 0) >= PINK2_MIN_SLIDES_PAIRS
  ) {
    return PINK2_SLIDES_UNIT_CENTS;
  }
  // Aryan50 / Arabella50: $5 off any item (per unit).
  if (normalizedCode === "aryan50" || normalizedCode === "arabella50") {
    return Math.max(0, baseUnitPriceCents - 500);
  }
  // Young: $20/spool on TPU-90A Filament — checkout-only; never advertise on the site.
  if (
    normalizedCode === "young" &&
    (productSlug === FILAMENT_SLUG || productName.toLowerCase().includes("tpu-90a"))
  ) {
    return FILAMENT_YOUNG_PRICE_CENTS;
  }
  if (normalizedCode === "fam45") return 5000;
  // famzero is cart-level (one unit free), not a per-unit price rewrite.
  // tonight10 is cart-level ($10 off one slides unit), not a per-unit rewrite.
  if (normalizedCode === "superdeal35") return 3500;
  if (normalizedCode === "maximus27") return 3200;
  if (normalizedCode === "super20") return 2000;
  if (normalizedCode === "chud25") return 5000;
  if (normalizedCode === "pedro30") return 3000;
  if (normalizedCode === "nicole50") return 5000;
  if (normalizedCode === "andy50") return 5000;
  if (normalizedCode === "winter25") return 2500;

  return baseUnitPriceCents;
}

export function isOneItemFreeDiscountCode(
  code: string | null | undefined
): boolean {
  return normalizeDiscountCode(code) === ONE_ITEM_FREE_DISCOUNT_CODE;
}

export function isTonight10DiscountCode(
  code: string | null | undefined
): boolean {
  return normalizeDiscountCode(code) === TONIGHT10_DISCOUNT_CODE;
}

/** Discounted unit price for one slides pair under TONIGHT10 ($10 off, floor 0). */
export function tonight10UnitCents(baseUnitCents: number): number {
  if (!Number.isFinite(baseUnitCents) || baseUnitCents <= 0) return 0;
  return Math.max(0, Math.floor(baseUnitCents) - TONIGHT10_OFF_CENTS);
}

/**
 * Amount to take off the order so exactly one unit is free.
 * Uses the highest unit price in the cart (one item, not every item).
 */
export function getOneFreeItemOffCents(unitPrices: readonly number[]): number {
  let best = 0;
  for (const raw of unitPrices) {
    if (!Number.isFinite(raw) || raw <= 0) continue;
    if (raw > best) best = Math.floor(raw);
  }
  return best;
}

/** Line index that should receive the free unit (highest unit price; first on ties). */
export function getOneFreeItemLineIndex(unitPrices: readonly number[]): number {
  let idx = -1;
  let best = 0;
  for (let i = 0; i < unitPrices.length; i++) {
    const raw = unitPrices[i];
    if (!Number.isFinite(raw) || raw <= 0) continue;
    if (raw > best) {
      best = raw;
      idx = i;
    }
  }
  return idx;
}

type QuantityPricedLine = {
  quantity: number;
  unitCents: number;
};

/** Zero one unit of the highest-priced line (splits qty > 1). */
export function applyOneFreeItemToQuantityPricedLines<T extends QuantityPricedLine>(
  lines: T[]
): T[] {
  const idx = getOneFreeItemLineIndex(lines.map((line) => line.unitCents));
  if (idx < 0) return lines;
  const item = lines[idx];
  const qty = item.quantity > 0 ? item.quantity : 1;
  if (qty === 1) {
    lines[idx] = { ...item, unitCents: 0 };
    return lines;
  }
  lines[idx] = { ...item, quantity: qty - 1 };
  lines.splice(idx + 1, 0, { ...item, quantity: 1, unitCents: 0 });
  return lines;
}

type StripeLikePricedLine = {
  quantity?: number;
  price_data?: {
    unit_amount?: number;
    product_data?: {
      name?: string;
      description?: string;
      images?: string[];
    };
  };
};

/** Zero one unit on Stripe Checkout line items (skips $0 lines such as already-free items). */
export function applyOneFreeItemToStripeLineItems<T extends StripeLikePricedLine>(
  lineItems: T[]
): T[] {
  const idx = getOneFreeItemLineIndex(
    lineItems.map((line) => line.price_data?.unit_amount ?? 0)
  );
  if (idx < 0) return lineItems;
  const item = lineItems[idx];
  if (!item.price_data) return lineItems;
  const qty = item.quantity && item.quantity > 0 ? item.quantity : 1;
  if (qty === 1) {
    item.price_data.unit_amount = 0;
    if (item.price_data.product_data) {
      const existing = item.price_data.product_data.description;
      item.price_data.product_data.description = [existing, "Free with FAMZERO"]
        .filter(Boolean)
        .join(" — ");
    }
    return lineItems;
  }
  item.quantity = qty - 1;
  const productData = item.price_data.product_data
    ? { ...item.price_data.product_data }
    : {};
  const freeLine = {
    ...item,
    quantity: 1,
    price_data: {
      ...item.price_data,
      unit_amount: 0,
      product_data: {
        ...productData,
        name: productData.name || "Item",
        description: [productData.description, "Free with FAMZERO"]
          .filter(Boolean)
          .join(" — "),
      },
    },
  } as T;
  lineItems.splice(idx + 1, 0, freeLine);
  return lineItems;
}

type Tonight10QuantityPricedLine = {
  quantity: number;
  unitCents: number;
  productSlug?: string | null;
  productName?: string | null;
  name?: string | null;
};

/**
 * Price exactly one slides unit at $10 off; leave other units/items full price.
 * Same qty-split pattern as creator deposit (CREATOR-* codes).
 */
export function applyTonight10ToQuantityPricedLines<
  T extends Tonight10QuantityPricedLine,
>(lines: T[]): T[] {
  const idx = lines.findIndex((line) =>
    isSlidesProduct(
      line.productSlug || undefined,
      line.productName || line.name || undefined
    )
  );
  if (idx < 0) return lines;
  const item = lines[idx]!;
  const qty = item.quantity > 0 ? Math.floor(item.quantity) : 1;
  const discounted = tonight10UnitCents(item.unitCents);
  if (qty === 1) {
    lines[idx] = { ...item, unitCents: discounted };
    return lines;
  }
  lines[idx] = { ...item, quantity: qty - 1 };
  lines.splice(idx + 1, 0, {
    ...item,
    quantity: 1,
    unitCents: discounted,
  });
  return lines;
}

type Tonight10StripeLikePricedLine = {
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

/** Apply $10 off to one slides unit on Stripe Checkout line items. */
export function applyTonight10ToStripeLineItems<
  T extends Tonight10StripeLikePricedLine,
>(lineItems: T[]): T[] {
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
  const base = item.price_data.unit_amount ?? 0;
  const discounted = tonight10UnitCents(base);
  if (qty === 1) {
    item.price_data.unit_amount = discounted;
    if (item.price_data.product_data) {
      const existing = item.price_data.product_data.description;
      item.price_data.product_data.description = [
        existing,
        "$10 off with TONIGHT10",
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
  const discountedLine = {
    ...item,
    quantity: 1,
    price_data: {
      ...item.price_data,
      unit_amount: discounted,
      product_data: {
        ...productData,
        name: productData.name || "Recovery Air Slides",
        description: [productData.description, "$10 off with TONIGHT10"]
          .filter(Boolean)
          .join(" — "),
      },
    },
  } as T;
  lineItems.splice(idx + 1, 0, discountedLine);
  return lineItems;
}

/**
 * Cart display: cents saved by applying TONIGHT10 to one slides unit.
 * Other lines stay full price.
 */
export function getTonight10OffCents(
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
    if (!Number.isFinite(line.unitCents) || line.unitCents <= 0) return 0;
    return Math.min(TONIGHT10_OFF_CENTS, Math.floor(line.unitCents));
  }
  return 0;
}

/** First slides line index that receives the TONIGHT10 unit discount. */
export function getTonight10SlidesLineIndex(
  lines: readonly {
    productSlug?: string | null;
    productName?: string | null;
    quantity?: number | null;
  }[]
): number {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (!isSlidesProduct(line.productSlug || undefined, line.productName || undefined)) {
      continue;
    }
    const qty = line.quantity;
    if (typeof qty === "number" && Number.isFinite(qty) && qty > 0) {
      return i;
    }
  }
  return -1;
}
