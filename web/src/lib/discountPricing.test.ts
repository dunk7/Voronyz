import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyOneFreeItemToQuantityPricedLines,
  applyOneFreeItemToStripeLineItems,
  applyTonight10ToQuantityPricedLines,
  applyTonight10ToStripeLineItems,
  countSlidesQuantityInCart,
  getDiscountCodeDescription,
  getDiscountCodeShopperDescription,
  getDiscountedUnitPriceCents,
  getOneFreeItemLineIndex,
  getOneFreeItemOffCents,
  getTonight10OffCents,
  getTonight10SlidesLineIndex,
  isOneItemFreeDiscountCode,
  isPink2GroupDealCode,
  isDrop10DiscountCode,
  isTonight10DiscountCode,
  isValidDiscountCode,
  drop10UnitCents,
  DROP10_DISCOUNT_CODE,
  PINK2_MIN_SLIDES_PAIRS,
  PINK2_SLIDES_UNIT_CENTS,
  TONIGHT10_DISCOUNT_CODE,
  TONIGHT10_OFF_CENTS,
  tonight10UnitCents,
  VALID_DISCOUNT_CODES,
} from "./discountPricing";

test("famzero is a live catalog code", () => {
  assert.equal(isValidDiscountCode("FAMZERO"), true);
  assert.equal(isValidDiscountCode("famzero"), true);
  assert.ok((VALID_DISCOUNT_CODES as readonly string[]).includes("famzero"));
  assert.equal(getDiscountCodeDescription("famzero"), "One item completely free");
  assert.equal(isOneItemFreeDiscountCode("famzero"), true);
  assert.equal(isOneItemFreeDiscountCode("fam45"), false);
});

test("winter25 is a fixed $25 unit price for any item", () => {
  assert.equal(isValidDiscountCode("WINTER25"), true);
  assert.equal(isValidDiscountCode("winter25"), true);
  assert.ok((VALID_DISCOUNT_CODES as readonly string[]).includes("winter25"));
  assert.equal(getDiscountCodeDescription("winter25"), "$25 fixed unit price");
  assert.equal(getDiscountCodeShopperDescription("winter25"), "All items just $25 each");
  assert.equal(getDiscountedUnitPriceCents(7500, "winter25"), 2500);
  assert.equal(getDiscountedUnitPriceCents(5000, "WINTER25"), 2500);
  assert.equal(
    getDiscountedUnitPriceCents(7500, "winter25", { productSlug: "dragonfly" }),
    2500
  );
  assert.equal(
    getDiscountedUnitPriceCents(7500, "winter25", {
      productSlug: "v3-slides",
      productName: "Recovery Air Slides",
    }),
    2500
  );
});

test("pink2 prices any quantity of slides at $60 each", () => {
  assert.equal(isValidDiscountCode("PINK2"), true);
  assert.equal(isValidDiscountCode("pink2"), true);
  assert.ok((VALID_DISCOUNT_CODES as readonly string[]).includes("pink2"));
  assert.equal(isPink2GroupDealCode("pink2"), true);
  assert.equal(PINK2_MIN_SLIDES_PAIRS, 1);
  assert.equal(PINK2_SLIDES_UNIT_CENTS, 6000);
  assert.equal(getDiscountCodeDescription("pink2"), "PINK2: slides $60 each");
  assert.equal(
    getDiscountCodeShopperDescription("pink2"),
    "PINK2: slides $60 each"
  );

  // One pair unlocks $60.
  assert.equal(
    getDiscountedUnitPriceCents(7500, "pink2", {
      productSlug: "v3-slides",
      productName: "Recovery Air Slides",
      slidesQuantityInCart: 1,
    }),
    6000
  );

  assert.equal(
    getDiscountedUnitPriceCents(7500, "pink2", {
      productSlug: "v3-slides",
      productName: "Recovery Air Slides",
      slidesQuantityInCart: 2,
    }),
    6000
  );
  assert.equal(
    getDiscountedUnitPriceCents(7500, "PINK2", {
      productSlug: "v3-slides",
      slidesQuantityInCart: 3,
    }),
    6000
  );

  // Non-slides stay full price even with slides in cart.
  assert.equal(
    getDiscountedUnitPriceCents(16000, "pink2", {
      productSlug: "dragonfly",
      slidesQuantityInCart: 2,
    }),
    16000
  );

  assert.equal(
    countSlidesQuantityInCart([
      { productSlug: "v3-slides", quantity: 1 },
      { productSlug: "dragonfly", quantity: 2 },
      { productSlug: "v3-slides", productName: "Recovery Air Slides", quantity: 1 },
    ]),
    2
  );
});

