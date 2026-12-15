import { NextRequest, NextResponse } from "next/server";
import {
  isOrdersAdminAuthenticated,
  isOrdersAdminConfigured,
  unauthorizedOrdersResponse,
} from "@/lib/ordersAdmin";
import { getAnalyticsSummary, parseAnalyticsRange } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isOrdersAdminConfigured()) {
    return NextResponse.json(
      { error: "Orders admin is not configured on the server." },
      { status: 503 }
    );
  }

  if (!isOrdersAdminAuthenticated(request)) {
    return unauthorizedOrdersResponse();
  }

  try {
    const range = parseAnalyticsRange(
      request.nextUrl.searchParams.get("range")
    );
    const summary = await getAnalyticsSummary(range);
    return NextResponse.json(summary);
  } catch (err) {
    console.error("Failed to load analytics summary:", err);
    return NextResponse.json(
      { error: "Could not load analytics." },
      { status: 500 }
    );
  }
}
