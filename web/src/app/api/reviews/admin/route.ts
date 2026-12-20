import { NextRequest, NextResponse } from "next/server";
import { listReviewsForAdmin } from "@/lib/reviews";
import { ensureReviewTable } from "@/lib/ensureReviewTable";
import {
  isOrdersAdminAuthenticated,
  isOrdersAdminConfigured,
  unauthorizedOrdersResponse,
} from "@/lib/ordersAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isOrdersAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin is not configured on the server." },
      { status: 503 },
    );
  }

  if (!isOrdersAdminAuthenticated(request)) {
    return unauthorizedOrdersResponse();
  }

  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  try {
    await ensureReviewTable();
    const reviews = await listReviewsForAdmin(200);
    const pendingCount = reviews.filter((r) => r.status === "pending").length;
    return NextResponse.json({ reviews, pendingCount });
  } catch (err) {
    console.error("Failed to list reviews:", err);
    return NextResponse.json({ error: "Failed to load reviews." }, { status: 500 });
  }
}
