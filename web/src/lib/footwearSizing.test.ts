import assert from "node:assert/strict";
import { test } from "node:test";
import {
  footwearSizeConversionHint,
  footwearSizeDisplayLabel,
  footwearSizeShortLabel,
  mensToWomensUsSize,
  parseFootwearGender,
  resolveSizeAfterGenderChange,
  sizesForFootwearGender,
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

test("switching gender keeps overlapping size when available", () => {
  assert.equal(resolveSizeAfterGenderChange("women", "8"), "8");
  assert.equal(resolveSizeAfterGenderChange("kids", "12"), "1");
  assert.equal(resolveSizeAfterGenderChange("men", "4", ["6"]), "7");
});
