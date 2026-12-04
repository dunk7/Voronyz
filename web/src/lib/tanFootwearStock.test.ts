import assert from "node:assert/strict";
import { test } from "node:test";
import {
  TAN_FOOTWEAR_LIMIT,
  applyTanFootwearRemainingToVariants,
  countTanFootwearUnitsInCart,
  extractLineItemColor,
  isTanColor,
  isTanFootwearSlug,
  tanFootwearUnitsFromMetadata,
} from "./tanFootwearStock";

test("tan footwear limit is a shared pool of 3", () => {
  assert.equal(TAN_FOOTWEAR_LIMIT, 3);
});

test("footwear slug allowlist covers slides, slip-ons, dragonfly, gators, insoles", () => {
  assert.equal(isTanFootwearSlug("v3-slides"), true);
  assert.equal(isTanFootwearSlug("slip-ons"), true);
  assert.equal(isTanFootwearSlug("dragonfly"), true);
  assert.equal(isTanFootwearSlug("gators"), true);
  assert.equal(isTanFootwearSlug("voronyz-lattice-insoles"), true);
  assert.equal(isTanFootwearSlug("tpu-90a-filament"), false);
  assert.equal(isTanFootwearSlug("voronyz-oversized-tee"), false);
});

test("tan color matching is exact and case-insensitive", () => {
  assert.equal(isTanColor("tan"), true);
  assert.equal(isTanColor("Tan"), true);
  assert.equal(isTanColor("pink"), false);
  assert.equal(isTanColor("tpu-90a:tan"), false);
});

test("cart quantity sums across footwear products", () => {
  assert.equal(
    countTanFootwearUnitsInCart([
      { productSlug: "v3-slides", variantName: "tan", quantity: 2 },
      { productSlug: "slip-ons", variantName: "tan", quantity: 1 },
      { productSlug: "dragonfly", variantName: "pink", quantity: 4 },
      { productSlug: "tpu-90a-filament", variantName: "tan", quantity: 9 },
    ]),
    3
  );
});

test("order metadata counts stripe-style and nano-style tan lines", () => {
  assert.equal(
    tanFootwearUnitsFromMetadata({
      lineItems: [
        {
          productSlug: "v3-slides",
          baseColor: "tan",
          quantity: 1,
        },
        {
          productSlug: "slip-ons",
          variantName: "Tan",
          quantity: 2,
        },
        {
          productSlug: "dragonfly",
          variant: "pink",
          quantity: 1,
        },
      ],
    }),
    3
  );

  assert.equal(
    tanFootwearUnitsFromMetadata({
      lineItems: [
        {
          name: "Product",
          productSlug: "gators",
          variant: "tan",
          quantity: 1,
        },
      ],
    }),
    1
  );
});

test("cartItems backup is used only when lineItems are missing", () => {
  // lineItems present but not tan — do not also count cartItems (avoids double-count).
  assert.equal(
    tanFootwearUnitsFromMetadata({
      lineItems: [{ productSlug: "v3-slides", variantName: "pink", quantity: 1 }],
      cartItems: JSON.stringify([
        { productSlug: "v3-slides", variantName: "tan", quantity: 1 },
      ]),
    }),
    0
  );

  assert.equal(
    tanFootwearUnitsFromMetadata({
      cartItems: JSON.stringify([
        { productSlug: "v3-slides", variantName: "tan", quantity: 2 },
        { productSlug: "slip-ons", color: "tan", quantity: 1 },
      ]),
    }),
    3
  );
});

test("extractLineItemColor reads name fallback for Stripe descriptions", () => {
  assert.equal(
    extractLineItemColor({ name: "V3 Slides - Tan size 10 (Men's)" }),
    "tan"
  );
});

test("applyTanFootwearRemainingToVariants only rewrites tan stock", () => {
  const next = applyTanFootwearRemainingToVariants(
    [
      { color: "black", stock: 999 },
      { color: "tan", stock: 0 },
      { color: "pink", stock: 999 },
    ],
    2
  );
  assert.deepEqual(next, [
    { color: "black", stock: 999 },
    { color: "tan", stock: 2 },
    { color: "pink", stock: 999 },
  ]);
});
