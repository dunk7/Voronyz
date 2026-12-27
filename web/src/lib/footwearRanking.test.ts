import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  colorToCss,
  footwearBrandLabel,
  footwearImageRecolor,
  footwearImageTint,
  footwearSwatches,
  formatUsdFromCents,
  isBlackFootwearColor,
  sortFootwearForTab,
} from "./footwearRanking";
import { FOOTWEAR_PRIMARY_COLORS } from "./footwearColors";

const sample = [
  { slug: "v3-slides", priceCents: 5000 },
  { slug: "slip-ons", priceCents: 4500 },
  { slug: "gators", priceCents: 8500 },
  { slug: "dragonfly", priceCents: 9500 },
];

test("trending keeps catalog order", () => {
  const ranked = sortFootwearForTab(sample, "trending");
  assert.deepEqual(
    ranked.map((p) => p.slug),
    ["v3-slides", "slip-ons", "dragonfly", "gators"],
  );
});

test("all-time ranks by price descending", () => {
  const ranked = sortFootwearForTab(sample, "all-time");
  assert.equal(ranked[0]?.slug, "dragonfly");
  assert.equal(ranked[1]?.slug, "v3-slides");
  assert.equal(ranked[2]?.slug, "slip-ons");
  assert.equal(ranked.at(-1)?.slug, "gators");
});

test("new-in reverses catalog order and keeps coming-soon Gators last", () => {
  const ranked = sortFootwearForTab(sample, "new-in");
  assert.equal(ranked[0]?.slug, "dragonfly");
  assert.equal(ranked.at(-1)?.slug, "gators");
});

test("formats prices and brand labels", () => {
  assert.equal(formatUsdFromCents(17900), "$179.00");
  assert.equal(footwearBrandLabel("dragonfly"), "VORONYZ");
});

test("swatches map named colors including Alien Green", () => {
  assert.deepEqual([...footwearSwatches("dragonfly")], [...FOOTWEAR_PRIMARY_COLORS]);
  assert.deepEqual([...footwearSwatches("v3-slides")], [...FOOTWEAR_PRIMARY_COLORS]);
  assert.deepEqual([...footwearSwatches("slip-ons")], [...FOOTWEAR_PRIMARY_COLORS]);
  assert.deepEqual([...footwearSwatches("apocalypse-boots")], [...FOOTWEAR_PRIMARY_COLORS]);
  assert.deepEqual([...footwearSwatches("alien-runners")], [...FOOTWEAR_PRIMARY_COLORS]);
  assert.equal(colorToCss("pink"), "#d67aa0");
  assert.equal(colorToCss("black"), "#1a1a1c");
  assert.equal(colorToCss("bisque"), "#d6b698");
  assert.equal(colorToCss("tan"), "#d6b698");
  assert.equal(colorToCss("orange"), "#cc763a");
  assert.equal(colorToCss("green"), "#26a83e");
  assert.equal(colorToCss("white"), "#f3f1ee");
  assert.equal(colorToCss("#007FFF"), "#007FFF");
});

test("footwear image CSS tint is disabled; live recolor targets non-black swatches", () => {
  assert.equal(isBlackFootwearColor("black"), true);
  assert.equal(isBlackFootwearColor("#111111"), true);
  assert.equal(isBlackFootwearColor(undefined), true);
  assert.equal(isBlackFootwearColor("white"), false);
  assert.equal(footwearImageTint("black"), undefined);
  assert.equal(footwearImageTint("white"), undefined);
  assert.equal(footwearImageTint("orange"), undefined);
  assert.equal(footwearImageTint("#007FFF"), undefined);
  assert.deepEqual(footwearImageRecolor("black"), { kind: "none" });
  assert.deepEqual(footwearImageRecolor("white"), {
    kind: "recolor",
    color: "white",
  });
  assert.deepEqual(footwearImageRecolor("green"), {
    kind: "recolor",
    color: "green",
  });
  assert.deepEqual(footwearImageRecolor("orange"), {
    kind: "recolor",
    color: "orange",
  });
  assert.deepEqual(footwearImageRecolor("pink"), {
    kind: "recolor",
    color: "pink",
  });
  // Celtic Mist scent tokens are not footwear colorways — no recolor.
  assert.deepEqual(footwearImageRecolor("peppermint"), { kind: "none" });
  assert.deepEqual(footwearImageRecolor("lavender"), { kind: "none" });
  assert.deepEqual(footwearImageRecolor("red-mandarin"), { kind: "none" });
});

test("live footwear selectors only expose Black, White, and Alien Green", () => {
  assert.deepEqual([...FOOTWEAR_PRIMARY_COLORS], ["black", "green", "white"]);
  assert.equal(FOOTWEAR_PRIMARY_COLORS.includes("pink" as never), false);
  assert.equal(FOOTWEAR_PRIMARY_COLORS.includes("bisque" as never), false);
  assert.equal(FOOTWEAR_PRIMARY_COLORS.includes("tan" as never), false);
  assert.equal(colorToCss("green"), "#26a83e");
  const pdp = readFileSync(new URL("../app/products/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(pdp, /FOOTWEAR_PRIMARY_COLORS/);
  assert.doesNotMatch(pdp, /FOOTWEAR_SOLD_OUT_COLORS/);
  assert.doesNotMatch(pdp, /unavailableColors: \[\.\.\.FOOTWEAR_SOLD_OUT/);
});
