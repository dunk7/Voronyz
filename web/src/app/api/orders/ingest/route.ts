import { NextRequest, NextResponse } from "next/server";
import {
  attachMarketplaceLabelIfNeeded,
  isOrderIngestConfigured,
  upsertMarketplaceOrder,
  validateMarketplaceIngestPayload,
  verifyOrderIngestAuth,
} from "@/lib/marketplaceOrders";

export const runtime = "nodejs";

/**
 * POST /api/orders/ingest
 *
 * Authenticated marketplace order intake for Etsy/eBay/Amazon/TikTok/etc.
 * connectors (webhook or scheduled poll). Auth:
 *   Authorization: Bearer <ORDER_INGEST_SECRET>
 *   or X-Voronyz-Ingest-Signature: <hmac-sha256 hex of raw body>
 *
 * Returns 503 when ORDER_INGEST_SECRET is unset.
 */
export async function POST(request: NextRequest) {
  if (!isOrderIngestConfigured()) {
    return NextResponse.json(
      { error: "Order ingest is not configured (ORDER_INGEST_SECRET unset)." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  if (!verifyOrderIngestAuth(request.headers, rawBody)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const validated = validateMarketplaceIngestPayload(body);
  if (!validated.ok) {
    return NextResponse.json(
      { error: "Validation failed", errors: validated.errors },
      { status: 400 }
    );
  }

  try {
    const result = await upsertMarketplaceOrder(validated.data);
    const labelUrl = await attachMarketplaceLabelIfNeeded(
      result.orderId,
      validated.data
    );
    return NextResponse.json(
      {
        ok: true,
        created: result.created,
        order: {
          id: result.orderId,
          source: result.source,
          externalOrderId: result.externalOrderId,
          status: result.status,
          totalCents: result.totalCents,
          labelUrl: labelUrl ?? validated.data.labelUrl,
          trackingNumber: validated.data.trackingNumber,
          shipByDate: validated.data.shipByDate,
          externalOrderUrl: validated.data.externalOrderUrl,
        },
      },
      { status: result.created ? 201 : 200 }
    );
  } catch (error) {
    console.error("[orders/ingest] upsert failed", error);
    return NextResponse.json(
      { error: "Failed to upsert marketplace order" },
      { status: 500 }
    );
  }
}
