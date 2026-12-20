import assert from "node:assert/strict";
import { test } from "node:test";
import {
  findPrivateStripeLineItemKeys,
  toStripeCheckoutLineItems,
} from "./stripeCheckoutLineItems";
import {
  applyOneFreeItemToStripeLineItems,
  getDiscountedUnitPriceCents,
} from "./discountPricing";
import { applyCelticMistBogoToStripeLineItems } from "./celticMist";

test("toStripeCheckoutLineItems strips __productSlug and __productName", () => {
  const cleaned = toStripeCheckoutLineItems([
    {
      quantity: 2,
      price_data: {
        currency: "usd",
        unit_amount: 5000,
        product_data: { name: "Recovery Air Slides - Black 10" },
      },
      __productSlug: "v3-slides",
      __productName: "Recovery Air Slides",
      __celticMistSlug: "v3-slides",
      __celticMistSize: "10",
    },
  ]);

  assert.equal(cleaned.length, 1);
  assert.deepEqual(Object.keys(cleaned[0]).sort(), ["price_data", "quantity"]);
  assert.equal(cleaned[0].quantity, 2);
  assert.equal(cleaned[0].price_data?.unit_amount, 5000);
  assert.deepEqual(findPrivateStripeLineItemKeys(cleaned), []);
});

test("multi-item FAM45 cart stays Stripe-safe after Celtic Mist pass", () => {
  const unit = getDiscountedUnitPriceCents(7500, "fam45", {
    productSlug: "v3-slides",
    productName: "Recovery Air Slides",
    slidesQuantityInCart: 3,
  });
  assert.equal(unit, 5000);

  const priced = [
    {
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: unit,
        product_data: { name: "Recovery Air Slides - Black Men's 10" },
      },
      __celticMistSlug: "v3-slides",
      __celticMistSize: "10",
      __productSlug: "v3-slides",
      __productName: "Recovery Air Slides",
    },
    {
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: unit,
        product_data: { name: "Recovery Air Slides - Black Men's 11" },
      },
      __celticMistSlug: "v3-slides",
      __celticMistSize: "11",
      __productSlug: "v3-slides",
      __productName: "Recovery Air Slides",
    },
    {
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: unit,
        product_data: { name: "Recovery Air Slides - Pink Women's 9" },
      },
      __celticMistSlug: "v3-slides",
      __celticMistSize: "9",
      __productSlug: "v3-slides",
      __productName: "Recovery Air Slides",
    },
  ];

  const afterCeltic = applyCelticMistBogoToStripeLineItems(priced);
  // Celtic Mist strips only its own keys — product meta remains until final sanitize.
  assert.ok(findPrivateStripeLineItemKeys(afterCeltic).includes("__productSlug"));

  const forStripe = toStripeCheckoutLineItems(afterCeltic);
  assert.deepEqual(findPrivateStripeLineItemKeys(forStripe), []);
  const total = forStripe.reduce(
    (sum, line) => sum + (line.price_data?.unit_amount ?? 0) * (line.quantity ?? 1),
    0
  );
  assert.equal(total, 15000);
});

test("famzero $0 line still strips private keys", () => {
  const lines = [
    {
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: 7500,
        product_data: { name: "Recovery Air Slides" },
      },
      __productSlug: "v3-slides",
      __productName: "Recovery Air Slides",
    },
  ];
  applyOneFreeItemToStripeLineItems(lines);
  assert.equal(lines[0].price_data?.unit_amount, 0);
  const cleaned = toStripeCheckoutLineItems(lines);
  assert.deepEqual(findPrivateStripeLineItemKeys(cleaned), []);
  assert.equal(cleaned[0].price_data?.unit_amount, 0);
});
