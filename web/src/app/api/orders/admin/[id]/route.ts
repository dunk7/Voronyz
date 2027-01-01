import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getProductThumbnail } from "@/lib/productImages";
import { toAdminOrder, type OrderLineItem } from "@/lib/orderTypes";
import { ALLOWED_ORDER_STATUS_FROM } from "@/lib/ordersAdminList";
import { storeOrderLabelPdf } from "@/lib/marketplaceOrders";
import {
  isOrdersAdminAuthenticated,
  isOrdersAdminConfigured,
  unauthorizedOrdersResponse,
} from "@/lib/ordersAdmin";

const MAX_ADMIN_NOTES_LENGTH = 4000;

function enrichLineItemImage(item: OrderLineItem): OrderLineItem {
  if (item.image) return item;
  return {
    ...item,
    image: getProductThumbnail({ slug: item.productSlug }),
  };
}

function withImages(order: ReturnType<typeof toAdminOrder>) {
  return {
    ...order,
    lineItems: order.lineItems.map(enrichLineItemImage),
  };
}

export async function PATCH(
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

  let body: {
    status?: string;
    adminNotes?: string;
    trackingNumber?: string | null;
    labelUrl?: string | null;
    labelPdfBase64?: string | null;
    shipByDate?: string | null;
    externalOrderUrl?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const hasStatus = typeof body.status === "string";
  const hasNotes = typeof body.adminNotes === "string";
  const hasTracking = body.trackingNumber !== undefined;
  const hasLabelUrl = body.labelUrl !== undefined;
  const hasLabelPdf = typeof body.labelPdfBase64 === "string" && body.labelPdfBase64;
  const hasShipBy = body.shipByDate !== undefined;
  const hasExternalUrl = body.externalOrderUrl !== undefined;

  if (
    !hasStatus &&
    !hasNotes &&
    !hasTracking &&
    !hasLabelUrl &&
    !hasLabelPdf &&
    !hasShipBy &&
    !hasExternalUrl
  ) {
    return NextResponse.json(
      {
        error:
          'Provide "status", "adminNotes", "trackingNumber", "labelUrl", "labelPdfBase64", "shipByDate", and/or "externalOrderUrl"',
      },
      { status: 400 }
    );
  }

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const existingMetadata =
    order.metadata && typeof order.metadata === "object" && !Array.isArray(order.metadata)
      ? { ...(order.metadata as Record<string, unknown>) }
      : {};

  let nextStatus = order.status;
  let metadataUpdate = existingMetadata;

  if (hasStatus) {
    const newStatus = body.status!.trim();
    if (!(newStatus in ALLOWED_ORDER_STATUS_FROM)) {
      return NextResponse.json(
        { error: 'Status must be "completed", "paid", or "preorder"' },
        { status: 400 }
      );
    }

    const allowedCurrent = ALLOWED_ORDER_STATUS_FROM[newStatus];
    if (!allowedCurrent.includes(order.status)) {
      return NextResponse.json(
        {
          error: `Only ${allowedCurrent.join(" or ")} orders can be marked as ${newStatus}`,
        },
        { status: 400 }
      );
    }

    nextStatus = newStatus;
    metadataUpdate =
      newStatus === "completed"
        ? { ...metadataUpdate, completedAt: new Date().toISOString() }
        : { ...metadataUpdate, completedAt: null };
  }

  if (hasNotes) {
    if (body.adminNotes!.length > MAX_ADMIN_NOTES_LENGTH) {
      return NextResponse.json(
        { error: `Notes must be ${MAX_ADMIN_NOTES_LENGTH} characters or fewer` },
        { status: 400 }
      );
    }
    const trimmed = body.adminNotes!.trim();
    metadataUpdate = {
      ...metadataUpdate,
      adminNotes: trimmed || null,
    };
  }

  if (hasTracking) {
    const tracking =
      typeof body.trackingNumber === "string" ? body.trackingNumber.trim() : "";
    metadataUpdate = {
      ...metadataUpdate,
      trackingNumber: tracking || null,
    };
  }

  if (hasLabelUrl) {
    const labelUrl =
      typeof body.labelUrl === "string" ? body.labelUrl.trim() : "";
    if (labelUrl && !/^https?:\/\//i.test(labelUrl) && !labelUrl.startsWith("/")) {
      return NextResponse.json(
        { error: "labelUrl must be an http(s) URL or site path" },
        { status: 400 }
      );
    }
    metadataUpdate = {
      ...metadataUpdate,
      labelUrl: labelUrl || null,
    };
  }

  if (hasShipBy) {
    const shipBy =
      typeof body.shipByDate === "string" ? body.shipByDate.trim() : "";
    if (shipBy && Number.isNaN(new Date(shipBy).getTime())) {
      return NextResponse.json(
        { error: "shipByDate must be a valid date" },
        { status: 400 }
      );
    }
    metadataUpdate = {
      ...metadataUpdate,
      shipByDate: shipBy || null,
    };
  }

  if (hasExternalUrl) {
    const url =
      typeof body.externalOrderUrl === "string"
        ? body.externalOrderUrl.trim()
        : "";
    if (url && !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { error: "externalOrderUrl must be an http(s) URL" },
        { status: 400 }
      );
    }
    metadataUpdate = {
      ...metadataUpdate,
      externalOrderUrl: url || null,
    };
  }

  if (hasLabelPdf) {
    try {
      const labelUrl = await storeOrderLabelPdf(id, body.labelPdfBase64!);
      metadataUpdate = { ...metadataUpdate, labelUrl };
    } catch (error) {
      console.error("[orders/admin] label upload failed", error);
      return NextResponse.json(
        { error: "Failed to store shipping label" },
        { status: 500 }
      );
    }
  }

  const updated = await prisma.order.update({
    where: { id },
    data: {
      status: nextStatus,
      metadata: metadataUpdate as Prisma.InputJsonValue,
    },
  });

  return NextResponse.json({ order: withImages(toAdminOrder(updated)) });
}
