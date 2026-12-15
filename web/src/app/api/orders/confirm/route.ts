import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { notifyPaidOrder } from "@/lib/adminNotifyEmail";
import { attachCreatorCodeOrder } from "@/lib/creatorCodes";
import { preferNonEmptyShipping, parseOrderMetadata } from "@/lib/orderTypes";
import { shippingFromStripeSession } from "@/lib/stripeShipping";
import { paidStatusForCart, resolveIsPreOrder } from "@/lib/preorder";
import { notifyTrybePaidOrder } from "@/lib/trybeOrders";
import { notifyPurchaseAnalytics } from "@/lib/analytics";
import {
  buildShippingInsuranceLineItem,
  isShippingInsuranceRequested,
  SHIPPING_INSURANCE_PRODUCT_NAME,
} from "@/lib/shippingInsurance";
import {
  INTERNATIONAL_SHIPPING_PRODUCT_NAME,
  shippingFromStripeMetadata,
} from "@/lib/shippingAddress";

type CheckoutSession = {
  id: string;
  payment_status: string;
  amount_subtotal: number | null;
  amount_total: number | null;
  currency: string | null;
  total_details?: {
    amount_tax?: number | null;
    amount_shipping?: number | null;
  } | null;
  customer_details: { 
    email?: string;
    name?: string;
    phone?: string;
    address?: {
      line1: string;
      line2?: string;
      city: string;
      state: string;
      postal_code: string;
      country: string;
    };
  } | null;
  shipping_details: {
    name: string;
    address: {
      line1: string;
      line2?: string;
      city: string;
      state: string;
      postal_code: string;
      country: string;
    };
  } | null;
  line_items: {
    data: Array<{
      description: string;
      amount_total: number;
      quantity: number;
    }>;
  } | null;
  payment_intent?: string | { id?: string; status?: string };
  status?: string | null;
  metadata: Record<string, string> | null;
};

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-08-27.basil",
    })
  : null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export async function POST(request: NextRequest) {
  let sessionId: string | undefined;
  try {
    const body = await request.json();
    sessionId = body.sessionId;

    if (!stripe) {
      console.error("Order confirmation failed: STRIPE_SECRET_KEY is not configured");
      return NextResponse.json(
        { success: false, error: "Payment processing is not configured. Please contact support." },
        { status: 503 }
      );
    }

    if (!sessionId) {
      console.error("Order confirm: No session ID provided");
      return NextResponse.json({ error: "Session ID required" }, { status: 400 });
    }

    console.log(`Order confirm: Retrieving session ${sessionId}`);

    const sessionResponse = await stripe.checkout.sessions.retrieve(sessionId, {
      // NOTE: `shipping_details` is NOT expandable; including it can cause Stripe to error.
      expand: ["line_items", "payment_intent"],
    });

    const actualSession = sessionResponse as unknown as CheckoutSession;

    const paymentIntent =
      typeof actualSession.payment_intent === "object" && actualSession.payment_intent
        ? actualSession.payment_intent
        : null;
    const isAchCheckout =
      actualSession.metadata?.paymentMethod === "ach" ||
      paymentIntent?.status === "processing";
    // ACH Direct Debit is delayed: Checkout completes with payment_status unpaid /
    // PaymentIntent processing. Accept that as an initiated order so success UX works.
    const isAchProcessing =
      isAchCheckout &&
      actualSession.status === "complete" &&
      actualSession.payment_status !== "paid" &&
      (paymentIntent?.status === "processing" ||
        actualSession.payment_status === "unpaid");

    if (actualSession.payment_status !== "paid" && !isAchProcessing) {
      console.warn(`Order confirm: Payment not completed for session ${sessionId}, status: ${actualSession.payment_status}`);
      // Treat as a transient/pending state: the UI can poll this endpoint until paid.
      return NextResponse.json(
        {
          success: false,
          pending: true,
          error: "Payment not completed",
          paymentStatus: actualSession.payment_status,
          sessionId,
        },
        { status: 202 }
      );
    }

    console.log(`Order confirm: Payment confirmed for session ${sessionId}`);

    const subtotalCents = actualSession.amount_subtotal || 0;
    const totalCents = actualSession.amount_total || 0;
    const taxCents = (actualSession.total_details?.amount_tax ?? 0);
    const shippingCents = (actualSession.total_details?.amount_shipping ?? 0);
    const currency = actualSession.currency || 'usd';
    
    // Extract customer information
    const customerName = actualSession.shipping_details?.name ||
                        shippingFromStripeMetadata(actualSession.metadata)?.name || 
                        actualSession.customer_details?.name || 
                        actualSession.customer_details?.email?.split('@')[0] || 
                        null;
    const customerEmail = actualSession.customer_details?.email || null;
    const customerPhone = actualSession.customer_details?.phone || null;
    
    // Extract shipping information
    const stripeShipping = actualSession.shipping_details ? {
      name: actualSession.shipping_details.name,
      address: {
        line1: actualSession.shipping_details.address.line1,
        line2: actualSession.shipping_details.address.line2 || null,
        city: actualSession.shipping_details.address.city,
        state: actualSession.shipping_details.address.state,
        postal_code: actualSession.shipping_details.address.postal_code,
        country: actualSession.shipping_details.address.country,
      },
    } : null;
    // Verified cart address is stored in metadata (Checkout no longer collects shipping itself).
    const shipping = stripeShipping ?? shippingFromStripeMetadata(actualSession.metadata);

    // Extract billing information (if different from shipping)
    const billing = actualSession.customer_details?.address ? {
      name: actualSession.customer_details.name || actualSession.shipping_details?.name || null,
      address: {
        line1: actualSession.customer_details.address.line1,
        line2: actualSession.customer_details.address.line2 || null,
        city: actualSession.customer_details.address.city,
        state: actualSession.customer_details.address.state,
        postal_code: actualSession.customer_details.address.postal_code,
        country: actualSession.customer_details.address.country,
      },
    } : null;

    // Parse cart items from metadata to get full product details
    let cartItems: Array<{
      variantId?: string;
      productName?: string;
      variantName?: string;
      size?: string;
      gender?: string;
      color?: string;
      secondaryColor?: string;
      quantity: number;
      priceCents: number;
      image?: string;
      productSlug?: string;
      studentName?: string;
      isPreOrder?: boolean;
    }> = [];
    
    try {
      if (actualSession.metadata?.cartItems) {
        cartItems = JSON.parse(actualSession.metadata.cartItems);
      }
    } catch (parseError) {
      console.error("Failed to parse cartItems from metadata:", parseError);
    }

    // Combine cart items with Stripe line items for complete information
    const stripeLineItems = actualSession.line_items?.data || [];
    const lineItems = cartItems.length > 0 
      ? cartItems.map((cartItem, index) => {
          const stripeItem = stripeLineItems[index];
          const isPreOrder = resolveIsPreOrder({
            isPreOrder: cartItem.isPreOrder,
            productSlug: cartItem.productSlug,
          });
          return {
            name: cartItem.productName || stripeItem?.description || 'Unknown Product',
            variantId: cartItem.variantId,
            variantName: cartItem.variantName || cartItem.color,
            productName: cartItem.productName,
            productSlug: cartItem.productSlug,
            size: cartItem.size,
            gender: cartItem.gender, // men, women, kids
            baseColor: cartItem.color, // primary/base color
            secondaryColor: cartItem.secondaryColor,
            quantity: cartItem.quantity,
            amount: cartItem.priceCents || stripeItem?.amount_total || 0,
            image: cartItem.image,
            studentName: cartItem.studentName,
            isPreOrder,
          };
        })
      : stripeLineItems.map(item => ({
          name: item.description || 'Unknown Product',
          quantity: item.quantity,
          amount: item.amount_total,
          isPreOrder: Boolean(
            item.description?.toLowerCase().startsWith("pre-order")
          ),
        }));

    const shippingInsurance = isShippingInsuranceRequested(
      actualSession.metadata?.shippingInsurance
    );
    const shippingInsuranceQuantity = Number(
      actualSession.metadata?.shippingInsuranceQuantity || 0
    );
    const shippingInsuranceCents = Number(
      actualSession.metadata?.shippingInsuranceCents || 0
    );
    if (
      shippingInsurance &&
      shippingInsuranceQuantity > 0 &&
      cartItems.length > 0 &&
      !lineItems.some((item) => item.name === SHIPPING_INSURANCE_PRODUCT_NAME)
    ) {
      const insuranceLine = buildShippingInsuranceLineItem(shippingInsuranceQuantity);
      lineItems.push({
        name: insuranceLine.name,
        quantity: insuranceLine.quantity,
        amount: insuranceLine.unitCents,
        isPreOrder: false,
      });
    }

    const internationalShippingCents = Number(
      actualSession.metadata?.internationalShippingCents || 0
    );
    if (
      internationalShippingCents > 0 &&
      !lineItems.some((item) => item.name === INTERNATIONAL_SHIPPING_PRODUCT_NAME)
    ) {
      lineItems.push({
        name: INTERNATIONAL_SHIPPING_PRODUCT_NAME,
        quantity: 1,
        amount: internationalShippingCents,
        isPreOrder: false,
      });
    }

    const hasPreOrder =
      actualSession.metadata?.hasPreOrder === "true" ||
      lineItems.some((item) => Boolean((item as { isPreOrder?: boolean }).isPreOrder));
    const orderStatus = paidStatusForCart(
      cartItems.length > 0
        ? cartItems
        : lineItems.map((item) => ({
            isPreOrder: (item as { isPreOrder?: boolean }).isPreOrder,
            productSlug: (item as { productSlug?: string }).productSlug,
          }))
    );
    // Generate order number (human-readable format: VOR-YYYYMMDD-XXXXX)
    // Use timestamp + random string to minimize collisions
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const timeStr = now.getTime().toString().slice(-6); // Last 6 digits of timestamp
    const randomStr = Math.random().toString(36).substring(2, 5).toUpperCase();
    const orderNumber = `VOR-${dateStr}-${timeStr}${randomStr}`;

    // Upsert order in DB (webhook might have already created it)
    // This handles the race condition between webhook and frontend confirmation
    console.log(`Order confirm: Upserting order for session ${actualSession.id}`);
    
    let order;
    try {
      // Check if order already exists to preserve order number
      const existingOrder = await prisma.order.findUnique({
        where: { stripeId: actualSession.id },
      });
      
      const existingMetadata: Prisma.JsonObject =
        existingOrder?.metadata && isRecord(existingOrder.metadata)
          ? (existingOrder.metadata as Prisma.JsonObject)
          : {};
      const existingOrderNumber = typeof existingMetadata.orderNumber === "string" ? existingMetadata.orderNumber : undefined;
      const finalOrderNumber = existingOrderNumber || orderNumber;

      // Merge to avoid losing fields written by the webhook (tax, shippingCost, etc.)
      const mergedMetadata: Prisma.InputJsonObject = {
        ...existingMetadata,
        orderNumber: finalOrderNumber,
        lineItems,
        hasPreOrder,
        shippingInsurance,
        shippingInsuranceCents,
        shippingInsuranceQuantity,
        shipping,
        billing,
        customer: {
          name: customerName,
          email: customerEmail,
          phone: customerPhone,
        },
        paymentStatus: actualSession.payment_status,
        paymentMethod:
          actualSession.metadata?.paymentMethod ||
          (isAchProcessing ? "ach" : existingMetadata.paymentMethod) ||
          null,
        paymentIntentId:
          typeof actualSession.payment_intent === "string"
            ? actualSession.payment_intent
            : (actualSession.payment_intent as { id?: string })?.id || null,
        discountCode: actualSession.metadata?.discountCode || null,
        ...(actualSession.metadata?.creatorCode && {
          creatorCode: actualSession.metadata.creatorCode,
          creatorName: actualSession.metadata.creatorName || null,
          creatorDeposit: actualSession.metadata.creatorDeposit === "true",
        }),
        ...(actualSession.metadata?.trybeVid && {
          trybeVid: actualSession.metadata.trybeVid,
        }),
        ...(actualSession.metadata?.trybeClick && {
          trybeClick: actualSession.metadata.trybeClick,
        }),
        ...(actualSession.metadata?.analyticsVisitorId && {
          analyticsVisitorId: actualSession.metadata.analyticsVisitorId,
        }),
        ...(actualSession.metadata?.analyticsSessionId && {
          analyticsSessionId: actualSession.metadata.analyticsSessionId,
        }),
        ...(actualSession.metadata?.analyticsSource && {
          analyticsSource: actualSession.metadata.analyticsSource,
        }),
        tax: {
          amountCents: taxCents,
          currency,
        },
        shippingCost: {
          amountCents: shippingCents,
          currency,
        },
        createdAt: existingOrder?.createdAt.toISOString() || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      order = await prisma.order.upsert({
        where: { stripeId: actualSession.id },
        update: {
          ...(existingOrder?.status === "completed" ? {} : { status: orderStatus }),
          currency,
          subtotalCents,
          totalCents,
          metadata: mergedMetadata,
        },
        create: {
          stripeId: actualSession.id,
          status: orderStatus,
          currency,
          subtotalCents,
          totalCents,
          metadata: mergedMetadata,
        },
      });
      console.log(`✅ Order confirm: Order ${order.id} created/updated successfully`);

      if (actualSession.metadata?.creatorCode) {
        await attachCreatorCodeOrder({
          code: actualSession.metadata.creatorCode,
          orderId: order.id,
          reservedStripeId: actualSession.id,
        });
      }

      notifyPaidOrder(order.id);
      const parsed = parseOrderMetadata(order.metadata);
      const trybeVid =
        actualSession.metadata?.trybeVid ||
        actualSession.metadata?.trybeClick ||
        null;
      notifyTrybePaidOrder({
        orderId: order.id,
        totalCents,
        currency,
        vid: trybeVid,
        email: parsed.customer?.email,
        orderTime: order.createdAt,
        items: parsed.lineItems.map((item) => ({
          productSlug: item.productSlug,
          productName: item.productName || item.name,
          name: item.name,
          quantity: item.quantity,
          amountCents: item.amount,
        })),
      });
      notifyPurchaseAnalytics({
        orderId: order.id,
        totalCents,
        visitorId: actualSession.metadata?.analyticsVisitorId || null,
        sessionId: actualSession.metadata?.analyticsSessionId || null,
        source: actualSession.metadata?.analyticsSource || null,
        productSlug: parsed.lineItems[0]?.productSlug || null,
      });
    } catch (dbError) {
      console.error(`❌ Order confirm: Database error for session ${actualSession.id}:`, dbError);
      // If database fails, try to at least return the session data
      // This way the user sees their order even if DB write fails
      return NextResponse.json({
        success: true,
        dbSaved: false,
        order: {
          id: `temp-${actualSession.id}`,
          stripeId: actualSession.id,
          orderNumber,
          total: totalCents,
          subtotal: subtotalCents,
          currency,
          lineItems,
          shipping,
          email: customerEmail,
        },
        warning: "Order confirmed but database update may have failed. Please contact support with your order ID.",
      });
    }

    // Optional: Clear cart for user (if session-based or auth)

    return NextResponse.json({
      success: true,
      dbSaved: true,
      paymentStatus: actualSession.payment_status,
      paymentMethod:
        actualSession.metadata?.paymentMethod ||
        (isAchProcessing ? "ach" : null),
      order: {
        id: order.id,
        stripeId: order.stripeId,
        orderNumber: (order.metadata && isRecord(order.metadata) && typeof order.metadata.orderNumber === "string")
          ? (order.metadata.orderNumber as string)
          : undefined,
        total: totalCents,
        subtotal: subtotalCents,
        currency,
        lineItems,
        shipping,
        email: customerEmail,
      },
    });
  } catch (error) {
    console.error(`❌ Order confirm error for session ${sessionId}:`, error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    
    // If we have a sessionId and the error might be due to order already existing,
    // try to retrieve the existing order and return it
    if (sessionId && stripe) {
      try {
        console.log(`Order confirm: Attempting to retrieve existing order for session ${sessionId}`);
        const existingOrder = await prisma.order.findUnique({
          where: { stripeId: sessionId },
        });
        if (existingOrder) {
          console.log(`Order confirm: Found existing order ${existingOrder.id}`);
          const sessionResponse = await stripe.checkout.sessions.retrieve(sessionId, {
            expand: ["line_items", "payment_intent"],
          });
          const actualSession = sessionResponse as unknown as CheckoutSession;
          // Parse metadata from existing order
          const existingMetadata = existingOrder.metadata && isRecord(existingOrder.metadata)
            ? (existingOrder.metadata as Record<string, unknown>)
            : {};
          
          const existingLineItems = Array.isArray(existingMetadata.lineItems) 
            ? existingMetadata.lineItems 
            : actualSession.line_items?.data.map(item => ({
                name: item.description,
                amount: item.amount_total,
                quantity: item.quantity,
              })) || [];
          
          const existingShipping = existingMetadata.shipping || shippingFromStripeMetadata(actualSession.metadata) || (actualSession.shipping_details ? {
            name: actualSession.shipping_details.name,
            address: {
              line1: actualSession.shipping_details.address.line1,
              line2: actualSession.shipping_details.address.line2 || null,
              city: actualSession.shipping_details.address.city,
              state: actualSession.shipping_details.address.state,
              postal_code: actualSession.shipping_details.address.postal_code,
              country: actualSession.shipping_details.address.country,
            },
          } : null);
          
          const existingCustomer = existingMetadata.customer || {
            email: actualSession.customer_details?.email || null,
            name: actualSession.shipping_details?.name || actualSession.customer_details?.name || null,
            phone: actualSession.customer_details?.phone || null,
          };
          
          return NextResponse.json({
            success: true,
            dbSaved: true,
            order: {
              id: existingOrder.id,
              stripeId: existingOrder.stripeId,
              orderNumber: existingMetadata.orderNumber || null,
              total: existingOrder.totalCents,
              subtotal: existingOrder.subtotalCents,
              currency: existingOrder.currency || 'usd',
              lineItems: existingLineItems,
              shipping: existingShipping,
              customer: existingCustomer,
            },
          });
        } else {
          console.log(`Order confirm: No existing order found for session ${sessionId}`);
        }
      } catch (retrieveError) {
        console.error("Order confirm: Failed to retrieve existing order:", retrieveError);
      }
    }
    
    // Return a more helpful error message
    return NextResponse.json({ 
      success: false,
      error: "Failed to confirm order",
      details: errorMessage,
      sessionId: sessionId || undefined,
    }, { status: 500 });
  }
}
