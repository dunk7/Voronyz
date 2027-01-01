import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  attachMarketplaceLabelIfNeeded,
  ensureMarketplaceOrderKeyStore,
  isOrderIngestConfigured,
  normalizeMarketplaceSource,
  patchMarketplaceFulfillment,
  upsertMarketplaceOrder,
  validateMarketplaceIngestPayload,
  verifyOrderIngestAuth,
  type MarketplaceFulfillmentPatch,
} from "@/lib/marketplaceOrders";

export const runtime = "nodejs";

/**
 * POST /api/orders/import
 *
 * Preferred marketplace order intake (alias of /api/orders/ingest with the
 * richer ship-by / label / tracking / external URL fields).
 *
 * Auth: Authorization: Bearer <ORDER_INGEST_SECRET>
 *    or X-Voronyz-Ingest-Signature: sha256=<hmac-hex-of-raw-body>
 *
 * Idempotent on (source, externalOrderId).
 *
 * PATCH /api/orders/import
 *
 * Update label, tracking, ship-by, status, or notes on an existing imported
 * order. Identify with { orderId } or { source, externalOrderId }.
 */
export async function POST(request: NextRequest) {
  if (!isOrderIngestConfigured()) {
    return NextResponse.json(
      { error: "Order import is not configured (ORDER_INGEST_SECRET unset)." },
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

  let result;
  try {
    result = await upsertMarketplaceOrder(validated.data);
  } catch (error) {
    console.error("[orders/import] upsert failed", error);
    return NextResponse.json(
      { error: "Failed to upsert marketplace order" },
      { status: 500 }
    );
  }

  let labelUrl: string | null = validated.data.labelUrl ?? null;
  try {
    labelUrl =
      (await attachMarketplaceLabelIfNeeded(result.orderId, validated.data)) ??
      labelUrl;
  } catch (error) {
    console.warn("[orders/import] label attach failed after upsert", error);
  }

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
        labelUrl,
        trackingNumber: validated.data.trackingNumber,
        shipByDate: validated.data.shipByDate,
        externalOrderUrl: validated.data.externalOrderUrl,
      },
    },
    { status: result.created ? 201 : 200 }
  );
}

export async function PATCH(request: NextRequest) {
  if (!isOrderIngestConfigured()) {
    return NextResponse.json(
      { error: "Order import is not configured (ORDER_INGEST_SECRET unset)." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  if (!verifyOrderIngestAuth(request.headers, rawBody)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: MarketplaceFulfillmentPatch;
  try {
    body = rawBody ? (JSON.parse(rawBody) as MarketplaceFulfillmentPatch) : {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const hasUpdate =
    body.status != null ||
    body.trackingNumber !== undefined ||
    body.labelUrl !== undefined ||
    body.labelPdfBase64 != null ||
    body.shipByDate !== undefined ||
    body.notes !== undefined ||
    body.externalOrderUrl !== undefined;

  if (!hasUpdate) {
    return NextResponse.json(
      {
        error:
          "Provide at least one of status, trackingNumber, labelUrl, labelPdfBase64, shipByDate, notes, externalOrderUrl",
      },
      { status: 400 }
    );
  }

  try {
    const result = await patchMarketplaceFulfillment(body);
    return NextResponse.json({ ok: true, order: result });
  } catch (error) {
    const statusCode =
      error &&
      typeof error === "object" &&
      "statusCode" in error &&
      typeof (error as { statusCode: unknown }).statusCode === "number"
        ? (error as { statusCode: number }).statusCode
        : 500;
    const message =
      error instanceof Error ? error.message : "Failed to update order";
    const errors =
      error &&
      typeof error === "object" &&
      "errors" in error
        ? (error as { errors: unknown }).errors
        : undefined;
    console.error("[orders/import] patch failed", error);
    return NextResponse.json(
      { error: message, ...(errors ? { errors } : {}) },
      { status: statusCode }
    );
  }
}

/**
 * DELETE /api/orders/import
 *
 * Remove a marketplace order by { orderId } or { source, externalOrderId }.
 * Intended for automation test cleanup (same bearer secret).
 */
export async function DELETE(request: NextRequest) {
  if (!isOrderIngestConfigured()) {
    return NextResponse.json(
      { error: "Order import is not configured (ORDER_INGEST_SECRET unset)." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  if (!verifyOrderIngestAuth(request.headers, rawBody)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    orderId?: string;
    source?: string;
    externalOrderId?: string;
  };
  try {
    body = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    await ensureMarketplaceOrderKeyStore();
    let orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
    const source =
      typeof body.source === "string"
        ? normalizeMarketplaceSource(body.source)
        : "";
    const externalOrderId =
      typeof body.externalOrderId === "string"
        ? body.externalOrderId.trim()
        : "";

    if (!orderId) {
      if (!source || !externalOrderId) {
        return NextResponse.json(
          { error: "Provide orderId, or source + externalOrderId" },
          { status: 400 }
        );
      }
      const keys = await prisma.$queryRawUnsafe<Array<{ orderId: string }>>(
        `SELECT "orderId" FROM "MarketplaceOrderKey"
         WHERE "source" = $1 AND "externalOrderId" = $2
         LIMIT 1`,
        source,
        externalOrderId
      );
      if (!keys[0]) {
        return NextResponse.json({ error: "Order not found" }, { status: 404 });
      }
      orderId = keys[0].orderId;
    }

    await prisma.$executeRawUnsafe(
      `DELETE FROM "MarketplaceOrderKey" WHERE "orderId" = $1`,
      orderId
    );
    await prisma.order.delete({ where: { id: orderId } }).catch(() => null);

    return NextResponse.json({ ok: true, deleted: orderId });
  } catch (error) {
    console.error("[orders/import] delete failed", error);
    return NextResponse.json(
      { error: "Failed to delete marketplace order" },
      { status: 500 }
    );
  }
}
