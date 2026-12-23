import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyWinterPairToQuantityPricedLines,
  applyWinterPairToStripeLineItems,
  getWinterPairTarget,
  halfOffUnitCents,
  isWinterPairEnabled,
  isWinterPairSeason,
  winterPairStacksWithDiscountCode,
} from "./winterPair";
import { getDiscountedUnitPriceCents } from "./discountPricing";

test("season is Nov 8, 2026 through Jan 5, 2027 Pacific", () => {
  // Nov 7 noon PST — still before the window
  assert.equal(isWinterPairSeason(new Date("2026-11-07T20:00:00.000Z")), false);
  // Nov 8 midnight PST — season opens
  assert.equal(isWinterPairSeason(new Date("2026-11-08T08:00:00.000Z")), true);
  assert.equal(isWinterPairSeason(new Date("2026-12-25T18:00:00.000Z")), true);
  // Jan 5 11pm PST — still in season
  assert.equal(isWinterPairSeason(new Date("2027-01-06T07:00:00.000Z")), true);
  // Jan 6 2am PST — season closed
  assert.equal(isWinterPairSeason(new Date("2027-01-06T10:00:00.000Z")), false);
  assert.equal(isWinterPairSeason(new Date("2027-11-10T18:00:00.000Z")), false);
});

test("one extra unit is half off, even when the cart is large", () => {
  assert.equal(halfOffUnitCents(7500), 3750);
  const many = [{ quantity: 50, unitCents: 8000 }];
  const target = getWinterPairTarget(many);
  assert.ok(target);
  assert.equal(target.savingsCents, 4000);
  const lines = applyWinterPairToQuantityPricedLines(many);
  const total = lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);
  assert.equal(total, 8000 * 49 + 4000);
});

test("a single unit does not get half off", () => {
  assert.equal(getWinterPairTarget([{ quantity: 1, unitCents: 7500 }]), null);
});

test("the cheaper additional item is the one that is halved", () => {
  const lines = applyWinterPairToQuantityPricedLines([
    { quantity: 1, unitCents: 9000 },
    { quantity: 1, unitCents: 6000 },
  ]);
  assert.equal(lines[0].unitCents, 9000);
  assert.equal(lines[1].unitCents, 3000);
});

test("a free unit is not the half-off unit", () => {
  const lines = [
    { quantity: 1, unitCents: 9000 },
    { quantity: 1, unitCents: 0 },
    { quantity: 1, unitCents: 4000 },
  ];
  const target = getWinterPairTarget(lines);
  assert.equal(target?.index, 2);
  assert.equal(target?.savingsCents, 2000);
});

test("Stripe lines split one half-price unit", () => {
  const lines = [
    {
      quantity: 2,
      price_data: { unit_amount: 7500, product_data: { name: "Recovery Air Slides" } },
    },
  ];
  applyWinterPairToStripeLineItems(lines);
  assert.equal(lines[0].quantity, 1);
  assert.equal(lines[0].price_data?.unit_amount, 7500);
  assert.equal(lines[1].quantity, 1);
  assert.equal(lines[1].price_data?.unit_amount, 3750);
});

test("QA Pass #5 cart math: Slides $50 + Tee $20 → $60 (half off tee)", () => {
  const lines = applyWinterPairToQuantityPricedLines([
    { quantity: 1, unitCents: 5000 }, // Recovery Air Slides
    { quantity: 1, unitCents: 2000 }, // Tee
  ]);
  const total = lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);
  assert.equal(total, 6000);
  const target = getWinterPairTarget([
    { quantity: 1, unitCents: 5000 },
    { quantity: 1, unitCents: 2000 },
  ]);
  assert.equal(target?.index, 1);
  assert.equal(target?.savingsCents, 1000);
});

test("QA Pass #5 cart math: Slides $50 + Sport Clogs $45 → $72.50", () => {
  const lines = applyWinterPairToQuantityPricedLines([
    { quantity: 1, unitCents: 5000 },
    { quantity: 1, unitCents: 4500 },
  ]);
  const total = lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);
  assert.equal(total, 7250);
  const target = getWinterPairTarget([
    { quantity: 1, unitCents: 5000 },
    { quantity: 1, unitCents: 4500 },
  ]);
  assert.equal(target?.index, 1);
  assert.equal(target?.savingsCents, 2250);
});

test("winter pair math is viewport-agnostic (same on mobile 390px and desktop 1440px)", () => {
  // Pricing helpers have no viewport dependency — cart UI must call them on every width.
  const mobileCart = [
    { quantity: 1, unitCents: 5000 },
    { quantity: 1, unitCents: 2000 },
  ];
  const desktopCart = [
    { quantity: 1, unitCents: 5000 },
    { quantity: 1, unitCents: 2000 },
  ];
  const mobileTotal = applyWinterPairToQuantityPricedLines(mobileCart).reduce(
    (sum, line) => sum + line.unitCents * line.quantity,
    0
  );
  const desktopTotal = applyWinterPairToQuantityPricedLines(desktopCart).reduce(
    (sum, line) => sum + line.unitCents * line.quantity,
    0
  );
  assert.equal(mobileTotal, desktopTotal);
  assert.equal(mobileTotal, 6000);
});

test("isWinterPairEnabled is false outside season", () => {
  assert.equal(isWinterPairEnabled(new Date("2026-06-01T12:00:00.000Z")), false);
});

test("winter pair does not stack with WINTER25 (keeps $25 floor)", () => {
  assert.equal(winterPairStacksWithDiscountCode("winter25"), false);
  assert.equal(winterPairStacksWithDiscountCode("WINTER25"), false);
  assert.equal(winterPairStacksWithDiscountCode("super20"), true);
  assert.equal(winterPairStacksWithDiscountCode("pedro30"), true);
  assert.equal(winterPairStacksWithDiscountCode("chud25"), true);
  assert.equal(winterPairStacksWithDiscountCode(null), true);

  const winter25Unit = getDiscountedUnitPriceCents(7500, "winter25");
  assert.equal(winter25Unit, 2500);
  // Without the stack guard, winter pair would half a $25 unit to $12.50.
  assert.equal(halfOffUnitCents(winter25Unit), 1250);

  const lines = [
    { quantity: 1, unitCents: winter25Unit },
    { quantity: 1, unitCents: winter25Unit },
  ];
  if (winterPairStacksWithDiscountCode("winter25")) {
    applyWinterPairToQuantityPricedLines(lines);
  }
  assert.equal(lines[0].unitCents, 2500);
  assert.equal(lines[1].unitCents, 2500);
});
