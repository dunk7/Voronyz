import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import {
  applyOneFreeItemToQuantityPricedLines,
  applyTonight10ToQuantityPricedLines,
  countSlidesQuantityInCart,
  getDiscountedUnitPriceCents,
  isOneItemFreeDiscountCode,
  isTonight10DiscountCode,
} from "@/lib/discountPricing";
import { applyCelticMistBogoToQuantityPricedLines } from "@/lib/celticMist";
import {
  applyWinterPairToQuantityPricedLines,
  isWinterPairSeason,
  winterPairStacksWithDiscountCode,
} from "@/lib/winterPair";
import { resolveActiveDiscountCode } from "@/lib/discountDisabled";
import { getOrderLevelDiscountCentsForCode } from "@/lib/affiliateDiscounts";
import { applyOrderLevelDiscountCents } from "@/lib/affiliateApproveLogic";
import {
  applyCreatorDepositToQuantityPricedLines,
  attachCreatorCodeOrder,
  cartHasSlidesForCreatorCode,
  claimCreatorCode,
  resolveUnusedCreatorCode,
} from "@/lib/creatorCodes";
import { cartHasPreOrder, resolveIsPreOrder } from "@/lib/preorder";
import { resolveTrybeVid } from "@/lib/trybeOrders";
import { catalogUnitPriceCents } from "@/lib/apparel";
import { RECOVERY_AIR_SLIDES_PRICE_CENTS } from "@/lib/footwear";
import {
  buildShippingInsuranceLineItem,
  cartNeedsShippingAddress,
  getInsurableItemQuantity,
  getShippingInsuranceCents,
  isShippingInsuranceRequested,
  SHIPPING_INSURANCE_PRODUCT_NAME,
} from "@/lib/shippingInsurance";
import { parseVerifiedShipping } from "@/lib/addressVerification";
import {
  formatAddressLine,
  INTERNATIONAL_SHIPPING_PRODUCT_NAME,
  internationalShippingCents,
} from "@/lib/shippingAddress";
import { assertCartTanFootwearWithinLimit } from "@/lib/tanFootwearStock";
import { assertNoSoldOutFilamentInCart } from "@/lib/filament";
import { footwearSizeDisplayLabel } from "@/lib/footwearSizing";

const NANO_RECEIVE_ADDRESS = process.env.NANO_RECEIVE_ADDRESS;
const NANO_DISCOUNT_RATE = 0.03;

// How long a Nano payment session is valid (30 minutes)
const SESSION_TTL_MS = 30 * 60 * 1000;

