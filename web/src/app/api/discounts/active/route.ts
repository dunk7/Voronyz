import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Public automatic-promo metadata only.
 * Private catalog / affiliate discount codes are never enumerated here —
 * submit a specific code to POST /api/discounts/validate (server-side).
 *
 * Currently no automatic site-wide promos (Winter pair sale ended).
 */
export async function GET() {
  try {
    return NextResponse.json({});
  } catch (err) {
    console.error("Failed to load public promo metadata:", err);
    return NextResponse.json(
      { error: "Could not load promo metadata." },
      { status: 500 }
    );
  }
}