test("existing fixed-price catalog codes keep their unit prices", () => {
  assert.equal(getDiscountedUnitPriceCents(7500, "super20"), 2000);
  assert.equal(getDiscountedUnitPriceCents(7500, "pedro30"), 3000);
  assert.equal(getDiscountedUnitPriceCents(7500, "chud25"), 5000);
  assert.equal(getDiscountedUnitPriceCents(7500, "superdeal35"), 3500);
  assert.equal(getDiscountedUnitPriceCents(7500, "maximus27"), 3200);
  assert.equal(getDiscountedUnitPriceCents(7500, "fam45"), 5000);
  assert.equal(getDiscountedUnitPriceCents(7500, "nicole50"), 5000);
  assert.equal(getDiscountedUnitPriceCents(7500, "andy50"), 5000);
});

test("famzero does not rewrite every unit price", () => {
  assert.equal(getDiscountedUnitPriceCents(7500, "famzero"), 7500);
  assert.equal(getDiscountedUnitPriceCents(5000, "famzero"), 5000);
});

test("FAM45 prices a 3-slide cart at $50 each ($150 total)", () => {
  const lines = [
    { productSlug: "v3-slides", productName: "Recovery Air Slides", quantity: 1, base: 7500 },
    { productSlug: "v3-slides", productName: "Recovery Air Slides", quantity: 1, base: 7500 },
    { productSlug: "v3-slides", productName: "Recovery Air Slides", quantity: 1, base: 7500 },
  ];
  const slidesQuantityInCart = countSlidesQuantityInCart(lines);
  assert.equal(slidesQuantityInCart, 3);
  const total = lines.reduce(
    (sum, line) =>
      sum +
      getDiscountedUnitPriceCents(line.base, "fam45", {
        productSlug: line.productSlug,
        productName: line.productName,
        slidesQuantityInCart,
      }) *
        line.quantity,
    0
  );
  assert.equal(total, 15000);
});

test("super20 and winter25 keep multi-item fixed unit prices", () => {
  assert.equal(getDiscountedUnitPriceCents(7500, "super20"), 2000);
  assert.equal(getDiscountedUnitPriceCents(7500, "winter25"), 2500);
  assert.equal(
    getDiscountedUnitPriceCents(7500, "winter25") * 3,
    7500
  );
});

test("famzero takes one highest-priced unit off the order", () => {
  assert.equal(getOneFreeItemOffCents([7500, 5000, 7500]), 7500);
  assert.equal(getOneFreeItemOffCents([2000, 2000]), 2000);
  assert.equal(getOneFreeItemOffCents([]), 0);
  assert.equal(getOneFreeItemLineIndex([5000, 7500, 7500]), 1);
});

test("qty 1 line becomes free; extra units stay full price", () => {
  const single = applyOneFreeItemToQuantityPricedLines([
    { quantity: 1, unitCents: 7500 },
    { quantity: 1, unitCents: 5000 },
  ]);
  assert.equal(single[0].unitCents, 0);
  assert.equal(single[1].unitCents, 5000);

  const stacked = applyOneFreeItemToQuantityPricedLines([
    { quantity: 3, unitCents: 7500 },
  ]);
  assert.equal(stacked.length, 2);
  assert.equal(stacked[0].quantity, 2);
  assert.equal(stacked[0].unitCents, 7500);
  assert.equal(stacked[1].quantity, 1);
  assert.equal(stacked[1].unitCents, 0);

  const total = stacked.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);
  assert.equal(total, 7500 * 2);
});

test("Stripe line items split one free unit and leave insurance-priced lines alone if applied first", () => {
  const lines = [
    {
      quantity: 2,
      price_data: {
        unit_amount: 7500,
        product_data: { name: "Slides" },
      },
    },
  ];
  applyOneFreeItemToStripeLineItems(lines);
  assert.equal(lines[0].quantity, 1);
  assert.equal(lines[0].price_data?.unit_amount, 7500);
  assert.equal(lines[1].quantity, 1);
  assert.equal(lines[1].price_data?.unit_amount, 0);
});

test("tonight10 is a live catalog code with $10-off-one-pair copy", () => {
  assert.equal(isValidDiscountCode("TONIGHT10"), true);
  assert.equal(isValidDiscountCode("tonight10"), true);
  assert.ok((VALID_DISCOUNT_CODES as readonly string[]).includes("tonight10"));
  assert.equal(TONIGHT10_DISCOUNT_CODE, "tonight10");
  assert.equal(TONIGHT10_OFF_CENTS, 1000);
  assert.equal(isTonight10DiscountCode("TONIGHT10"), true);
  assert.equal(isTonight10DiscountCode("famzero"), false);
  assert.equal(
    getDiscountCodeDescription("tonight10"),
    "$10 off one pair of slides"
  );
  assert.equal(
    getDiscountCodeShopperDescription("tonight10"),
    "$10 off one pair of slides"
  );
});

