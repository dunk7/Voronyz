import Link from "next/link";
import ComplementaryRecs from "@/components/products/ComplementaryRecs";
import { getComplementaryRecommendations } from "@/lib/complementaryRecommendations";
import { formatCentsAsCurrency } from "@/lib/money";
import {
  STL_FILES_NAME,
  STL_FILES_SLUG,
  orderIncludesStlDownload,
  stlShoeById,
  stlShoeByName,
  stlShoeFromPurchaseLine,
} from "@/lib/stlFiles";

export interface OrderDetails {
  success: boolean;
  pending?: boolean;
  dbSaved?: boolean;
  warning?: string;
  paymentStatus?: string;
  paymentMethod?: string | null;
  sessionId?: string;
  order: {
    id: string;
    stripeId: string;
    orderNumber?: string;
    total: number;
    subtotal: number;
    currency: string;
    lineItems: Array<{
      name: string;
      productName?: string;
      productSlug?: string;
      variantName?: string;
      color?: string;
      amount: number;
      quantity: number;
      isPreOrder?: boolean;
    }>;
    shipping?: {
      name: string;
      address: {
        line1: string;
        line2?: string | null;
        city: string;
        state: string;
        postal_code: string;
        country: string;
      };
    };
    email?: string;
  };
  error?: string;
}

interface OrderSuccessContentProps {
  order: OrderDetails;
  isPending: boolean;
  canRetry: boolean;
  onRetry?: () => void;
}

