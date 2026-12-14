import { NextRequest, NextResponse } from "next/server";
import { getProductThumbnail } from "@/lib/productImages";
import { parseOrderMetadata, type AdminOrder, type OrderLineItem } from "@/lib/orderTypes";
import {
  upsertMarketplaceOrder,
  validateMarketplaceManualForm,
  type MarketplaceManualFormInput,
} from "@/lib/marketplaceOrders";
import {
  isOrdersAdminAuthenticated,
  isOrdersAdminConfigured,
  unauthorizedOrdersResponse,
} from "@/lib/ordersAdmin";
import { prisma } from "@/lib/prisma";

function enrichLineItemImage(item: OrderLineItem): OrderLineItem {
  if (item.image) return item;
  return {
    ...item,
    image: getProductThumbnail({ slug: item.productSlug }),
  };
}

function toAdminOrder(order: {
  id: string;
  status: string;
  currency: string;
  subtotalCents: number;
  totalCents: number;
  createdAt: Date;
  updatedAt: Date;
  metadata: unknown;
}): AdminOrder {
  const parsed = parseOrderMetadata(order.metadata);
  return {
    id: order.id,
    status: order.status,
    currency: order.currency,
    subtotalCents: order.subtotalCents,
    totalCents: order.totalCents,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    orderNumber: parsed.orderNumber,
    customer: parsed.customer,
    shipping: parsed.shipping,
    lineItems: parsed.lineItems.map(enrichLineItemImage),
    paymentMethod: parsed.paymentMethod,
    discountCode: parsed.discountCode,
    creatorCode: parsed.creatorCode,
    creatorName: parsed.creatorName,
    hasPreOrder: parsed.hasPreOrder,
    adminNotes: parsed.adminNotes,
    source: parsed.source,
    externalOrderId: parsed.externalOrderId,
    amountPaidCents: parsed.amountPaidCents ?? order.totalCents,
    marketplaceFeeCents: parsed.marketplaceFeeCents,
    netCents: parsed.netCents,
  };
}

/**
 * POST /api/orders/admin/marketplace
 * Manual marketplace order entry from /orders (admin cookie auth).
 */
export async function POST(request: NextRequest) {
  if (!isOrdersAdminConfigured()) {
    return NextResponse.json(
      { error: "Orders admin is not configured on the server." },
      { status: 503 }
    );
  }

  if (!isOrdersAdminAuthenticated(request)) {
    return unauthorizedOrdersResponse();
  }

  let body: MarketplaceManualFormInput;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const validated = validateMarketplaceManualForm(body);
  if (!validated.ok) {
    return NextResponse.json(
      { error: "Validation failed", errors: validated.errors },
      { status: 400 }
    );
  }

  try {
    const result = await upsertMarketplaceOrder(validated.data);
    const order = await prisma.order.findUnique({ where: { id: result.orderId } });
    if (!order) {
      return NextResponse.json(
        { error: "Order was created but could not be reloaded" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        created: result.created,
        order: toAdminOrder(order),
      },
      { status: result.created ? 201 : 200 }
    );
  } catch (error) {
    console.error("[orders/admin/marketplace] upsert failed", error);
    return NextResponse.json(
      { error: "Failed to save marketplace order" },
      { status: 500 }
    );
  }
}
