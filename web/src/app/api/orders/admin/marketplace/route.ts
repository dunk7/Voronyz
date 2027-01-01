import { NextRequest, NextResponse } from "next/server";
import { getProductThumbnail } from "@/lib/productImages";
import { toAdminOrder, type OrderLineItem } from "@/lib/orderTypes";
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

function withImages(order: ReturnType<typeof toAdminOrder>) {
  return {
    ...order,
    lineItems: order.lineItems.map(enrichLineItemImage),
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
        order: withImages(toAdminOrder(order)),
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
