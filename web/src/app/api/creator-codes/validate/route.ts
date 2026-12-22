import { NextRequest, NextResponse } from "next/server";
import {
  CREATOR_DEPOSIT_CENTS,
  findCreatorCodeByCode,
  looksLikeCreatorCode,
} from "@/lib/creatorCodes";

export const dynamic = "force-dynamic";

/** Public check for a single creator code (does not list unused codes). */
export async function POST(request: NextRequest) {
  let body: { code?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const raw = typeof body.code === "string" ? body.code : "";
  if (!looksLikeCreatorCode(raw)) {
    return NextResponse.json({
      valid: false,
      error: "Not a creator code.",
    });
  }

  try {
    const row = await findCreatorCodeByCode(raw);
    if (!row) {
      return NextResponse.json({ valid: false, error: "Unknown creator code." });
    }
    if (row.usedAt) {
      return NextResponse.json({
        valid: false,
        error: "This creator code has already been used.",
      });
    }
    return NextResponse.json({
      valid: true,
      code: row.code,
      creatorName: row.creatorName,
      depositCents: CREATOR_DEPOSIT_CENTS,
      message:
        "Creator code: $10 refundable deposit on one pair of Recovery Air Slides. Cannot combine with other codes.",
    });
  } catch (err) {
    console.error("Creator code validate failed:", err);
    return NextResponse.json(
      { valid: false, error: "Could not validate creator code." },
      { status: 500 }
    );
  }
}
