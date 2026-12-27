import { isDigitalProductSlug } from "@/lib/stlFiles";

type ShipCartItem = {
  quantity?: number;
  fulfillment?: string | null;
  attributes?: { fulfillment?: string | null } | null;
  productSlug?: string | null;
};

function itemFulfillment(item: ShipCartItem): string | null | undefined {
  return item.fulfillment ?? item.attributes?.fulfillment;
}

/** Physical items that actually ship (not pickup, not a digital STL). */
export function itemNeedsShipping(item: ShipCartItem): boolean {
  if (itemFulfillment(item) === "pickup") return false;
  if (isDigitalProductSlug(item.productSlug)) return false;
  return true;
}

export function cartNeedsShippingAddress(items: ShipCartItem[]): boolean {
  return items.some(itemNeedsShipping);
}
