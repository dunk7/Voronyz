import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import Stripe from "stripe";
import { notifyPaidOrder } from "@/lib/adminNotifyEmail";
import {
  attachCreatorCodeOrder,
  releaseCreatorCodeReservation,
} from "@/lib/creatorCodes";
import { prisma } from "@/lib/prisma";
import { paidStatusForCart, resolveIsPreOrder } from "@/lib/preorder";
import {
  buildShippingInsuranceLineItem,
  isShippingInsuranceRequested,
  SHIPPING_INSURANCE_PRODUCT_NAME,
} from "@/lib/shippingInsurance";
import {
  INTERNATIONAL_SHIPPING_PRODUCT_NAME,
  shippingFromStripeMetadata,
} from "@/lib/shippingAddress";
import { notifyTrybePaidOrder } from "@/lib/trybeOrders";
import { notifyPurchaseAnalytics } from "@/lib/analytics";
import { isRecord, parseOrderMetadata } from "@/lib/orderTypes";

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-08-27.basil",
    })
  : null;

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const headersList = await headers();
    const sig = headersList.get("stripe-signature");

    let event: Stripe.Event;

    if (!stripe) {
      console.error("Webhook failed: STRIPE_SECRET_KEY is not configured");
      return NextResponse.json(
        { error: "Payment processing is not configured" },
        { status: 503 }
      );
    }

    if (!endpointSecret) {
      console.error("Webhook misconfigured: missing STRIPE_WEBHOOK_SECRET");
      // 500 so this is loud in logs/monitoring; Stripe will retry until fixed.
      return NextResponse.json(
        { error: "Webhook not configured" },
        { status: 500 }
      );
    }

    if (!sig) {
      console.error("Webhook error: missing stripe-signature header");
      return NextResponse.json({ error: "Missing signature" }, { status: 400 });
    }

    try {
      event = stripe.webhooks.constructEvent(body, sig, endpointSecret);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      console.error(`Webhook signature verification failed.`, errorMessage);
      return NextResponse.json({ error: "Webhook error" }, { status: 400 });
    }

    // Handle the event
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;
        try {
          await handleCheckoutCompleted(stripe, session);
        } catch (error) {
          // Log error and return 500 so Stripe retries
          console.error(`❌ Error processing ${event.type} for ${session.id}:`, error);
          // Return 500 to trigger Stripe retries - this ensures orders get saved
          return NextResponse.json({ 
            received: false, 
            error: "Failed to process order",
            sessionId: session.id 
          }, { status: 500 });
        }
        break;
      }
      case "checkout.session.expired": {
        const expiredSession = event.data.object as Stripe.Checkout.Session;
        try {
          await releaseCreatorCodeReservation(expiredSession.id);
        } catch (releaseErr) {
          console.error(
            `Failed to release creator code for expired session ${expiredSession.id}:`,
            releaseErr
          );
        }
        break;
      }
      case "checkout.session.async_payment_failed": {
        const failedSession = event.data.object as Stripe.Checkout.Session;
        console.error(
          `ACH/async payment failed for session ${failedSession.id}`,
          failedSession.payment_status
        );
        try {
          const existing = await prisma.order.findUnique({
            where: { stripeId: failedSession.id },
          });
          if (existing) {
            const meta =
              existing.metadata &&
              typeof existing.metadata === "object" &&
              !Array.isArray(existing.metadata)
                ? (existing.metadata as Record<string, unknown>)
                : {};
            await prisma.order.update({
              where: { stripeId: failedSession.id },
              data: {
                metadata: {
                  ...meta,
                  paymentStatus: failedSession.payment_status,
                  asyncPaymentFailed: true,
                  updatedAt: new Date().toISOString(),
                },
              },
            });
          }
        } catch (updateError) {
          console.error("Failed to mark async payment failure on order:", updateError);
        }
        break;
      }
      case "payment_intent.succeeded":
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.log("PaymentIntent was successful:", paymentIntent.id);
        break;
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}

