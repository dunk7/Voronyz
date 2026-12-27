import assert from "node:assert/strict";
import { test } from "node:test";
import { STL_FILES_SLUG } from "./stlFiles";
import { cartNeedsShippingAddress, itemNeedsShipping } from "./cartShipping";

test("digital STL carts skip shipping address", () => {
  const stl = { productSlug: STL_FILES_SLUG, quantity: 1 };
  assert.equal(itemNeedsShipping(stl), false);
  assert.equal(cartNeedsShippingAddress([stl]), false);
});

test("filament still needs a shipping address", () => {
  const filament = { productSlug: "tpu-90a-filament", quantity: 1 };
  assert.equal(cartNeedsShippingAddress([filament]), true);
  assert.equal(itemNeedsShipping(filament), true);
});

test("mixed filament + STL still ships the spool", () => {
  const items = [
    { productSlug: STL_FILES_SLUG, quantity: 1 },
    { productSlug: "tpu-90a-filament", quantity: 1 },
  ];
  assert.equal(cartNeedsShippingAddress(items), true);
});

test("pickup fulfillment does not need a shipping address", () => {
  const pickup = {
    productSlug: "v3-slides",
    quantity: 1,
    attributes: { fulfillment: "pickup" },
  };
  assert.equal(itemNeedsShipping(pickup), false);
  assert.equal(cartNeedsShippingAddress([pickup]), false);
});
