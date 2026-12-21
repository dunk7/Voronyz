import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import {
  applyOneFreeItemToStripeLineItems,
  applyTonight10ToStripeLineItems,
  countSlidesQuantityInCart,
  getDiscountedUnitPriceCents,
  isOneItemFreeDiscountCode,
  isTonight10DiscountCode,
} from "@/lib/discountPricing";
import { applyCelticMistBogoToStripeLineItems } from "@/lib/celticMist";
import {
  applyWinterPairToStripeLineItems,
  isWinterPairSeason,
  winterPairStacksWithDiscountCode,
} from "@/lib/winterPair";
import { resolveActiveDiscountCode } from "@/lib/discountDisabled";
import { getOrderLevelDiscountCentsForCode } from "@/lib/affiliateDiscounts";
import {
  applyOrderLevelDiscountCents,
  subtractOrderLevelDiscountFromLineItems,
} from "@/lib/affiliateApproveLogic";
import { ensureAffiliateOrderCoupon } from "@/lib/stripeAffiliateCoupon";
import {
  applyCreatorDepositToStripeLineItems,
  cartHasSlidesForCreatorCode,
  claimCreatorCode,
  resolveUnusedCreatorCode,
} from "@/lib/creatorCodes";
import { cartHasPreOrder, resolveIsPreOrder } from "@/lib/preorder";
import { catalogUnitPriceCents } from "@/lib/apparel";
import {
  buildStripeCartItemsMetadata,
  stripeHttpsImages,
} from "@/lib/checkoutCartMetadata";
import { toStripeCheckoutLineItems } from "@/lib/stripeCheckoutLineItems";
import {
  buildShippingInsuranceLineItem,
  cartNeedsShippingAddress,
  getInsurableItemQuantity,
  getShippingInsuranceCents,
  isShippingInsuranceRequested,
  SHIPPING_INSURANCE_DESCRIPTION,
  SHIPPING_INSURANCE_PRODUCT_NAME,
} from "@/lib/shippingInsurance";
import { parseVerifiedShipping } from "@/lib/addressVerification";
import {
  addressToStripeMetadata,
  INTERNATIONAL_SHIPPING_DESCRIPTION,
  INTERNATIONAL_SHIPPING_PRODUCT_NAME,
  internationalShippingCents,
} from "@/lib/shippingAddress";
import { assertCartTanFootwearWithinLimit } from "@/lib/tanFootwearStock";
import { assertNoSoldOutFilamentInCart } from "@/lib/filament";
import { footwearSizeDisplayLabel } from "@/lib/footwearSizing";
import { resolveTrybeVid } from "@/lib/trybeOrders";

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-08-27.basil",
    })
  : null;