test("drop10 is a live catalog code with 10% off footwear", () => {
  assert.equal(isValidDiscountCode("DROP10"), true);
  assert.ok((VALID_DISCOUNT_CODES as readonly string[]).includes("drop10"));
  assert.equal(DROP10_DISCOUNT_CODE, "drop10");
  assert.equal(isDrop10DiscountCode("DROP10"), true);
  assert.equal(drop10UnitCents(7500), 6750);
  assert.equal(
    getDiscountedUnitPriceCents(7500, "drop10", {
      productSlug: "v3-slides",
      productName: "Recovery Air Slides",
    }),
    6750,
  );
  assert.equal(
    getDiscountedUnitPriceCents(11000, "drop10", { productSlug: "slip-ons" }),
    9900,
  );
  assert.equal(
    getDiscountedUnitPriceCents(950, "drop10", {
      productSlug: "emerald-rain-freshening-mist",
    }),
    950,
    "Celtic Mist is not footwear — DROP10 should not apply",
  );
  assert.equal(getDiscountCodeDescription("drop10"), "10% off footwear");
  assert.equal(
    getDiscountCodeShopperDescription("drop10"),
    "10% off your first pair",
  );
});

test("tonight10 does not rewrite every unit price", () => {
  assert.equal(getDiscountedUnitPriceCents(7500, "tonight10"), 7500);
  assert.equal(
    getDiscountedUnitPriceCents(7500, "tonight10", {
      productSlug: "v3-slides",
      productName: "Recovery Air Slides",
    }),
    7500
  );
  assert.equal(tonight10UnitCents(7500), 6500);
  assert.equal(tonight10UnitCents(1000), 0);
  assert.equal(tonight10UnitCents(500), 0);
});

test("tonight10 prices exactly one slides unit $10 off (qty split)", () => {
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
  applyTonight10ToQuantityPricedLines(lines);
  assert.equal(lines.length, 3);
  assert.equal(lines[0]!.quantity, 1);
  assert.equal(lines[0]!.unitCents, 7500);
  assert.equal(lines[1]!.quantity, 1);
  assert.equal(lines[1]!.unitCents, 6500);
  assert.equal(lines[2]!.productSlug, "dragonfly");
  assert.equal(lines[2]!.unitCents, 12000);

  const total = lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);
  assert.equal(total, 7500 + 6500 + 12000);
});

test("tonight10 on a single $75 slides pair becomes $65", () => {
  const lines = [
    {
      productSlug: "v3-slides",
      quantity: 1,
      unitCents: 7500,
    },
  ];
  applyTonight10ToQuantityPricedLines(lines);
  assert.equal(lines.length, 1);
  assert.equal(lines[0]!.unitCents, 6500);
});

test("tonight10 does not alter non-slides carts", () => {
  const lines = [
    { productSlug: "dragonfly", quantity: 1, unitCents: 12000 },
  ];
  applyTonight10ToQuantityPricedLines(lines);
  assert.equal(lines[0]!.unitCents, 12000);
  assert.equal(
    getTonight10OffCents([
      { productSlug: "dragonfly", quantity: 1, unitCents: 12000 },
    ]),
    0
  );
});

test("getTonight10OffCents is $10 for one slides pair", () => {
  assert.equal(
    getTonight10OffCents([
      { productSlug: "v3-slides", quantity: 2, unitCents: 7500 },
      { productSlug: "dragonfly", quantity: 1, unitCents: 12000 },
    ]),
    1000
  );
  assert.equal(
    getTonight10SlidesLineIndex([
      { productSlug: "dragonfly", quantity: 1 },
      { productSlug: "v3-slides", quantity: 1 },
    ]),
    1
  );
});

test("Stripe tonight10 splits one discounted slides unit", () => {
  const lineItems = [
    {
      quantity: 2,
      __productSlug: "v3-slides",
      __productName: "Recovery Air Slides",
      price_data: {
        unit_amount: 7500,
        product_data: { name: "Recovery Air Slides" },
      },
    },
  ];
  applyTonight10ToStripeLineItems(lineItems);
  assert.equal(lineItems[0]!.quantity, 1);
  assert.equal(lineItems[0]!.price_data!.unit_amount, 7500);
  assert.equal(lineItems[1]!.quantity, 1);
  assert.equal(lineItems[1]!.price_data!.unit_amount, 6500);
});
