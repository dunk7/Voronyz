import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import {
  orderIncludesStlDownload,
  orderPurchasedRequestedShoe,
  purchasedStlShoes,
  stlShoeById,
  stlShoeByName,
  stlShoeHasFile,
} from "@/lib/stlFiles";
import { openStlZipStream } from "@/lib/stlPurchaseDownload";

export const runtime = "nodejs";

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-08-27.basil",
    })
  : null;

function checkoutAllowsDownload(session: Stripe.Checkout.Session): boolean {
  if (session.payment_status === "paid") return true;
  const paymentIntent =
    typeof session.payment_intent === "object" && session.payment_intent
      ? session.payment_intent
      : null;
  const isAch =
    session.metadata?.paymentMethod === "ach" ||
    paymentIntent?.status === "processing";
  return (
    isAch &&
    session.status === "complete" &&
    (paymentIntent?.status === "processing" || session.payment_status === "unpaid")
  );
}

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("session_id")?.trim();
  if (!sessionId) {
    return NextResponse.json({ error: "Session ID required" }, { status: 400 });
  }
  if (!stripe) {
    return NextResponse.json(
      { error: "Payment processing is not configured." },
      { status: 503 }
    );
  }

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["line_items", "payment_intent"],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid checkout session.";
    // Fake / expired / malformed session ids should not 500.
    return NextResponse.json(
      { error: "Checkout session not found.", detail: message },
      { status: 404 }
    );
  }

  if (!checkoutAllowsDownload(session)) {
    return NextResponse.json({ error: "Payment is not complete yet." }, { status: 402 });
  }

  let cartItems: Array<{
    productSlug?: string;
    productName?: string;
    name?: string;
    variantName?: string;
    color?: string;
  }> = [];
  try {
    if (session.metadata?.cartItems) {
      cartItems = JSON.parse(session.metadata.cartItems);
    }
  } catch {
    cartItems = [];
  }

  const stripeLines = (session.line_items?.data || []).map((item) => ({
    name: item.description || "",
  }));
  const purchased = cartItems.length > 0 ? cartItems : stripeLines;

  if (!orderIncludesStlDownload(purchased)) {
    return NextResponse.json(
      { error: "This order does not include a Voronyz STL." },
      { status: 403 }
    );
  }

  const bought = purchasedStlShoes(purchased).filter((shoe) => stlShoeHasFile(shoe));
  const requested = request.nextUrl.searchParams.get("shoe")?.trim() || "";

  let shoe = null as (typeof bought)[number] | null;
  if (requested) {
    const requestedShoe = stlShoeById(requested) ?? stlShoeByName(requested);
    if (
      !requestedShoe ||
      !stlShoeHasFile(requestedShoe) ||
      !orderPurchasedRequestedShoe(purchased, requestedShoe.id)
    ) {
      return NextResponse.json(
        { error: "This order did not include that shoe file." },
        { status: 403 }
      );
    }
    shoe = requestedShoe;
  } else {
    shoe = bought[0] ?? null;
  }

  if (!shoe) {
    return NextResponse.json(
      { error: "That shoe's STL file is not available for this order." },
      { status: 403 }
    );
  }

  const opened = await openStlZipStream(shoe.id);
  if (!opened) {
    return NextResponse.json(
      { error: "That shoe's STL file is not available yet." },
      { status: 404 }
    );
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/zip",
    "Content-Disposition": `attachment; filename="${opened.fileName}"`,
    "Cache-Control": "private, no-store",
    "X-Voronyz-Stl-Source": opened.source,
  };
  if (typeof opened.contentLength === "number") {
    headers["Content-Length"] = String(opened.contentLength);
  }

  // Stream the zip — required for packages above Netlify's ~6 MB buffered
  // function response limit (slides 36 MB, alien runners 45 MB, boots 77 MB).
  return new NextResponse(opened.body as BodyInit, { headers });
}
