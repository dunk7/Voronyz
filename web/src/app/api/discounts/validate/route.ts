import { NextRequest, NextResponse } from "next/server";
import {
  isActiveDiscountCode,
  restoreProtectedCatalogDiscountCodes,
} from "@/lib/discountDisabled";
import { normalizeDiscountCode } from "@/lib/discountPricing";
import { isApprovedAffiliateDiscountCode } from "@/lib/affiliateDiscounts";
import { AFFILIATE_ORDER_DISCOUNT_CENTS } from "@/lib/affiliateApproveLogic";

export const dynamic = "force-dynamic";

/**
 * Validate a single submitted discount code server-side.
 * Never enumerates private catalog or affiliate codes to the client.
 */
export async function POST(request: NextRequest) {
  let body: { code?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const raw = typeof body.code === "string" ? body.code : "";
  const normalized = normalizeDiscountCode(raw);
  if (!normalized) {
    return NextResponse.json({
      valid: false,
      error: "Discount code is required.",
    });
  }

  try {
    await restoreProtectedCatalogDiscountCodes();
    const active = await isActiveDiscountCode(normalized);
    if (!active) {
      return NextResponse.json({
        valid: false,
        error: "Invalid discount code.",
      });
    }

    const affiliate = await isApprovedAffiliateDiscountCode(normalized);
    return NextResponse.json({
      valid: true,
      code: normalized,
      kind: affiliate ? "affiliate" : "catalog",
      orderDiscountCents: affiliate ? AFFILIATE_ORDER_DISCOUNT_CENTS : 0,
    });
  } catch (err) {
    console.error("Discount code validate failed:", err);
    return NextResponse.json(
      { valid: false, error: "Could not validate discount code." },
      { status: 500 }
    );
  }
}