export function OrderSuccessContent({
  order,
  isPending,
  canRetry,
  onRetry,
}: OrderSuccessContentProps) {
  const { order: details } = order;
  const orderNumber = details.orderNumber
    ? `#${details.orderNumber}`
    : `#${details.id.slice(-6)}`;
  const sessionDisplay = details.stripeId
    ? `${details.stripeId.slice(0, 8)}...${details.stripeId.slice(-6)}`
    : "Unavailable";
  const showRetry = Boolean(onRetry && isPending && canRetry);
  const hasPreOrder = details.lineItems.some(
    (item) =>
      item.isPreOrder === true ||
      item.name.toLowerCase().startsWith("pre-order")
  );
  const addOnRecs = getComplementaryRecommendations(details.lineItems);
  const hasStlDownload = orderIncludesStlDownload(details.lineItems);
  const stlDownloads = details.lineItems.flatMap((item) => {
    const shoe =
      item.productSlug === STL_FILES_SLUG
        ? stlShoeFromPurchaseLine({
            productSlug: item.productSlug,
            name: item.name,
            variantName: item.variantName,
            color: item.color,
          }) ??
          stlShoeByName(item.variantName) ??
          stlShoeByName(item.name) ??
          stlShoeById(item.color)
        : null;
    if (!shoe || !details.stripeId) return [];
    return [{
      id: shoe.id,
      name: shoe.name,
      href: `/api/stl/download?session_id=${encodeURIComponent(details.stripeId)}&shoe=${encodeURIComponent(shoe.id)}`,
    }];
  });
  const stlDownloadHref = details.stripeId
    ? `/api/stl/download?session_id=${encodeURIComponent(details.stripeId)}`
    : null;
  const isAch = order.paymentMethod === "ach";
  const achStillClearing =
    isAch &&
    order.paymentStatus !== "paid" &&
    !isPending;

  return (
    <div className="container py-12 text-black bg-white">
      <div className="max-w-2xl mx-auto text-center space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white">
          <span className="text-2xl">✓</span>
        </div>
        <h1 className="text-3xl font-bold text-black">
          {isPending
            ? "Finalizing your order…"
            : hasPreOrder
              ? "You're on the waitlist!"
              : "Thank you for your order!"}
        </h1>
        <p className="text-lg text-black">
          {isPending
            ? "Your payment is processing. This can take a moment — please keep this page open."
            : hasPreOrder
              ? `Order ${orderNumber} is reserved. We'll ship when the product arrives — that could be a day or much longer.`
              : `Your order ${orderNumber} has been placed successfully.`}
        </p>
        {achStillClearing && (
          <p className="text-sm text-neutral-600">
            Your ACH bank debit is processing and typically clears in a few business days.
          </p>
        )}
        {details.email && (
          <p className="text-sm text-black">Confirmation sent to {details.email}</p>
        )}
        <div className="flex items-center justify-center gap-3">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
              isPending || achStillClearing
                ? "bg-yellow-100 text-black"
                : "bg-emerald-100 text-black"
            }`}
          >
            {isPending
              ? "Payment processing"
              : achStillClearing
                ? "ACH processing"
                : "Payment confirmed"}
          </span>
          {order.paymentStatus && (
            <span className="text-xs text-black">Status: {order.paymentStatus}</span>
          )}
        </div>
        {order.warning && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-left text-sm text-black">
            {order.warning}
          </div>
        )}

        <div className="bg-white rounded-xl ring-1 ring-black/10 p-6 space-y-4 text-left">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Order Summary</h2>
            <div className="text-sm text-black">Order {orderNumber}</div>
          </div>
          <div className="space-y-3">
            {details.lineItems.map((item, idx) => (
              <div key={idx} className="flex items-start justify-between gap-4 text-sm">
                <span>
                  {item.isPreOrder && (
                    <span className="mr-1.5 inline-flex rounded-full bg-neutral-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                      Pre-order
                    </span>
                  )}
                  {item.name} × {item.quantity}
                </span>
                <span className="font-medium">
                  {formatCentsAsCurrency(item.amount * item.quantity)}
                </span>
              </div>
            ))}
            <div className="pt-3 border-t border-black/10 space-y-2 text-sm">
              <div className="flex justify-between text-black">
                <span>Subtotal</span>
                <span>{formatCentsAsCurrency(details.subtotal)}</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span>{formatCentsAsCurrency(details.total)}</span>
              </div>
            </div>
          </div>
        </div>

        {hasStlDownload && stlDownloadHref && !isPending && (
          <div className="bg-white rounded-xl ring-1 ring-black/10 p-6 space-y-3 text-left">
            <h2 className="text-xl font-semibold">Your print file</h2>
            <p className="text-sm text-neutral-700">
              {STL_FILES_NAME} is ready. Download the shoe you selected, slice it, and print in TPU-90A.
            </p>
            <div className="flex flex-wrap gap-3">
              {(stlDownloads.length > 0
                ? stlDownloads
                : stlDownloadHref
                  ? [{ id: "file", name: "STL", href: stlDownloadHref }]
                  : []
              ).map((file) => (
                <a
                  key={file.id}
                  href={file.href}
                  className="inline-flex items-center justify-center rounded-full bg-black px-6 py-3 text-sm font-medium text-white hover:bg-neutral-800"
                >
                  Download {file.name}
                </a>
              ))}
            </div>
          </div>
        )}

        <ComplementaryRecs
          recs={addOnRecs}
          heading="Goes with what you just ordered"
          ctaLabel="Shop now"
        />

        {details.shipping && (
          <div className="bg-white rounded-xl ring-1 ring-black/10 p-6 text-left">
            <h3 className="text-lg font-semibold mb-2">Shipping To</h3>
            <div className="text-sm space-y-1">
              <div>{details.shipping.name}</div>
              <div>{details.shipping.address.line1}</div>
              {details.shipping.address.line2 && <div>{details.shipping.address.line2}</div>}
              <div>
                {details.shipping.address.city}, {details.shipping.address.state}{" "}
                {details.shipping.address.postal_code}
              </div>
              <div>{details.shipping.address.country}</div>
            </div>
          </div>
        )}

        <div className="text-sm text-black space-y-2">
          <p>
            {hasPreOrder
              ? "Pre-order items are paid waitlist reservations. We manufacture or source them when available, then ship to the address on file."
              : hasStlDownload && !details.shipping
                ? "Your STL is a digital download — nothing ships."
              : "We're getting your order ready. For custom orders, allow up to 7 business days before shipping."}
          </p>
          <p>
            Order session: <span className="font-medium">{sessionDisplay}</span>
            {" "} | Track in your account once logged in.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {showRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center justify-center rounded-full border border-black px-5 py-2 text-sm font-medium text-black hover:bg-neutral-100"
            >
              Refresh status
            </button>
          )}
          <Link
            href="/products"
            className="inline-flex items-center justify-center rounded-full bg-black px-6 py-3 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Continue shopping
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-full px-5 py-2 text-sm font-medium text-black hover:text-black"
          >
            Need help?
          </Link>
        </div>
      </div>
    </div>
  );
}
