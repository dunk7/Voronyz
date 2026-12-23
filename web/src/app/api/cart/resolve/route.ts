import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { catalogUnitPriceCents } from "@/lib/apparel";
import { RECOVERY_AIR_SLIDES_PRICE_CENTS } from "@/lib/footwear";
import {
  parseShareableCartItems,
  type ShareableCartLine,
} from "@/lib/shareableCart";
import { footwearSizeDisplayLabel } from "@/lib/footwearSizing";

type ResolveBody = {
  items?: unknown;
};

function asLines(raw: unknown): ShareableCartLine[] {
  if (typeof raw === "string") return parseShareableCartItems(raw);
  if (!Array.isArray(raw)) return [];
  const out: ShareableCartLine[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const obj = row as Record<string, unknown>;
    const productSlug = String(obj.productSlug || obj.slug || "").trim();
    const color = String(obj.color || obj.variantName || "black").trim();
    const size = String(obj.size || "").trim();
    const gender =
      typeof obj.gender === "string" && obj.gender.trim()
        ? obj.gender.trim()
        : null;
    const quantity = Math.min(99, Math.max(1, Number(obj.quantity) || 1));
    if (!productSlug || !size) continue;
    out.push({ productSlug, color, size, gender, quantity });
  }
  return out;
}

/**
 * Resolve shareable cart lines (slug/color/size) into localStorage-ready cart items.
 * Used by /cart?items=…&code=… recovery links.
 */
export async function POST(request: NextRequest) {
  let body: ResolveBody;
  try {
    body = (await request.json()) as ResolveBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const lines = asLines(body.items);
  if (lines.length === 0) {
    return NextResponse.json(
      { error: "No cart items to resolve", items: [] },
      { status: 400 }
    );
  }

  const slugs = [...new Set(lines.map((line) => line.productSlug.toLowerCase()))];
  const products = await prisma.product.findMany({
    where: { slug: { in: slugs } },
    include: { variants: true },
  });
  const bySlug = new Map(products.map((p) => [p.slug.toLowerCase(), p]));

  const items = [];
  const errors: string[] = [];

  for (const line of lines) {
    const product = bySlug.get(line.productSlug.toLowerCase());
    if (!product) {
      errors.push(`Unknown product "${line.productSlug}"`);
      continue;
    }
    const colorKey = line.color.toLowerCase();
    const variant =
      product.variants.find((v) => v.color.toLowerCase() === colorKey) ||
      product.variants.find((v) => v.color.toLowerCase() === "black") ||
      product.variants[0];
    if (!variant) {
      errors.push(`No color available for "${product.name}"`);
      continue;
    }

    const images = Array.isArray(product.images)
      ? (product.images as string[])
      : [];
    const priceCents = catalogUnitPriceCents({
      productSlug: product.slug,
      size: line.size,
      color: variant.color,
      quantity: line.quantity,
      fallbackCents: variant.priceCents || product.priceCents || RECOVERY_AIR_SLIDES_PRICE_CENTS,
    });

    items.push({
      id: `share-${product.slug}-${variant.color}-${line.size}-${line.gender || "na"}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      productName: product.name,
      image: images[0] || undefined,
      variantId: variant.id,
      quantity: line.quantity,
      priceCents,
      basePriceCents: priceCents,
      variant: { name: variant.color },
      attributes: {
        size: line.size,
        ...(line.gender ? { gender: line.gender } : {}),
      },
      productSlug: product.slug,
      sizeLabel: footwearSizeDisplayLabel(line.size, line.gender || undefined),
    });
  }

  if (items.length === 0) {
    return NextResponse.json(
      {
        error: errors[0] || "Could not resolve cart items",
        errors,
        items: [],
      },
      { status: 404 }
    );
  }

  return NextResponse.json({ items, errors });
}
