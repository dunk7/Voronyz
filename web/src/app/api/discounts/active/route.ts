import { NextResponse } from "next/server";
import {
  isWinterPairSeason,
  WINTER_PAIR_LABEL,
} from "@/lib/winterPair";

export const dynamic = "force-dynamic";

/**
 * Public automatic-promo metadata only.
 * Private catalog / affiliate discount codes are never enumerated here —
 * submit a specific code to POST /api/discounts/validate (server-side).
 */
export async function GET() {
  try {
    const winterActive = isWinterPairSeason();
    return NextResponse.json({
      winterPair: {
        active: winterActive,
        label: WINTER_PAIR_LABEL,
        percentOffSecondItem: winterActive ? 50 : 0,
      },
    });
  } catch (err) {
    console.error("Failed to load public promo metadata:", err);
    return NextResponse.json(
      { error: "Could not load promo metadata." },
      { status: 500 }
    );
  }
}
