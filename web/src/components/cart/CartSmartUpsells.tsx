"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatCentsAsCurrency } from "@/lib/money";
import {
  getCartSmartUpsells,
  STL_FILES_NAME,
  STL_FILES_PRICE_CENTS,
  STL_FILES_SLUG,
  type CartUpsellLine,
} from "@/lib/cartSmartUpsells";
import { trackAddToCart } from "@/lib/analyticsClient";

type CartItemLike = CartUpsellLine & {
  id?: string;
  variantId?: string;
  quantity?: number;
  priceCents?: number;
  image?: string;
  variant?: { name: string };
  attributes?: { size?: string | number; color?: string };
  productSlug?: string;
  productName?: string;
};

type CartData = {
  items: CartItemLike[];
  discountCode?: string | null;
  shippingInsurance?: boolean;
};

function readCart(): CartData {
  try {
    const raw = localStorage.getItem("cart");
    if (!raw) return { items: [], discountCode: null };
    const parsed = JSON.parse(raw) as CartData;
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      discountCode: parsed.discountCode ?? null,
      shippingInsurance: parsed.shippingInsurance,
    };
  } catch {
    return { items: [], discountCode: null };
  }
}

function writeCart(cart: CartData) {
  localStorage.setItem("cart", JSON.stringify(cart));
  window.dispatchEvent(new Event("cartUpdated"));
}

type CartSmartUpsellsProps = {
  items: CartItemLike[];
  onCartChange: () => void;
};

export default function CartSmartUpsells({
  items,
  onCartChange,
}: CartSmartUpsellsProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const upsells = useMemo(
    () =>
      getCartSmartUpsells(
        items.map((it) => ({
          productSlug: it.productSlug,
          productName: it.productName,
          name: it.productName,
          variantName: it.variant?.name,
        })),
      ),
    [items],
  );

  if (upsells.length === 0) return null;

  function addCelticMist(upsell: Extract<(typeof upsells)[number], { kind: "celtic-mist" }>) {
    setBusy("celtic-mist");
    try {
      const cart = readCart();
      const already = cart.items.some(
        (item) =>
          item.productSlug === upsell.slug ||
          (item.productName || "").toLowerCase().includes("emerald rain"),
      );
      if (!already) {
        cart.items.push({
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          productName: upsell.name,
          image: upsell.image,
          variantId: upsell.variantSku,
          quantity: 1,
          priceCents: upsell.priceCents,
          variant: { name: upsell.noteLabel.toLowerCase() },
          attributes: { size: upsell.size },
          productSlug: upsell.slug,
        });
        writeCart(cart);
        trackAddToCart(upsell.slug, { size: upsell.size, quantity: 1, source: "cart-upsell" });
      }
      onCartChange();
    } finally {
      setBusy(null);
    }
  }

  function addRemainingStls(
    upsell: Extract<(typeof upsells)[number], { kind: "stl-remaining" }>,
  ) {
    setBusy("stl-remaining");
    try {
      const cart = readCart();
      for (const shoe of upsell.missingShoes) {
        const exists = cart.items.some(
          (item) =>
            item.productSlug === STL_FILES_SLUG &&
            (item.variant?.name === shoe.name ||
              item.variant?.name === shoe.id ||
              item.attributes?.color === shoe.id),
        );
        if (exists) continue;
        cart.items.push({
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          productName: STL_FILES_NAME,
          image: shoe.image,
          variantId: `STL-${shoe.id.toUpperCase()}`,
          quantity: 1,
          priceCents: STL_FILES_PRICE_CENTS,
          variant: { name: shoe.name },
          attributes: { size: "Download", color: shoe.id },
          productSlug: STL_FILES_SLUG,
        });
        trackAddToCart(STL_FILES_SLUG, {
          color: shoe.id,
          quantity: 1,
          source: "cart-upsell-stl",
        });
      }
      writeCart(cart);
      onCartChange();
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="space-y-3" aria-label="Suggested add-ons">
      {upsells.map((upsell) => {
        if (upsell.kind === "celtic-mist") {
          return (
            <div
              key="celtic-mist"
              className="flex gap-3 border border-black/10 bg-white p-3"
            >
              <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden bg-neutral-100">
                <Image
                  src={upsell.image}
                  alt={`${upsell.name} — Celtic Mist`}
                  fill
                  className="object-contain p-1"
                  sizes="64px"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-neutral-900 truncate">
                  {upsell.name}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500">{upsell.reason}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-sm tabular-nums text-neutral-700">
                    {formatCentsAsCurrency(upsell.priceCents)}
                  </span>
                  <button
                    type="button"
                    disabled={busy === "celtic-mist"}
                    onClick={() => addCelticMist(upsell)}
                    className="inline-flex h-9 items-center rounded-full bg-black px-4 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-60"
                  >
                    {busy === "celtic-mist" ? "Adding…" : "Add"}
                  </button>
                </div>
              </div>
            </div>
          );
        }

        const totalCents = upsell.missingShoes.reduce(
          (sum, shoe) => sum + shoe.priceCents,
          0,
        );
        return (
          <div
            key="stl-remaining"
            className="border border-black/10 bg-white p-3 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-neutral-900">
                  {upsell.reason}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {upsell.missingShoes.map((s) => s.name).join(" · ")}
                </p>
              </div>
              <span className="text-sm tabular-nums text-neutral-700 whitespace-nowrap">
                {formatCentsAsCurrency(totalCents)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy === "stl-remaining"}
                onClick={() => addRemainingStls(upsell)}
                className="inline-flex h-9 items-center rounded-full bg-black px-4 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-60"
              >
                {busy === "stl-remaining" ? "Adding…" : "Add remaining STLs"}
              </button>
              <Link
                href={upsell.finishedPairsHref}
                className="inline-flex h-9 items-center rounded-full px-4 text-xs font-medium text-neutral-800 ring-1 ring-black/10 hover:bg-neutral-50"
              >
                No printer? Shop finished pairs
              </Link>
            </div>
          </div>
        );
      })}
    </section>
  );
}