export async function POST(request: NextRequest) {
  const debug = process.env.NODE_ENV !== "production";
  let requestBody;
  try {
    requestBody = await request.json();
    if (debug) {
      console.log("Checkout request received");
    }
  } catch (parseError) {
    console.error('Failed to parse request body:', parseError);
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const {
    items,
    discountCode,
    shippingInsurance,
    shipping: rawShipping,
    successUrl,
    cancelUrl,
    paymentMethod: rawPaymentMethod,
    winterPair,
    trybeClick: rawTrybeClick,
    trybeVid: rawTrybeVid,
    analyticsVisitorId: rawAnalyticsVisitorId,
    analyticsSessionId: rawAnalyticsSessionId,
    analyticsSource: rawAnalyticsSource,
  } = requestBody;
  // Card (Apple Pay / Google Pay / Link when enabled in Stripe) is the default.
  // ACH remains available as an explicit alternate from the cart.
  const paymentMethod =
    rawPaymentMethod === "card" || rawPaymentMethod === "ach"
      ? rawPaymentMethod
      : "card";
  
  // Get base URL for converting relative image paths to absolute URLs
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.URL || // Netlify
    process.env.DEPLOY_PRIME_URL || // Netlify previews
    (successUrl ? new URL(successUrl).origin : "http://localhost:3000");
  
  // Helper function to convert image path to absolute URL
  const getAbsoluteImageUrl = (imagePath?: string): string[] => {
    if (!imagePath) return [];
    // If already an absolute URL, return as is
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return [imagePath];
    }
    // Convert relative path to absolute URL
    const absoluteUrl = imagePath.startsWith('/') 
      ? `${baseUrl}${imagePath}` 
      : `${baseUrl}/${imagePath}`;
    return [absoluteUrl];
  };

  try {
    if (!stripe) {
      console.error("Checkout failed: STRIPE_SECRET_KEY is not configured");
      return NextResponse.json(
        { error: "Payment processing is not configured. Please contact support." },
        { status: 503 }
      );
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      if (debug) {
        console.log("Checkout error: No items provided");
      }
      return NextResponse.json(
        { error: "No items provided" },
        { status: 400 }
      );
    }

    const tanFootwearCheck = await assertCartTanFootwearWithinLimit(items);
    if (!tanFootwearCheck.ok) {
      return NextResponse.json(
        { error: tanFootwearCheck.message },
        { status: 409 }
      );
    }

    const filamentCheck = assertNoSoldOutFilamentInCart(items);
    if (!filamentCheck.ok) {
      return NextResponse.json(
        { error: filamentCheck.message },
        { status: 409 }
      );
    }

    const hasPickupOnly = items.every((item: { fulfillment?: string }) => item.fulfillment === 'pickup');
    const needsShipping = cartNeedsShippingAddress(items);
    const shippingAddress = needsShipping ? parseVerifiedShipping(rawShipping) : null;
    if (needsShipping && !shippingAddress) {
      return NextResponse.json(
        {
          error:
            "Please enter a USPS-verified shipping address before checking out.",
        },
        { status: 400 }
      );
    }
    // Creator codes cannot combine with catalog/affiliate discounts.
    const creatorCode = await resolveUnusedCreatorCode(discountCode);
    if (discountCode && !creatorCode) {
      // Fall through to catalog resolution below when not a valid unused creator code.
    }
    if (creatorCode && !cartHasSlidesForCreatorCode(items)) {
      return NextResponse.json(
        {
          error:
            "Creator codes apply to one pair of Recovery Air Slides. Add slides to your cart first.",
        },
        { status: 400 }
      );
    }

    const intlShippingCentsRaw = shippingAddress
      ? internationalShippingCents(shippingAddress.country)
      : 0;
    // Creator sample orders waive the international flat shipping fee.
    const intlShippingCents = creatorCode ? 0 : intlShippingCentsRaw;
    const shipsInternationally = intlShippingCents > 0;

    if (debug) {
      console.log(`Processing ${items.length} items for checkout`);
    }

    // Deleted/disabled codes must not reduce checkout prices.
    // Creator codes replace (do not stack with) catalog discounts.
    const activeDiscountCode = creatorCode
      ? null
      : await resolveActiveDiscountCode(discountCode);
    // Client cart always sends productSlug for slides; pink2 needs the total pairs.
    const slidesQuantityInCart = countSlidesQuantityInCart(
      (Array.isArray(items) ? items : []).map(
        (item: {
          productSlug?: string;
          productName?: string;
          quantity?: number;
        }) => ({
          productSlug: item.productSlug,
          productName: item.productName,
          quantity: item.quantity,
        })
      )
    );

    // Get variant details from database
    const lineItems = [];
    for (const [index, item] of items.entries()) {
      console.log(`Processing item ${index + 1}:`, item);
      try {
        // Try to get from database first
        console.log(`Fetching variant ${item.variantId} from DB`);
        const variant = await prisma.variant.findUnique({
          where: { id: item.variantId },
          include: {
            product: {
              select: {
                name: true,
                slug: true,
                priceCents: true,
                images: true,
              }
            }
          },
        });

        if (!variant) {
          console.log(`Variant ${item.variantId} not found in DB, using fallback`);
        }

        const productSlug = variant?.product?.slug || item.productSlug || '';
        const productNameForDiscount = variant?.product?.name || item.productName || '';
        const fallbackCents = variant
          ? (variant.priceCents || variant.product.priceCents || 0)
          : typeof item.priceCents === "number" && item.priceCents > 0
            ? item.priceCents
            : 7500;
        const baseUnitAmount = catalogUnitPriceCents({
          productSlug,
          size: item.size,
          color: item.variantName || variant?.color,
          quantity: item.quantity,
          fallbackCents,
        });
        const unitAmount = getDiscountedUnitPriceCents(
          baseUnitAmount,
          activeDiscountCode,
          {
            productSlug,
            productName: productNameForDiscount,
            slidesQuantityInCart,
          }
        );

        const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);

        const sizeLabel = item.size
          ? footwearSizeDisplayLabel(item.size, item.gender)
          : "N/A";
        const fulfillmentLabel = item.fulfillment === 'pickup' ? ' — Pickup' : '';
        const studentLabel = item.studentName?.trim() ? ` — Student: ${item.studentName.trim()}` : '';
        const isPreOrder = resolveIsPreOrder({
          isPreOrder: item.isPreOrder,
          productSlug,
        });
        const preOrderLabel = isPreOrder ? "Pre-order: " : "";
        const productName = variant 
          ? `${preOrderLabel}${variant.product.name} - ${capitalize(variant.color)}${item.secondaryColor ? ` with ${capitalize(item.secondaryColor)}` : ''} ${sizeLabel}${fulfillmentLabel}${studentLabel}`
          : (item.productName && item.variantName 
            ? `${preOrderLabel}${item.productName} - ${capitalize(item.variantName)}${item.secondaryColor ? ` with ${capitalize(item.secondaryColor)}` : ''} ${sizeLabel}${fulfillmentLabel}${studentLabel}`
            : `Product Variant ${item.variantId || 'unknown'}`);

        console.log(`Generated line item: ${productName} @ ${unitAmount} cents x ${item.quantity}`);

        // Get product image - prefer image from request, then from DB, then fallback
        let productImage: string | undefined = item.image;
        if (!productImage && variant?.product.images) {
          const productImages = variant.product.images as string[] | null;
          if (productImages && productImages.length > 0) {
            productImage = productImages[0];
          }
        }
        const stripeImages = stripeHttpsImages(
          productImage ? getAbsoluteImageUrl(productImage) : []
        );

        lineItems.push({
          price_data: {
            currency: 'usd',
            product_data: {
              name: productName,
              ...(isPreOrder && {
                description:
                  "Pre-order / waitlist reservation. Ships when this product arrives.",
              }),
              ...(stripeImages.length > 0 && { images: stripeImages }),
            },
            unit_amount: unitAmount,
          },
          quantity: item.quantity,
          __celticMistSlug: productSlug,
          __celticMistSize: item.size ?? null,
          __productSlug: productSlug,
          __productName: productNameForDiscount || variant?.product?.name || item.productName,
        });
      } catch (dbError) {
        console.error(`Database error for variant ${item.variantId}:`, dbError);
        // Fallback logic...
        const fallbackSlug = item.productSlug || '';
        const fallbackProductName = item.productName || '';
        const unitAmount = getDiscountedUnitPriceCents(
          catalogUnitPriceCents({
            productSlug: fallbackSlug,
            size: item.size,
            color: item.variantName,
            quantity: item.quantity,
            fallbackCents:
              typeof item.priceCents === "number" && item.priceCents > 0 ? item.priceCents : 7500,
          }),
          activeDiscountCode,
          {
            productSlug: fallbackSlug,
            productName: fallbackProductName,
            slidesQuantityInCart,
          }
        );

        const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);

        const sizeLabel = item.size
          ? footwearSizeDisplayLabel(item.size, item.gender)
          : "N/A";
        const fulfillmentLabel = item.fulfillment === 'pickup' ? ' — Pickup' : '';
        const studentLabel = item.studentName?.trim() ? ` — Student: ${item.studentName.trim()}` : '';
        const isPreOrder = resolveIsPreOrder({
          isPreOrder: item.isPreOrder,
          productSlug: fallbackSlug,
        });
        const preOrderLabel = isPreOrder ? "Pre-order: " : "";
        const productName = item.productName && item.variantName
          ? `${preOrderLabel}${item.productName} - ${capitalize(item.variantName)}${item.secondaryColor ? ` with ${capitalize(item.secondaryColor)}` : ''} ${sizeLabel}${fulfillmentLabel}${studentLabel}`
          : `Product Variant ${item.variantId || 'unknown'}`;

        console.log(`Fallback line item: ${productName} @ ${unitAmount} cents x ${item.quantity}`);

        // Get product image from request
        const stripeImages = stripeHttpsImages(
          item.image ? getAbsoluteImageUrl(item.image) : []
        );

        lineItems.push({
          price_data: {
            currency: 'usd',
            product_data: {
              name: productName,
              ...(isPreOrder && {
                description:
                  "Pre-order / waitlist reservation. Ships when this product arrives.",
              }),
              ...(stripeImages.length > 0 && { images: stripeImages }),
            },
            unit_amount: unitAmount,
          },
          quantity: item.quantity,
          __celticMistSlug: fallbackSlug,
          __celticMistSize: item.size ?? null,
          __productSlug: fallbackSlug,
          __productName: fallbackProductName,
        });
      }
    }

    // Celtic Mist Buy 2 Get 1 Free (same size, mix & match scents) — before cart-level deals.
    const celticMistPriced = applyCelticMistBogoToStripeLineItems(lineItems);
    lineItems.length = 0;
    lineItems.push(...celticMistPriced);

    if (creatorCode) {
      applyCreatorDepositToStripeLineItems(lineItems);
    }

    if (isOneItemFreeDiscountCode(activeDiscountCode)) {
      applyOneFreeItemToStripeLineItems(lineItems);
    }

    if (isTonight10DiscountCode(activeDiscountCode)) {
      applyTonight10ToStripeLineItems(lineItems);
    }

    if (
      winterPair === true &&
      isWinterPairSeason() &&
      winterPairStacksWithDiscountCode(activeDiscountCode)
    ) {
      applyWinterPairToStripeLineItems(lineItems);
    }

    console.log('Creating Stripe session with line items:', lineItems);
    const hasPreOrder = cartHasPreOrder(items);
    const insuranceQty = getInsurableItemQuantity(items);
    const wantsInsurance =
      isShippingInsuranceRequested(shippingInsurance) && insuranceQty > 0;
    const insuranceCents = wantsInsurance ? getShippingInsuranceCents(items) : 0;

    if (wantsInsurance) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            name: SHIPPING_INSURANCE_PRODUCT_NAME,
            description: SHIPPING_INSURANCE_DESCRIPTION,
          },
          unit_amount: buildShippingInsuranceLineItem(1).unitCents,
        },
        quantity: insuranceQty,
      });
    }

    const productSubtotalCents = lineItems.reduce((sum, item) => {
      const unit = item.price_data?.unit_amount ?? 0;
      const qty = item.quantity ?? 1;
      return sum + unit * qty;
    }, 0);
    const insuranceLineCents = wantsInsurance
      ? buildShippingInsuranceLineItem(1).unitCents * insuranceQty
      : 0;
    const productOnlyCents = productSubtotalCents - insuranceLineCents;
    const orderLevelOff = applyOrderLevelDiscountCents(
      productOnlyCents,
      await getOrderLevelDiscountCentsForCode(activeDiscountCode)
    );

    let sessionDiscounts: { coupon: string }[] | undefined;
    if (orderLevelOff > 0 && productOnlyCents - orderLevelOff >= 50) {
      const couponId = await ensureAffiliateOrderCoupon(stripe);
      if (couponId) {
        sessionDiscounts = [{ coupon: couponId }];
      } else {
        const productLines = wantsInsurance ? lineItems.slice(0, -1) : lineItems;
        subtractOrderLevelDiscountFromLineItems(productLines, orderLevelOff);
      }
    }

    if (shipsInternationally) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            name: INTERNATIONAL_SHIPPING_PRODUCT_NAME,
            description: INTERNATIONAL_SHIPPING_DESCRIPTION,
          },
          unit_amount: intlShippingCents,
        },
        quantity: 1,
      });
    }

    const payableCents =
      productOnlyCents - orderLevelOff + insuranceLineCents + intlShippingCents;
    // International orders are card-only; ACH / bank debit cannot collect under
    // Stripe's $0.50 minimum (including a $0 famzero cart).
    const effectivePaymentMethod = shipsInternationally ? "card" : paymentMethod;
    const isAch = effectivePaymentMethod === "ach" && payableCents >= 50;
    // Card Checkout also surfaces Apple Pay / Google Pay / Link when the Stripe
    // account and customer device support them — do not pass ACH-only types for
    // the default path (that blocked wallets and looked broken on phones).
    const stripeLineItems = toStripeCheckoutLineItems(lineItems);

    const trybeVid = resolveTrybeVid(
      typeof rawTrybeClick === "string" ? rawTrybeClick : null,
      typeof rawTrybeVid === "string" ? rawTrybeVid : null
    );

    const session = await stripe.checkout.sessions.create({
      // $0 orders (famzero with a single item) skip method types so Stripe does not collect a charge.
      // Card path: omit payment_method_types so Checkout uses Dashboard-enabled methods
      // (card + Link / Apple Pay / Google Pay) for fast mobile wallets.
      // ACH path stays explicit (us_bank_account only).
      ...(payableCents > 0
        ? isAch
          ? {
              payment_method_types: ["us_bank_account"],
              payment_method_options: {
                us_bank_account: {
                  financial_connections: {
                    permissions: ["payment_method"],
                  },
                  verification_method: "automatic",
                },
              },
            }
          : {}
        : {}),
      line_items: stripeLineItems,
      mode: 'payment',
      ...(sessionDiscounts && { discounts: sessionDiscounts }),
      ...(shippingAddress &&
        payableCents > 0 && {
          payment_intent_data: {
            shipping: {
              name: shippingAddress.name,
              address: {
                line1: shippingAddress.line1,
                ...(shippingAddress.line2 && { line2: shippingAddress.line2 }),
                city: shippingAddress.city,
                state: shippingAddress.state,
                postal_code: shippingAddress.postal_code,
                country: shippingAddress.country,
              },
            },
          },
        }),
      // Stripe treats phone_number_collection as required when enabled.
      // Collect phone as an optional recommended custom field instead.
      phone_number_collection: {
        enabled: false,
      },
      custom_fields: [
        {
          key: "phone",
          label: { type: "custom", custom: "Phone (recommended)" },
          type: "text",
          optional: true,
        },
      ],
      billing_address_collection: 'required',
      success_url: `${successUrl}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl,
      metadata: {
        itemCount: items.length.toString(),
        paymentMethod: effectivePaymentMethod,
        ...(shippingAddress && addressToStripeMetadata(shippingAddress)),
        ...(shipsInternationally && {
          internationalShipping: 'true',
          internationalShippingCents: String(intlShippingCents),
        }),
        ...(activeDiscountCode && { discountCode: activeDiscountCode }),
        ...(creatorCode && {
          discountCode: creatorCode.code,
          creatorCode: creatorCode.code,
          creatorName: creatorCode.creatorName.slice(0, 200),
          creatorDeposit: "true",
          creatorShippingWaived: intlShippingCentsRaw > 0 ? "true" : "false",
        }),
        ...(trybeVid && { trybeVid: trybeVid.slice(0, 200) }),
        ...(typeof rawTrybeClick === "string" &&
          rawTrybeClick.trim() && {
            trybeClick: rawTrybeClick.trim().slice(0, 200),
          }),
        ...(typeof rawAnalyticsVisitorId === "string" &&
          rawAnalyticsVisitorId.trim() && {
            analyticsVisitorId: rawAnalyticsVisitorId.trim().slice(0, 80),
          }),
        ...(typeof rawAnalyticsSessionId === "string" &&
          rawAnalyticsSessionId.trim() && {
            analyticsSessionId: rawAnalyticsSessionId.trim().slice(0, 80),
          }),
        ...(typeof rawAnalyticsSource === "string" &&
          rawAnalyticsSource.trim() && {
            analyticsSource: rawAnalyticsSource.trim().slice(0, 32),
          }),
        ...(hasPickupOnly && { fulfillment: 'pickup' }),
        ...(hasPreOrder && { hasPreOrder: 'true' }),
        ...(wantsInsurance && {
          shippingInsurance: 'true',
          shippingInsuranceCents: String(insuranceCents),
          shippingInsuranceQuantity: String(insuranceQty),
        }),
        // Keep under Stripe's 500-char metadata value limit (pre-order carts
        // used to blow this when images + full line payloads were stringified).
        cartItems: buildStripeCartItemsMetadata(items),
      },
    });

    console.log('Stripe session created successfully:', session.id);
    if (!session.url) {
      console.error("Stripe session missing redirect URL:", session.id);
      return NextResponse.json(
        { error: "Checkout session was created without a redirect URL" },
        { status: 500 }
      );
    }

    if (creatorCode) {
      const claimed = await claimCreatorCode({
        code: creatorCode.code,
        reservedStripeId: session.id,
      });
      if (!claimed) {
        try {
          await stripe.checkout.sessions.expire(session.id);
        } catch (expireErr) {
          console.error("Failed to expire session after creator claim race:", expireErr);
        }
        return NextResponse.json(
          {
            error:
              "This creator code was just used. Please ask for a new code.",
          },
          { status: 409 }
        );
      }
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Full checkout error:", error);
    const details =
      error instanceof Error ? error.message : "An unknown error occurred";
    return NextResponse.json(
      {
        error: "Failed to create checkout session",
        details,
      },
      { status: 500 }
    );
  }
}
