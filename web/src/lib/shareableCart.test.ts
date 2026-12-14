import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EXAMPLE_FAM45_THREE_SLIDES_PATH,
  buildShareableCartPath,
  encodeShareableCartItems,
  parseShareableCartItems,
  parseShareableCartSearchParams,
} from "./shareableCart";
import { getDiscountedUnitPriceCents } from "./discountPricing";

test("encode/parse round-trips multi-item FAM45 cart lines", () => {
  const items = [
    { productSlug: "v3-slides", color: "black", size: "10", gender: "men", quantity: 1 },
    { productSlug: "v3-slides", color: "Pink", size: "9", gender: "women", quantity: 2 },
  ];
  const encoded = encodeShareableCartItems(items);
  assert.equal(encoded, "v3-slides:black:10:men:1,v3-slides:pink:9:women:2");
  assert.deepEqual(parseShareableCartItems(encoded), [
    { productSlug: "v3-slides", color: "black", size: "10", gender: "men", quantity: 1 },
    { productSlug: "v3-slides", color: "pink", size: "9", gender: "women", quantity: 2 },
  ]);
});

test("shareable cart path includes code and items", () => {
  const path = buildShareableCartPath({
    code: "FAM45",
    items: [
      { productSlug: "v3-slides", color: "black", size: "10", gender: "men", quantity: 1 },
      { productSlug: "v3-slides", color: "black", size: "11", gender: "men", quantity: 1 },
      { productSlug: "v3-slides", color: "black", size: "12", gender: "men", quantity: 1 },
    ],
  });
  assert.equal(path, EXAMPLE_FAM45_THREE_SLIDES_PATH);
  const params = new URLSearchParams(path.split("?")[1]);
  const parsed = parseShareableCartSearchParams(params);
  assert.equal(parsed.code, "fam45");
  assert.equal(parsed.items.length, 3);
  const unit = getDiscountedUnitPriceCents(7500, parsed.code, {
    productSlug: "v3-slides",
    slidesQuantityInCart: 3,
  });
  assert.equal(unit * 3, 15000);
});

test("parseShareableCartSearchParams accepts discount alias", () => {
  const params = new URLSearchParams("discount=WINTER25&items=v3-slides:black:10:1");
  const parsed = parseShareableCartSearchParams(params);
  assert.equal(parsed.code, "winter25");
  assert.equal(parsed.items[0]?.quantity, 1);
  assert.equal(parsed.items[0]?.gender, null);
});