export async function POST(request: NextRequest) {
  try {
    if (!NANO_RECEIVE_ADDRESS) {
      return NextResponse.json(
        { error: "Nano payments are not configured. Please contact support." },
        { status: 503 }
      );
    }

    const {
      items,
      discountCode,
      shippingInsurance,
      shipping: rawShipping,
      winterPair,
      trybeClick: rawTrybeClick,
      trybeVid: rawTrybeVid,
      analyticsVisitorId: rawAnalyticsVisitorId,
      analyticsSessionId: rawAnalyticsSessionId,
      analyticsSource: rawAnalyticsSource,
    } = await request.json();

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "No items provided" }, { status: 400 });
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

    const hasPickupOnly = items.every(
      (item: { fulfillment?: string }) => item.fulfillment === "pickup"
    );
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
    const creatorCode = await resolveUnusedCreatorCode(discountCode);
    if (creatorCode && !cartHasSlidesForCreatorCode(items)) {
      return NextResponse.json(
        {
          error:
            "Creator codes apply to one pair of Recovery Air Slides. Add Recovery Air Slides to your cart first.",
        },
        { status: 400 }
      );
    }

    const intlShippingCentsRaw = shippingAddress
      ? internationalShippingCents(shippingAddress.country)
      : 0;
    const intlShippingCents = creatorCode ? 0 : intlShippingCentsRaw;

    // Calculate subtotal in USD cents — same discount code logic as Stripe checkout.
    // A Nano-specific 3% discount is applied afterwards (products only; insurance is excluded).
    let productSubtotalCents = 0;
    const lineItems: Array<{
      name: string;
      variant: string;
      quantity: number;
      unitCents: number;
      image?: string;
      productSlug?: string;
      productName?: string;
      size?: string | null;
      gender?: string | null;
      sizeLabel?: string | null;
      isPreOrder?: boolean;
    }> = [];
    const normalizedDiscountCode = creatorCode
      ? null
      : await resolveActiveDiscountCode(discountCode);
    const slidesQuantityInCart = countSlidesQuantityInCart(
      items.map(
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

    for (const item of items) {
      const productSlug = item.productSlug || "";
      const isPreOrder = resolveIsPreOrder({
        isPreOrder: item.isPreOrder,
        productSlug,
      });
      let unitAmount = RECOVERY_AIR_SLIDES_PRICE_CENTS;

      try {
        const variant = await prisma.variant.findUnique({
          where: { id: item.variantId },
          include: {
            product: {
              select: { name: true, slug: true, priceCents: true },
            },
          },
        });

        const slug = variant?.product?.slug || productSlug;
        const productNameForDiscount = variant?.product?.name || item.productName || "";
        const fallbackCents = variant
          ? (variant.priceCents || variant.product.priceCents || 0)
          : typeof item.priceCents === "number" && item.priceCents > 0
            ? item.priceCents
            : RECOVERY_AIR_SLIDES_PRICE_CENTS;
        const baseUnitAmount = catalogUnitPriceCents({
          productSlug: slug,
          size: item.size,
          color: item.variantName || variant?.color,
          quantity: item.quantity,
          fallbackCents,
        });
        unitAmount = getDiscountedUnitPriceCents(baseUnitAmount, normalizedDiscountCode, {
          productSlug: slug,
          productName: productNameForDiscount,
          slidesQuantityInCart,
        });

        const baseName = variant?.product?.name || item.productName || "Product";
        const sizeLabel = item.size
          ? footwearSizeDisplayLabel(String(item.size), item.gender)
          : null;
        lineItems.push({
          name: isPreOrder ? `Pre-order: ${baseName}` : baseName,
          variant: item.variantName || variant?.color || "",
          quantity: item.quantity,
          unitCents: unitAmount,
          image: item.image || undefined,
          productSlug: slug,
          productName: baseName,
          size: item.size || null,
          gender: item.gender || null,
          sizeLabel,
          isPreOrder,
        });
      } catch {
        // Fallback pricing when DB is unavailable
        unitAmount = getDiscountedUnitPriceCents(
          catalogUnitPriceCents({
            productSlug,
            size: item.size,
            color: item.variantName,
            quantity: item.quantity,
            fallbackCents:
              typeof item.priceCents === "number" && item.priceCents > 0
                ? item.priceCents
                : RECOVERY_AIR_SLIDES_PRICE_CENTS,
          }),
          normalizedDiscountCode,
          {
            productSlug,
            productName: item.productName || "",
            slidesQuantityInCart,
          }
        );

        const baseName = item.productName || "Product";
        const sizeLabel = item.size
          ? footwearSizeDisplayLabel(String(item.size), item.gender)
          : null;
        lineItems.push({
          name: isPreOrder ? `Pre-order: ${baseName}` : baseName,
          variant: item.variantName || "",
          quantity: item.quantity,
          unitCents: unitAmount,
          image: item.image || undefined,
          productSlug,
          productName: baseName,
          size: item.size || null,
          gender: item.gender || null,
          sizeLabel,
          isPreOrder,
        });
      }
    }

    // Celtic Mist Buy 2 Get 1 Free before cart-level deals.
    const celticMistLines = applyCelticMistBogoToQuantityPricedLines(lineItems);
    lineItems.length = 0;
    lineItems.push(...celticMistLines);
    productSubtotalCents = lineItems.reduce(
      (sum, line) => sum + line.unitCents * line.quantity,
      0
    );

    if (creatorCode) {
      applyCreatorDepositToQuantityPricedLines(lineItems);
      productSubtotalCents = lineItems.reduce(
        (sum, line) => sum + line.unitCents * line.quantity,
        0
      );
    }

    if (isOneItemFreeDiscountCode(normalizedDiscountCode)) {
      applyOneFreeItemToQuantityPricedLines(lineItems);
      productSubtotalCents = lineItems.reduce(
        (sum, line) => sum + line.unitCents * line.quantity,
        0
      );
    }

    if (isTonight10DiscountCode(normalizedDiscountCode)) {
      applyTonight10ToQuantityPricedLines(lineItems);
      productSubtotalCents = lineItems.reduce(
        (sum, line) => sum + line.unitCents * line.quantity,
        0
      );
    }

    if (
      winterPair === true &&
      isWinterPairSeason() &&
      winterPairStacksWithDiscountCode(normalizedDiscountCode)
    ) {
      applyWinterPairToQuantityPricedLines(lineItems);
      productSubtotalCents = lineItems.reduce(
        (sum, line) => sum + line.unitCents * line.quantity,
        0
      );
    }

    if (productSubtotalCents < 0) {
      return NextResponse.json({ error: "Invalid order total" }, { status: 400 });
    }

    const affiliateOrderOff = applyOrderLevelDiscountCents(
      productSubtotalCents,
      await getOrderLevelDiscountCentsForCode(normalizedDiscountCode)
    );
    productSubtotalCents -= affiliateOrderOff;

    const hasPreOrder = cartHasPreOrder(items);
    const insuranceQty = getInsurableItemQuantity(items);
    const wantsInsurance =
      isShippingInsuranceRequested(shippingInsurance) && insuranceQty > 0;
    const insuranceCents = wantsInsurance ? getShippingInsuranceCents(items) : 0;

    if (wantsInsurance) {
      const insuranceLine = buildShippingInsuranceLineItem(insuranceQty);
      lineItems.push({
        name: SHIPPING_INSURANCE_PRODUCT_NAME,
        variant: "",
        quantity: insuranceLine.quantity,
        unitCents: insuranceLine.unitCents,
      });
    }

    if (intlShippingCents > 0) {
      lineItems.push({
        name: INTERNATIONAL_SHIPPING_PRODUCT_NAME,
        variant: "",
        quantity: 1,
        unitCents: intlShippingCents,
      });
    }

    // Nano 3% off applies to products only; insurance and shipping are fixed add-ons.
    const nanoDiscountCents = Math.round(productSubtotalCents * NANO_DISCOUNT_RATE);
    const subtotalCents = productSubtotalCents + insuranceCents + intlShippingCents;
    const totalCents =
      productSubtotalCents - nanoDiscountCents + insuranceCents + intlShippingCents;
    const subtotalUsd = subtotalCents / 100;
    const nanoDiscountUsd = nanoDiscountCents / 100;

    if (totalCents <= 0) {
      return NextResponse.json(
        {
          error:
            "This order is free. Complete checkout with card instead of Nano.",
        },
        { status: 400 }
      );
    }

    // Fetch current XNO/USD price from CoinGecko
    const priceRes = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=nano&vs_currencies=usd",
      { cache: "no-store" }
    );

    if (!priceRes.ok) {
      console.error("Failed to fetch XNO price:", priceRes.status);
      return NextResponse.json(
        { error: "Unable to fetch current XNO price. Please try again." },
        { status: 502 }
      );
    }

    const priceData = await priceRes.json();
    const xnoPrice: number | undefined = priceData?.nano?.usd;

    if (!xnoPrice || xnoPrice <= 0) {
      return NextResponse.json(
        { error: "Unable to determine XNO price. Please try again." },
        { status: 502 }
      );
    }

    // Convert USD → XNO
    const totalUsd = totalCents / 100;
    const baseXnoAmount = totalUsd / xnoPrice;

    // Add a tiny unique suffix (0.000001–0.009999 XNO) so each order has a
    // distinguishable on-chain amount — this lets us match incoming blocks to orders.
    const uniqueSuffix = crypto.randomInt(1, 10000) / 1000000;
    const xnoAmount = parseFloat((baseXnoAmount + uniqueSuffix).toFixed(6));

    // Convert to raw for the Nano protocol (1 XNO = 10^30 raw).
    // We work in micro-XNO to avoid floating-point drift, then multiply by 10^24.
    const microXno = BigInt(Math.round(xnoAmount * 1e6));
    const xnoRaw = (microXno * BigInt("1000000000000000000000000")).toString();

    const nanoOrderId = `nano_${crypto.randomUUID()}`;
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
    const trybeVid = resolveTrybeVid(
      typeof rawTrybeClick === "string" ? rawTrybeClick : null,
      typeof rawTrybeVid === "string" ? rawTrybeVid : null
    );

    if (creatorCode) {
      const claimed = await claimCreatorCode({
        code: creatorCode.code,
        reservedStripeId: nanoOrderId,
      });
      if (!claimed) {
        return NextResponse.json(
          {
            error:
              "This creator code was just used. Please ask for a new code.",
          },
          { status: 409 }
        );
      }
    }

    // Persist a pending order
    const order = await prisma.order.create({
      data: {
        stripeId: nanoOrderId,
        status: "pending_nano",
        currency: "xno",
        subtotalCents,
        totalCents,
        metadata: {
          paymentMethod: "nano",
          nanoAddress: NANO_RECEIVE_ADDRESS,
          xnoAmount,
          xnoRaw,
          xnoPrice,
          subtotalUsd,
          nanoDiscountCents,
          nanoDiscountUsd,
          nanoDiscountRate: NANO_DISCOUNT_RATE,
          usdTotal: totalUsd,
          lineItems,
          hasPreOrder,
          shippingInsurance: wantsInsurance,
          shippingInsuranceCents: insuranceCents,
          shippingInsuranceQuantity: insuranceQty,
          internationalShippingCents: intlShippingCents,
          ...(shippingAddress && {
            shipping: {
              name: shippingAddress.name,
              verified: true,
              address: {
                line1: shippingAddress.line1,
                line2: shippingAddress.line2,
                city: shippingAddress.city,
                state: shippingAddress.state,
                postal_code: shippingAddress.postal_code,
                country: shippingAddress.country,
              },
            },
            shippingAddressLabel: formatAddressLine(shippingAddress),
          }),
          discountCode: creatorCode?.code ?? normalizedDiscountCode,
          ...(creatorCode && {
            creatorCode: creatorCode.code,
            creatorName: creatorCode.creatorName,
            creatorDeposit: true,
            creatorShippingWaived: intlShippingCentsRaw > 0,
          }),
          ...(trybeVid && { trybeVid }),
          ...(typeof rawTrybeClick === "string" &&
            rawTrybeClick.trim() && { trybeClick: rawTrybeClick.trim() }),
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
          cartItems: JSON.stringify(
            items.map((item: {
              isPreOrder?: boolean;
              productSlug?: string;
              [key: string]: unknown;
            }) => ({
              ...item,
              isPreOrder: resolveIsPreOrder({
                isPreOrder: item.isPreOrder,
                productSlug: item.productSlug,
              }),
            }))
          ),
          createdAt: new Date().toISOString(),
          expiresAt,
        },
      },
    });

    if (creatorCode) {
      await attachCreatorCodeOrder({
        code: creatorCode.code,
        orderId: order.id,
        reservedStripeId: nanoOrderId,
      });
    }

    console.log(
      `Nano payment session created: ${order.id} — ${xnoAmount} XNO ($${totalUsd}, 3% off from $${(productSubtotalCents / 100).toFixed(2)}${wantsInsurance ? ` + $${(insuranceCents / 100).toFixed(2)} insurance` : ""})`
    );

    return NextResponse.json({
      orderId: order.id,
      nanoAddress: NANO_RECEIVE_ADDRESS,
      xnoAmount,
      xnoRaw,
      subtotalUsd,
      nanoDiscountCents,
      nanoDiscountUsd,
      nanoDiscountRate: NANO_DISCOUNT_RATE,
      usdTotal: totalUsd,
      xnoPrice,
      expiresAt,
    });
  } catch (error) {
    console.error("Nano checkout error:", error);
    return NextResponse.json(
      {
        error: "Failed to create Nano payment session",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
