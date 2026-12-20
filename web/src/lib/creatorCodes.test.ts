import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyCreatorDepositToQuantityPricedLines,
  applyCreatorDepositToStripeLineItems,
  CREATOR_DEPOSIT_CENTS,
  generateCreatorCodeValue,
  getCreatorDepositOffCents,
  looksLikeCreatorCode,
  normalizeCreatorCode,
} from "./creatorCodes";

test("normalizeCreatorCode uppercases and trims", () => {
  assert.equal(normalizeCreatorCode("  creator-ab12cd  "), "CREATOR-AB12CD");
  assert.equal(normalizeCreatorCode(""), null);
  assert.equal(normalizeCreatorCode(null), null);
});

test("looksLikeCreatorCode accepts CREATOR-XXXXXX shape", () => {
  assert.equal(looksLikeCreatorCode("CREATOR-A1B2C3D4"), true);
  assert.equal(looksLikeCreatorCode("creator-a1b2c3d4"), true);
  assert.equal(looksLikeCreatorCode("FAMZERO"), false);
  assert.equal(looksLikeCreatorCode("PINK2"), false);
  assert.equal(looksLikeCreatorCode("CREATOR-"), false);
  assert.equal(looksLikeCreatorCode("CREATOR-AB"), false);
});

test("generateCreatorCodeValue is hard to guess", () => {
  const a = generateCreatorCodeValue();
  const b = generateCreatorCodeValue();
  assert.match(a, /^CREATOR-[A-Z0-9]{8}$/);
  assert.match(b, /^CREATOR-[A-Z0-9]{8}$/);
  assert.notEqual(a, b);
});

test("creator deposit prices exactly one slides unit at $10", () => {
  const lines = [
    {
      productSlug: "v3-slides",
      productName: "Recovery Air Slides",
      quantity: 2,
      unitCents: 7500,
    },
    {
      productSlug: "dragonfly",
      productName: "Dragonfly",
      quantity: 1,
      unitCents: 12000,
    },
  ];
  applyCreatorDepositToQuantityPricedLines(lines);
  assert.equal(lines.length, 3);
  assert.equal(lines[0]!.quantity, 1);
  assert.equal(lines[0]!.unitCents, 7500);
  assert.equal(lines[1]!.quantity, 1);
  assert.equal(lines[1]!.unitCents, CREATOR_DEPOSIT_CENTS);
  assert.equal(lines[2]!.productSlug, "dragonfly");
  assert.equal(lines[2]!.unitCents, 12000);
});

test("creator deposit on a single slides pair", () => {
  const lines = [
    {
      productSlug: "v3-slides",
      quantity: 1,
      unitCents: 7500,
    },
  ];
  applyCreatorDepositToQuantityPricedLines(lines);
  assert.equal(lines.length, 1);
  assert.equal(lines[0]!.unitCents, CREATOR_DEPOSIT_CENTS);
});

test("creator deposit does not alter non-slides carts", () => {
  const lines = [
    { productSlug: "dragonfly", quantity: 1, unitCents: 12000 },
  ];
  applyCreatorDepositToQuantityPricedLines(lines);
  assert.equal(lines[0]!.unitCents, 12000);
});

test("getCreatorDepositOffCents is base minus $10 for one pair", () => {
  assert.equal(
    getCreatorDepositOffCents([
      { productSlug: "v3-slides", quantity: 1, unitCents: 7500 },
      { productSlug: "dragonfly", quantity: 1, unitCents: 12000 },
    ]),
    6500
  );
  assert.equal(
    getCreatorDepositOffCents([
      { productSlug: "dragonfly", quantity: 1, unitCents: 12000 },
    ]),
    0
  );
});

test("Stripe line-item deposit rewrite", () => {
  const lineItems = [
    {
      quantity: 1,
      __productSlug: "v3-slides",
      __productName: "Recovery Air Slides",
      price_data: {
        unit_amount: 7500,
        product_data: { name: "Recovery Air Slides - Black 10" },
      },
    },
    {
      quantity: 1,
      __productSlug: "dragonfly",
      price_data: {
        unit_amount: 12000,
        product_data: { name: "Dragonfly" },
      },
    },
  ];
  applyCreatorDepositToStripeLineItems(lineItems);
  assert.equal(lineItems[0]!.price_data!.unit_amount, CREATOR_DEPOSIT_CENTS);
  assert.equal(lineItems[1]!.price_data!.unit_amount, 12000);
  assert.match(
    lineItems[0]!.price_data!.product_data!.description || "",
    /deposit/i
  );
});