async function handleCheckoutCompleted(stripeClient: Stripe, session: Stripe.Checkout.Session) {
  try {
    console.log(`Processing checkout.session.completed for session: ${session.id}`);
    
    // Retrieve full session data with expanded fields
    const fullSession = await stripeClient.checkout.sessions.retrieve(session.id, {
      expand: ['line_items', 'payment_intent', 'customer'],
    });

    // Parse cart items from metadata to get full product details
    let cartItems: Array<{
      variantId?: string;
      productName?: string;
      variantName?: string;
      size?: string;
      gender?: string;
      color?: string; // primary/base color
      secondaryColor?: string;
      quantity: number;
      priceCents: number;
      image?: string;
      productSlug?: string;
      studentName?: string;
      isPreOrder?: boolean;
    }> = [];
    
    try {
      if (fullSession.metadata?.cartItems) {
        cartItems = JSON.parse(fullSession.metadata.cartItems);
      }
    } catch (parseError) {
      console.error("Failed to parse cartItems from metadata:", parseError);
    }

    // Get line items from Stripe (fallback if metadata parsing fails)
    const stripeLineItems = fullSession.line_items?.data || [];
    
    // Combine cart items with Stripe line items for complete information
    // If cartItems is empty, fall back to Stripe line items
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
      : stripeLineItems.map((stripeItem) => ({
          name: stripeItem.description || 'Unknown Product',
          quantity: stripeItem.quantity,
          amount: stripeItem.amount_total || 0,
          isPreOrder: Boolean(
            stripeItem.description?.toLowerCase().startsWith("pre-order")
          ),
        }));

    const shippingInsurance = isShippingInsuranceRequested(
      fullSession.metadata?.shippingInsurance
    );
    const shippingInsuranceQuantity = Number(
      fullSession.metadata?.shippingInsuranceQuantity || 0
    );
    const shippingInsuranceCents = Number(
      fullSession.metadata?.shippingInsuranceCents || 0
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
      fullSession.metadata?.internationalShippingCents || 0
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
      fullSession.metadata?.hasPreOrder === "true" ||
      lineItems.some((item) => Boolean((item as { isPreOrder?: boolean }).isPreOrder));
    const orderStatus = paidStatusForCart(
      cartItems.length > 0
        ? cartItems
        : lineItems.map((item) => ({
            isPreOrder: (item as { isPreOrder?: boolean }).isPreOrder,
            productSlug: (item as { productSlug?: string }).productSlug,
          }))
    );
    const shippingDetails = fullSession.collected_information?.shipping_details ?? null;

    // Extract shipping information
    const stripeShipping = shippingDetails ? {
      name: shippingDetails.name,
      address: {
        line1: shippingDetails.address.line1,
        line2: shippingDetails.address.line2 || null,
        city: shippingDetails.address.city,
        state: shippingDetails.address.state,
        postal_code: shippingDetails.address.postal_code,
        country: shippingDetails.address.country,
      },
    } : null;
    // Verified cart address is stored in metadata (Checkout no longer collects shipping itself).
    const shipping = stripeShipping ?? shippingFromStripeMetadata(fullSession.metadata);

    // Extract billing information (if different from shipping)
    const billing = fullSession.customer_details?.address ? {
      name: fullSession.customer_details.name || shippingDetails?.name || null,
      address: {
        line1: fullSession.customer_details.address.line1,
        line2: fullSession.customer_details.address.line2 || null,
        city: fullSession.customer_details.address.city,
        state: fullSession.customer_details.address.state,
        postal_code: fullSession.customer_details.address.postal_code,
        country: fullSession.customer_details.address.country,
      },
    } : null;

    // Extract customer information
    const customerName = shipping?.name || 
                        fullSession.customer_details?.name || 
                        fullSession.customer_details?.email?.split('@')[0] || 
                        null;
    const customerEmail = fullSession.customer_details?.email || null;
    const customerPhone = fullSession.customer_details?.phone || null;

    // Generate order number (human-readable format: VOR-YYYYMMDD-XXXXX)
    // Use timestamp + random string to minimize collisions
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const timeStr = now.getTime().toString().slice(-6); // Last 6 digits of timestamp
    const randomStr = Math.random().toString(36).substring(2, 5).toUpperCase();
    const orderNumber = `VOR-${dateStr}-${timeStr}${randomStr}`;

    // Ensure we have valid amounts
    const totalCents = fullSession.amount_total ?? 0;
    const subtotalCents = fullSession.amount_subtotal ?? 0;
    const taxCents = (fullSession.total_details?.amount_tax ?? 0);
    const shippingCents = (fullSession.total_details?.amount_shipping ?? 0);
    const currency = fullSession.currency || "usd";

    if (totalCents === 0) {
      console.warn(`Session ${session.id} has zero total amount`);
    }

    const existingOrder = await prisma.order.findUnique({
      where: { stripeId: session.id },
    });
    const preserveCompletedStatus = existingOrder?.status === "completed";
    const nextStatus = preserveCompletedStatus ? undefined : orderStatus;

    const existingMeta =
      existingOrder?.metadata &&
      typeof existingOrder.metadata === "object" &&
      !Array.isArray(existingOrder.metadata)
        ? (existingOrder.metadata as Record<string, unknown>)
        : {};
    const preservedOrderNumber =
      typeof existingMeta.orderNumber === "string" && existingMeta.orderNumber
        ? existingMeta.orderNumber
        : orderNumber;

    // Create or update order in database with all information
    const order = await prisma.order.upsert({
      where: { stripeId: session.id },
      update: {
        ...(nextStatus ? { status: nextStatus } : {}),
        totalCents,
        subtotalCents,
        currency,
        metadata: {
          ...existingMeta,
          orderNumber: preservedOrderNumber,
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
          paymentStatus: fullSession.payment_status,
          paymentMethod:
            fullSession.metadata?.paymentMethod ||
            (typeof existingMeta.paymentMethod === "string"
              ? existingMeta.paymentMethod
              : null),
          paymentIntentId: typeof fullSession.payment_intent === 'string' 
            ? fullSession.payment_intent 
            : fullSession.payment_intent?.id || null,
          discountCode: fullSession.metadata?.discountCode || null,
          ...(fullSession.metadata?.creatorCode && {
            creatorCode: fullSession.metadata.creatorCode,
            creatorName: fullSession.metadata.creatorName || null,
            creatorDeposit: fullSession.metadata.creatorDeposit === "true",
          }),
          ...(fullSession.metadata?.trybeVid && {
            trybeVid: fullSession.metadata.trybeVid,
          }),
          ...(fullSession.metadata?.trybeClick && {
            trybeClick: fullSession.metadata.trybeClick,
          }),
          ...(fullSession.metadata?.analyticsVisitorId && {
            analyticsVisitorId: fullSession.metadata.analyticsVisitorId,
          }),
          ...(fullSession.metadata?.analyticsSessionId && {
            analyticsSessionId: fullSession.metadata.analyticsSessionId,
          }),
          ...(fullSession.metadata?.analyticsSource && {
            analyticsSource: fullSession.metadata.analyticsSource,
          }),
          tax: {
            amountCents: taxCents,
            currency,
          },
          shippingCost: {
            amountCents: shippingCents,
            currency,
          },
          createdAt:
            typeof existingMeta.createdAt === "string"
              ? existingMeta.createdAt
              : new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      },
      create: {
        stripeId: session.id,
        status: orderStatus,
        currency,
        totalCents,
        subtotalCents,
        metadata: {
          orderNumber,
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
          paymentStatus: fullSession.payment_status,
          paymentMethod: fullSession.metadata?.paymentMethod || null,
          paymentIntentId: typeof fullSession.payment_intent === 'string' 
            ? fullSession.payment_intent 
            : fullSession.payment_intent?.id || null,
          discountCode: fullSession.metadata?.discountCode || null,
          ...(fullSession.metadata?.creatorCode && {
            creatorCode: fullSession.metadata.creatorCode,
            creatorName: fullSession.metadata.creatorName || null,
            creatorDeposit: fullSession.metadata.creatorDeposit === "true",
          }),
          ...(fullSession.metadata?.trybeVid && {
            trybeVid: fullSession.metadata.trybeVid,
          }),
          ...(fullSession.metadata?.trybeClick && {
            trybeClick: fullSession.metadata.trybeClick,
          }),
          ...(fullSession.metadata?.analyticsVisitorId && {
            analyticsVisitorId: fullSession.metadata.analyticsVisitorId,
          }),
          ...(fullSession.metadata?.analyticsSessionId && {
            analyticsSessionId: fullSession.metadata.analyticsSessionId,
          }),
          ...(fullSession.metadata?.analyticsSource && {
            analyticsSource: fullSession.metadata.analyticsSource,
          }),
          tax: {
            amountCents: taxCents,
            currency,
          },
          shippingCost: {
            amountCents: shippingCents,
            currency,
          },
          createdAt: new Date().toISOString(),
        }
      },
    });

    console.log(`✅ Order created/updated successfully: ${order.id} (Order #${preservedOrderNumber}) for session ${session.id}`);

    if (fullSession.metadata?.creatorCode) {
      await attachCreatorCodeOrder({
        code: fullSession.metadata.creatorCode,
        orderId: order.id,
        reservedStripeId: session.id,
      });
    }

    const wasNewOrder = !existingOrder;
    const becamePaid =
      fullSession.payment_status === "paid" &&
      existingMeta.paymentStatus !== "paid";
    if (wasNewOrder || becamePaid) {
      notifyPaidOrder(order.id);
      const parsed = parseOrderMetadata(order.metadata);
      const meta = isRecord(order.metadata) ? order.metadata : {};
      const trybeVid =
        (typeof meta.trybeVid === "string" && meta.trybeVid) ||
        (typeof meta.trybeClick === "string" && meta.trybeClick) ||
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
        visitorId:
          typeof meta.analyticsVisitorId === "string"
            ? meta.analyticsVisitorId
            : null,
        sessionId:
          typeof meta.analyticsSessionId === "string"
            ? meta.analyticsSessionId
            : null,
        source:
          typeof meta.analyticsSource === "string"
            ? meta.analyticsSource
            : null,
        productSlug: parsed.lineItems[0]?.productSlug || null,
      });
    }
    return order;
  } catch (error) {
    console.error(`❌ Failed to handle checkout completion for session ${session.id}:`, error);
    // Log the full error details for debugging
    if (error instanceof Error) {
      console.error("Error message:", error.message);
      console.error("Error stack:", error.stack);
    }
    // Re-throw so the webhook handler knows it failed
    throw error;
  }
}
