import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getCartSmartUpsells,
  getCelticMistCartUpsell,
  getStlRemainingCartUpsell,
} from "./cartSmartUpsells";
import { EMERALD_RAIN_SLUG } from "./celticMist";
import { STL_FILES_SLUG } from "./stlFiles";

test("footwear without Celtic Mist gets Emerald Rain upsell", () => {
  const upsell = getCelticMistCartUpsell([{ productSlug: "slip-ons" }]);
  assert.ok(upsell);
  assert.equal(upsell!.slug, EMERALD_RAIN_SLUG);
  assert.match(upsell!.reason, /fresh/i);
});

test("Celtic Mist already in cart skips mist upsell", () => {
  assert.equal(
    getCelticMistCartUpsell([
      { productSlug: "v3-slides" },
      { productSlug: EMERALD_RAIN_SLUG },
    ]),
    null,
  );
});

test("partial STL cart offers remaining shoe files", () => {
  const upsell = getStlRemainingCartUpsell([
    {
      productSlug: STL_FILES_SLUG,
      variantName: "Slip-Ons",
    },
  ]);
  assert.ok(upsell);
  assert.ok(upsell!.missingShoes.length >= 1);
  assert.ok(
    upsell!.missingShoes.some((shoe) => shoe.id === "apocalypse-boots"),
  );
  assert.match(upsell!.finishedPairsHref, /\/products/);
});

test("full STL set has no remaining upsell", () => {
  const lines = [
    { productSlug: STL_FILES_SLUG, variantName: "Recovery Air Slides" },
    { productSlug: STL_FILES_SLUG, variantName: "Slip-Ons" },
    { productSlug: STL_FILES_SLUG, variantName: "Dragonflies" },
    { productSlug: STL_FILES_SLUG, variantName: "Apocalypse Boots" },
    { productSlug: STL_FILES_SLUG, variantName: "Alien Runners" },
  ];
  assert.equal(getStlRemainingCartUpsell(lines), null);
});

test("getCartSmartUpsells combines mist + stl when both apply", () => {
  const upsells = getCartSmartUpsells([
    { productSlug: "dragonfly" },
    { productSlug: STL_FILES_SLUG, variantName: "Dragonflies" },
  ]);
  assert.ok(upsells.some((u) => u.kind === "celtic-mist"));
  assert.ok(upsells.some((u) => u.kind === "stl-remaining"));
});
