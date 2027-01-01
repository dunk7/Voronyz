import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BOOT_MENS_US_MAX,
  footwearSizeConversionHint,
  footwearSizeDisplayLabel,
  footwearSizeShortLabel,
  isBootProductSlug,
  mensToWomensUsSize,
  parseFootwearGender,
  resolveSizeAfterGenderChange,
  sizesForFootwearGender,
  sizesForFootwearProduct,
  womensToMensUsSize,
} from "./footwearSizing";

test("women's US is men's + 1.5 (Max conversion)", () => {
  assert.equal(womensToMensUsSize("8"), "6.5");
  assert.equal(womensToMensUsSize("10"), "8.5");
  assert.equal(mensToWomensUsSize("6.5"), "8");
  assert.equal(mensToWomensUsSize("12"), "13.5");
});

test("conversion helper text", () => {
  assert.equal(footwearSizeConversionHint("8", "women"), "Women's 8 = Men's 6.5");
  assert.equal(footwearSizeConversionHint("10", "men"), "Men's 10 = Women's 11.5");
  assert.equal(footwearSizeConversionHint("5", "kids"), "");
});

test("display labels preserve historical women's sizes", () => {
  assert.equal(footwearSizeDisplayLabel("10", "women"), "Women's 10");
  assert.equal(footwearSizeDisplayLabel("8", "women"), "Women's 8");
  assert.equal(footwearSizeDisplayLabel("12", "men"), "Men's 12");
  assert.equal(footwearSizeShortLabel("10", "women"), "W10");
  assert.equal(footwearSizeShortLabel("12", "men"), "M12");
  assert.equal(footwearSizeDisplayLabel("10", undefined), "Size 10");
});

test("size grids and gender parse", () => {
  assert.deepEqual([...sizesForFootwearGender("women")], [
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "10",
    "11",
  ]);
  assert.equal(parseFootwearGender("Women"), "women");
  assert.equal(parseFootwearGender("nope"), null);
});

test("boots cap at Men's 13 — never Men's 14+", () => {
  assert.equal(BOOT_MENS_US_MAX, 13);
  assert.equal(isBootProductSlug("apocalypse-boots"), true);
  assert.equal(isBootProductSlug("Apocalypse Boots"), true);
  assert.equal(isBootProductSlug("v3-slides"), false);
  const bootMen = sizesForFootwearProduct("apocalypse-boots", "men");
  assert.deepEqual(
    [...bootMen],
    ["4", "5", "6", "7", "8", "9", "10", "11", "12", "13"],
  );
  assert.equal(bootMen.includes("14"), false);
  assert.equal(bootMen.includes("15"), false);
  // Non-boot footwear keeps the same men's grid (also capped at 13).
  assert.deepEqual(
    [...sizesForFootwearProduct("v3-slides", "men")],
    [...sizesForFootwearProduct("apocalypse-boots", "men")],
  );
  assert.deepEqual([...sizesForFootwearGender("kids")], [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
  ]);
});

test("switching gender keeps overlapping size when available", () => {
  assert.equal(resolveSizeAfterGenderChange("women", "8"), "8");
  assert.equal(resolveSizeAfterGenderChange("kids", "12"), "1");
  assert.equal(resolveSizeAfterGenderChange("men", "4", ["6"]), "4");
  assert.equal(resolveSizeAfterGenderChange("men", "3", ["4"]), "5");
});
