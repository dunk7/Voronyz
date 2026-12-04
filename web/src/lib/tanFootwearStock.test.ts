import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BISQUE_COLOR,
  BISQUE_DISPLAY_NAME,
  BISQUE_FOOTWEAR_IMAGES,
  isBisqueColorKey,
} from "./bisqueFootwear";
import {
  TAN_FOOTWEAR_LIMIT,
  applyTanFootwearRemainingToVariants,
  countTanFootwearUnitsInCart,
  extractLineItemColor,
  isTanColor,
  isTanFootwearSlug,
  tanFootwearUnitsFromMetadata,
} from "./tanFootwearStock";

test("Bisque footwear limit is a shared pool of 3", () => {
  assert.equal(TAN_FOOTWEAR_LIMIT, 3);
  assert.equal(BISQUE_COLOR, "bisque");
  assert.equal(BISQUE_DISPLAY_NAME, "Bisque");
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

test("Bisque matching accepts bisque and legacy tan keys", () => {
  assert.equal(isTanColor("bisque"), true);
  assert.equal(isTanColor("Bisque"), true);
  assert.equal(isTanColor("tan"), true);
  assert.equal(isTanColor("Tan"), true);
  assert.equal(isBisqueColorKey("bisque"), true);
  assert.equal(isBisqueColorKey("tan"), true);
  assert.equal(isTanColor("pink"), false);
  assert.equal(isTanColor("tpu-90a:tan"), false);
});

test("cart quantity sums Bisque across footwear products", () => {
  assert.equal(
    countTanFootwearUnitsInCart([
      { productSlug: "v3-slides", variantName: "bisque", quantity: 2 },
      { productSlug: "slip-ons", variantName: "tan", quantity: 1 },
      { productSlug: "dragonfly", variantName: "pink", quantity: 4 },
      { productSlug: "tpu-90a-filament", variantName: "tan", quantity: 9 },
    ]),
    3
  );
});

test("order metadata counts stripe-style and nano-style Bisque lines", () => {
  assert.equal(
    tanFootwearUnitsFromMetadata({
      lineItems: [
        {
          productSlug: "v3-slides",
          baseColor: "bisque",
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
          variant: "bisque",
          quantity: 1,
        },
      ],
    }),
    1
  );
});

test("cartItems backup is used only when lineItems are missing", () => {
  assert.equal(
    tanFootwearUnitsFromMetadata({
      lineItems: [{ productSlug: "v3-slides", variantName: "pink", quantity: 1 }],
      cartItems: JSON.stringify([
        { productSlug: "v3-slides", variantName: "bisque", quantity: 1 },
      ]),
    }),
    0
  );

  assert.equal(
    tanFootwearUnitsFromMetadata({
      cartItems: JSON.stringify([
        { productSlug: "v3-slides", variantName: "bisque", quantity: 2 },
        { productSlug: "slip-ons", color: "tan", quantity: 1 },
      ]),
    }),
    3
  );
});

test("extractLineItemColor reads name fallback for Stripe descriptions", () => {
  assert.equal(
    extractLineItemColor({ name: "V3 Slides - Bisque size 10 (Men's)" }),
    "bisque"
  );
});

test("applyTanFootwearRemainingToVariants only rewrites Bisque stock", () => {
  const next = applyTanFootwearRemainingToVariants(
    [
      { color: "black", stock: 999 },
      { color: "bisque", stock: 0 },
      { color: "pink", stock: 999 },
    ],
    2
  );
  assert.deepEqual(next, [
    { color: "black", stock: 999 },
    { color: "bisque", stock: 2 },
    { color: "pink", stock: 999 },
  ]);
});

test("every footwear product has a Bisque product photo", () => {
  for (const slug of [
    "v3-slides",
    "slip-ons",
    "dragonfly",
    "gators",
    "voronyz-lattice-insoles",
  ]) {
    assert.ok(
      (BISQUE_FOOTWEAR_IMAGES[slug]?.length ?? 0) > 0,
      `${slug} needs Bisque photos`
    );
  }
});
