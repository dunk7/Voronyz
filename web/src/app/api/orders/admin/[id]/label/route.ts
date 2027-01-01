import { NextRequest, NextResponse } from "next/server";
import { readOrderLabelPdf } from "@/lib/marketplaceOrders";
import { parseOrderMetadata } from "@/lib/orderTypes";
import { prisma } from "@/lib/prisma";
import {
  isOrdersAdminAuthenticated,
  isOrdersAdminConfigured,
  unauthorizedOrdersResponse,
} from "@/lib/ordersAdmin";

export const runtime = "nodejs";

/**
 * GET /api/orders/admin/[id]/label
 *
 * Download / open the shipping label attached to an order (admin cookie).
 * Serves a Blob-stored PDF/PNG when present; otherwise redirects to labelUrl.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isOrdersAdminConfigured()) {
    return NextResponse.json(
      { error: "Orders admin is not configured on the server." },
      { status: 503 }
    );
  }

  if (!isOrdersAdminAuthenticated(request)) {
    return unauthorizedOrdersResponse();
  }

  const { id } = await params;
  const stored = await readOrderLabelPdf(id);
  if (stored) {
    return new NextResponse(new Uint8Array(stored.body), {
      status: 200,
      headers: {
        "Content-Type": stored.contentType,
        "Content-Disposition": `inline; filename="voronyz-label-${id}.${
          stored.contentType.includes("png") ? "png" : "pdf"
        }"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const { labelUrl } = parseOrderMetadata(order.metadata);
  if (labelUrl && /^https?:\/\//i.test(labelUrl)) {
    return NextResponse.redirect(labelUrl, 302);
  }
  if (labelUrl && labelUrl.startsWith("/api/orders/admin/")) {
    return NextResponse.json(
      { error: "Shipping label file is missing" },
      { status: 404 }
    );
  }

  return NextResponse.json(
    { error: "No shipping label attached to this order" },
    { status: 404 }
  );
}
