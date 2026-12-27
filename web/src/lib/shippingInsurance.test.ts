import assert from "node:assert/strict";
import { test } from "node:test";
import { STL_FILES_SLUG } from "./stlFiles";
import {
  DEFAULT_SHIPPING_INSURANCE,
  SHIPPING_INSURANCE_CENTS_PER_ITEM,
  SHIPPING_INSURANCE_PRODUCT_NAME,
  buildShippingInsuranceLineItem,
  cartHasInsurableItems,
  cartNeedsShippingAddress,
  getInsurableItemQuantity,
  getShippingInsuranceCents,
  getShippingInsuranceCheckoutState,
  isInsurableCartItem,
  isShippingInsuranceRequested,
  resolveStoredShippingInsurance,
} from "./shippingInsurance";

test("digital STL carts skip shipping and insurance", () => {
  const stl = { productSlug: STL_FILES_SLUG, quantity: 1 };
  assert.equal(isInsurableCartItem(stl), false);
  assert.equal(cartHasInsurableItems([stl]), false);
  assert.equal(cartNeedsShippingAddress([stl]), false);
});

test("filament still needs a shipping address", () => {
  const filament = { productSlug: "tpu-90a-filament", quantity: 1 };
  assert.equal(cartNeedsShippingAddress([filament]), true);
  assert.equal(cartHasInsurableItems([filament]), true);
});

test("mixed filament + STL still ships the spool", () => {
  const items = [
    { productSlug: STL_FILES_SLUG, quantity: 1 },
    { productSlug: "tpu-90a-filament", quantity: 1 },
  ];
  assert.equal(cartNeedsShippingAddress(items), true);
});

test("shipping insurance defaults to off (opt-in only)", () => {
  assert.equal(DEFAULT_SHIPPING_INSURANCE, false);
  assert.equal(resolveStoredShippingInsurance(undefined), false);
  assert.equal(resolveStoredShippingInsurance(null), false);
  assert.equal(resolveStoredShippingInsurance(false), false);
  assert.equal(resolveStoredShippingInsurance("false"), false);
  assert.equal(resolveStoredShippingInsurance(0), false);
  assert.equal(resolveStoredShippingInsurance(""), false);
  assert.equal(resolveStoredShippingInsurance({}), false);
  assert.equal(resolveStoredShippingInsurance([]), false);
  // Stale / ambiguous persisted values must never auto-enable.
  assert.equal(resolveStoredShippingInsurance("yes"), false);
  assert.equal(resolveStoredShippingInsurance("on"), false);
  assert.equal(isShippingInsuranceRequested(undefined), false);
  assert.equal(isShippingInsuranceRequested(null), false);
});

test("explicit opt-in values are recognized", () => {
  assert.equal(resolveStoredShippingInsurance(true), true);
  assert.equal(resolveStoredShippingInsurance("true"), true);
  assert.equal(resolveStoredShippingInsurance(1), true);
  assert.equal(resolveStoredShippingInsurance("1"), true);
  assert.equal(isShippingInsuranceRequested(true), true);
});

test("unchecked cart totals and checkout state exclude insurance", () => {
  const items = [
    { productSlug: "v3-slides", quantity: 2 },
    { productSlug: STL_FILES_SLUG, quantity: 1 },
  ];
  assert.equal(getInsurableItemQuantity(items), 2);
  assert.equal(getShippingInsuranceCents(items), 2 * SHIPPING_INSURANCE_CENTS_PER_ITEM);

  for (const requested of [undefined, null, false, "false", 0, "", DEFAULT_SHIPPING_INSURANCE]) {
    const state = getShippingInsuranceCheckoutState(items, requested);
    assert.equal(state.enabled, false);
    assert.equal(state.quantity, 0);
    assert.equal(state.cents, 0);
    assert.equal(state.lineItem, null);
  }
});

test("opted-in cart includes insurance fee and line item", () => {
  const items = [{ productSlug: "v3-slides", quantity: 2 }];
  const state = getShippingInsuranceCheckoutState(items, true);
  assert.equal(state.enabled, true);
  assert.equal(state.quantity, 2);
  assert.equal(state.cents, 4000);
  assert.ok(state.lineItem);
  assert.equal(state.lineItem?.name, SHIPPING_INSURANCE_PRODUCT_NAME);
  assert.equal(state.lineItem?.quantity, 2);
  assert.equal(state.lineItem?.unitCents, SHIPPING_INSURANCE_CENTS_PER_ITEM);
  assert.deepEqual(state.lineItem, buildShippingInsuranceLineItem(2));
});

test("opt-in with only digital/pickup items still yields no insurance charge", () => {
  const items = [
    { productSlug: STL_FILES_SLUG, quantity: 3 },
    { productSlug: "v3-slides", quantity: 1, fulfillment: "pickup" },
  ];
  const state = getShippingInsuranceCheckoutState(items, true);
  assert.equal(state.enabled, false);
  assert.equal(state.cents, 0);
  assert.equal(state.lineItem, null);
});

test("missing stored preference behaves like a fresh cart (off)", () => {
  // Simulates localStorage cart JSON without shippingInsurance key.
  const stored = { items: [{ productSlug: "v3-slides", quantity: 1 }], discountCode: null };
  const requested = (stored as { shippingInsurance?: unknown }).shippingInsurance;
  assert.equal(resolveStoredShippingInsurance(requested), false);
  const state = getShippingInsuranceCheckoutState(stored.items, requested);
  assert.equal(state.enabled, false);
  assert.equal(state.cents, 0);
});
