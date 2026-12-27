/**
 * Showroom → localStorage cart helpers.
 * Resolves real Prisma variant ids via /api/cart/resolve when possible;
 * falls back to catalog SKUs so checkout can still price the line.
 */

import { trackAddToCart } from "@/lib/analyticsClient";
import {
  apparelPriceCentsForSelection,
  getApparelItem,
} from "@/lib/apparel";
import {
  DEFAULT_SHIPPING_INSURANCE,
  resolveStoredShippingInsurance,
} from "@/lib/shippingInsurance";
import { STL_FILES_SLUG, STL_FILES_PRICE_CENTS } from "@/lib/stlFiles";

export type ShowroomCartItem = {
  id: string;
  productName?: string;
  image?: string;
  variantId: string;
  quantity: number;
  priceCents: number;
  variant: { name: string };
  attributes?: {
    color?: string;
    size?: string;
    fulfillment?: string;
    gender?: string;
  };
  productSlug?: string;
};

type CartData = {
  items: ShowroomCartItem[];
  discountCode?: string | null;
  shippingInsurance?: boolean;
};

function loadCart(): CartData {
  if (typeof window === "undefined") {
    return {
      items: [],
      discountCode: null,
      shippingInsurance: DEFAULT_SHIPPING_INSURANCE,
    };
  }
  try {
    const raw = localStorage.getItem("cart");
    if (!raw) {
      return {
        items: [],
        discountCode: null,
        shippingInsurance: DEFAULT_SHIPPING_INSURANCE,
      };
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return {
        items: parsed as ShowroomCartItem[],
        discountCode: null,
        shippingInsurance: DEFAULT_SHIPPING_INSURANCE,
      };
    }
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      discountCode: parsed.discountCode ?? null,
      shippingInsurance: resolveStoredShippingInsurance(parsed.shippingInsurance),
    };
  } catch {
    return {
      items: [],
      discountCode: null,
      shippingInsurance: DEFAULT_SHIPPING_INSURANCE,
    };
  }
}

function saveCart(cart: CartData) {
  localStorage.setItem("cart", JSON.stringify(cart));
  window.dispatchEvent(new Event("cartUpdated"));
}

export type AddShowroomLineArgs = {
  productSlug: string;
  productName: string;
  color: string;
  size: string;
  gender?: "men" | "women" | "kids" | null;
  image?: string;
  priceCents: number;
  /** STL shoe flavor when adding digital files. */
  stlShoeId?: string;
  quantity?: number;
};

type ResolveResponse = {
  items?: Array<{
    variantId: string;
    productName?: string;
    image?: string;
    priceCents?: number;
    variant?: { name: string };
    attributes?: ShowroomCartItem["attributes"];
    productSlug?: string;
  }>;
};

/**
 * Add a showroom selection to the bag. Prefers /api/cart/resolve for live
 * variant ids; otherwise writes a catalog-shaped line checkout can price.
 */
export async function addShowroomLineToCart(
  args: AddShowroomLineArgs
): Promise<{ ok: boolean; error?: string }> {
  const quantity = Math.max(1, args.quantity ?? 1);
  const isStl = args.productSlug === STL_FILES_SLUG || Boolean(args.stlShoeId);
  const resolveSlug = isStl ? STL_FILES_SLUG : args.productSlug;
  const resolveColor = isStl ? args.stlShoeId || args.color : args.color;
  const resolveSize = isStl ? "Download" : args.size;

  let resolved: ResolveResponse["items"] = [];
  try {
    const res = await fetch("/api/cart/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            productSlug: resolveSlug,
            color: resolveColor,
            size: resolveSize,
            gender: args.gender ?? null,
            quantity,
          },
        ],
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as ResolveResponse;
      resolved = data.items ?? [];
    }
  } catch {
    // Fall through to catalog fallback.
  }

  const cart = loadCart();
  const apparel = getApparelItem(args.productSlug);
  const fallbackPrice = apparel
    ? apparelPriceCentsForSelection(apparel, {
        size: args.size,
        color: args.color,
      })
    : isStl
      ? STL_FILES_PRICE_CENTS
      : args.priceCents;

  if (resolved.length > 0) {
    const line = resolved[0]!;
    const variantId = line.variantId;
    const priceCents = line.priceCents ?? fallbackPrice;
    const variantName = line.variant?.name || resolveColor;
    const existing = cart.items.findIndex(
      (item) =>
        item.variantId === variantId &&
        item.attributes?.size === (line.attributes?.size ?? resolveSize) &&
        (args.gender
          ? item.attributes?.gender === args.gender
          : !item.attributes?.gender || item.attributes?.gender === line.attributes?.gender) &&
        (isStl ? true : !item.attributes?.color)
    );

    if (existing >= 0) {
      cart.items[existing] = {
        ...cart.items[existing],
        quantity: cart.items[existing].quantity + quantity,
        priceCents,
        image: args.image || line.image || cart.items[existing].image,
      };
    } else {
      cart.items.push({
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        productName: line.productName || args.productName,
        image: args.image || line.image,
        variantId,
        quantity,
        priceCents,
        variant: { name: variantName },
        attributes: {
          size: line.attributes?.size ?? resolveSize,
          ...(args.gender ? { gender: args.gender } : {}),
          ...(isStl ? {} : {}),
        },
        productSlug: line.productSlug || resolveSlug,
      });
    }
  } else {
    // Catalog fallback — checkout prices from productSlug + attributes.
    const variantId = isStl
      ? `STL-${(args.stlShoeId || "file").toUpperCase()}`
      : `showroom-${args.productSlug}-${args.color}`;
    const existing = cart.items.findIndex(
      (item) =>
        item.productSlug === resolveSlug &&
        item.variant.name === resolveColor &&
        item.attributes?.size === resolveSize &&
        (args.gender ? item.attributes?.gender === args.gender : true)
    );
    if (existing >= 0) {
      cart.items[existing] = {
        ...cart.items[existing],
        quantity: cart.items[existing].quantity + quantity,
        priceCents: fallbackPrice,
        image: args.image || cart.items[existing].image,
      };
    } else {
      cart.items.push({
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        productName: args.productName,
        image: args.image,
        variantId,
        quantity,
        priceCents: fallbackPrice,
        variant: { name: resolveColor },
        attributes: {
          size: resolveSize,
          ...(args.gender ? { gender: args.gender } : {}),
        },
        productSlug: resolveSlug,
      });
    }
  }

  saveCart(cart);
  trackAddToCart(resolveSlug, {
    size: resolveSize,
    color: resolveColor,
    quantity,
  });
  return { ok: true };
}
