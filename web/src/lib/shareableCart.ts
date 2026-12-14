import { normalizeDiscountCode } from "@/lib/discountPricing";

/** One line in a shareable cart URL (`slug:color:size:gender:qty`). */
export type ShareableCartLine = {
  productSlug: string;
  color: string;
  size: string;
  gender?: string | null;
  quantity: number;
};

export type ShareableCartPayload = {
  code: string | null;
  items: ShareableCartLine[];
};

const ITEM_SEP = ",";
const FIELD_SEP = ":";

function cleanField(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/[:|,]/g, "");
}

/**
 * Encode cart lines + optional discount for a shareable `/cart` URL query.
 * Example items value: `v3-slides:black:10:men:1,v3-slides:pink:9:women:1`
 */
export function encodeShareableCartItems(
  items: readonly ShareableCartLine[]
): string {
  return items
    .map((item) => {
      const slug = cleanField(item.productSlug);
      const color = cleanField(item.color) || "black";
      const size = cleanField(String(item.size));
      const gender = cleanField(item.gender) || "men";
      const qty = Math.min(99, Math.max(1, Math.floor(item.quantity) || 1));
      if (!slug || !size) return null;
      return [slug, color, size, gender, String(qty)].join(FIELD_SEP);
    })
    .filter((row): row is string => Boolean(row))
    .join(ITEM_SEP);
}

/** Parse `items=` query value into cart lines. Invalid segments are skipped. */
export function parseShareableCartItems(
  raw: string | null | undefined
): ShareableCartLine[] {
  const text = (raw ?? "").trim();
  if (!text) return [];
  const out: ShareableCartLine[] = [];
  for (const segment of text.split(ITEM_SEP)) {
    const parts = segment.trim().split(FIELD_SEP);
    if (parts.length < 3) continue;
    const [slug, color, size, genderOrQty, maybeQty] = parts;
    const productSlug = cleanField(slug);
    const colorClean = cleanField(color) || "black";
    const sizeClean = cleanField(size);
    if (!productSlug || !sizeClean) continue;

    let gender: string | null = null;
    let quantity = 1;
    if (parts.length >= 5) {
      gender = cleanField(genderOrQty) || null;
      quantity = Math.min(99, Math.max(1, Number.parseInt(maybeQty || "1", 10) || 1));
    } else if (parts.length === 4) {
      // `slug:color:size:qty` or `slug:color:size:gender`
      const fourth = cleanField(genderOrQty);
      if (/^\d+$/.test(fourth)) {
        quantity = Math.min(99, Math.max(1, Number.parseInt(fourth, 10) || 1));
      } else {
        gender = fourth || null;
      }
    }

    out.push({
      productSlug,
      color: colorClean,
      size: sizeClean,
      gender,
      quantity,
    });
  }
  return out;
}

/** Read `code` / `discount` + `items` from a URLSearchParams-like object. */
export function parseShareableCartSearchParams(
  params: URLSearchParams | { get(name: string): string | null }
): ShareableCartPayload {
  const code =
    normalizeDiscountCode(params.get("code") || params.get("discount")) || null;
  const items = parseShareableCartItems(params.get("items"));
  return { code, items };
}

/** Build `/cart?...` path (relative) for sharing. */
export function buildShareableCartPath(payload: {
  code?: string | null;
  items: readonly ShareableCartLine[];
  origin?: string;
}): string {
  const qs = new URLSearchParams();
  const encodedItems = encodeShareableCartItems(payload.items);
  if (encodedItems) qs.set("items", encodedItems);
  const code = normalizeDiscountCode(payload.code);
  if (code) qs.set("code", code);
  const path = `/cart${qs.toString() ? `?${qs.toString()}` : ""}`;
  if (payload.origin) {
    return `${payload.origin.replace(/\/$/, "")}${path}`;
  }
  return path;
}

/** Example recovery link: 3 slides + FAM45 (sizes/colors are placeholders when unknown). */
export const EXAMPLE_FAM45_THREE_SLIDES_PATH = buildShareableCartPath({
  code: "fam45",
  items: [
    { productSlug: "v3-slides", color: "black", size: "10", gender: "men", quantity: 1 },
    { productSlug: "v3-slides", color: "black", size: "11", gender: "men", quantity: 1 },
    { productSlug: "v3-slides", color: "black", size: "12", gender: "men", quantity: 1 },
  ],
});
