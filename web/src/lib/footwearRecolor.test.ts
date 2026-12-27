import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildShoeMask,
  recolorImageData,
  recolorTargetForColor,
} from "./footwearRecolor";

test("recolorTargetForColor skips black and resolves Alien Neon / chalk white", () => {
  assert.equal(recolorTargetForColor("black"), null);
  assert.equal(recolorTargetForColor("#111111"), null);
  assert.equal(recolorTargetForColor(undefined), null);

  const neon = recolorTargetForColor("green");
  assert.ok(neon);
  assert.equal(neon!.chalkWhite, false);
  assert.ok(neon!.g > 0.9);
  assert.ok(neon!.punch > 0);

  const chalk = recolorTargetForColor("white");
  assert.ok(chalk);
  assert.equal(chalk!.chalkWhite, true);

  const soldOut = recolorTargetForColor("pink");
  assert.ok(soldOut);
  assert.ok(soldOut!.r > soldOut!.g);
});

test("recolorTargetForColor never invents gray for Celtic Mist scent names", () => {
  // Previously fell through footwearColorSwatch → #d4d4d4 and washed bottles gray.
  assert.equal(recolorTargetForColor("peppermint"), null);
  assert.equal(recolorTargetForColor("lavender"), null);
  assert.equal(recolorTargetForColor("red-mandarin"), null);
  assert.equal(recolorTargetForColor("unknown-scent"), null);
});

test("buildShoeMask keeps bright stage as background and shoe as foreground", () => {
  const width = 4;
  const height = 4;
  const data = new Uint8ClampedArray(width * height * 4);
  // Fill white stage.
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 250;
    data[i * 4 + 1] = 250;
    data[i * 4 + 2] = 250;
    data[i * 4 + 3] = 255;
  }
  // Dark shoe pixel in the center.
  const center = 1 * width + 1;
  data[center * 4] = 20;
  data[center * 4 + 1] = 20;
  data[center * 4 + 2] = 22;
  data[center * 4 + 3] = 255;

  const mask = buildShoeMask(data, width, height);
  assert.ok(mask[center]! > 0.9);
  assert.equal(mask[0], 0);
});

test("recolorImageData tints the shoe and leaves the stage untinted white", () => {
  const width = 3;
  const height = 3;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 245;
    data[i * 4 + 1] = 245;
    data[i * 4 + 2] = 245;
    data[i * 4 + 3] = 255;
  }
  const shoe = 1 * width + 1;
  data[shoe * 4] = 18;
  data[shoe * 4 + 1] = 18;
  data[shoe * 4 + 2] = 20;
  data[shoe * 4 + 3] = 255;

  const imageData = { data, width, height } as ImageData;
  const target = recolorTargetForColor("green")!;
  recolorImageData(imageData, target);

  // Stage corner stays near white (no neon cast).
  assert.ok(data[0]! > 230);
  assert.ok(data[1]! > 230);
  assert.ok(data[2]! > 230);

  // Shoe picks up green channel dominance.
  assert.ok(data[shoe * 4 + 1]! > data[shoe * 4]!);
  assert.ok(data[shoe * 4 + 1]! > data[shoe * 4 + 2]!);
});

test("chalk white lifts jet-black masters out of charcoal", () => {
  const width = 3;
  const height = 3;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 245;
    data[i * 4 + 1] = 245;
    data[i * 4 + 2] = 245;
    data[i * 4 + 3] = 255;
  }
  const shoe = 1 * width + 1;
  data[shoe * 4] = 16;
  data[shoe * 4 + 1] = 16;
  data[shoe * 4 + 2] = 18;
  data[shoe * 4 + 3] = 255;

  const imageData = { data, width, height } as ImageData;
  recolorImageData(imageData, recolorTargetForColor("white")!);

  const lum =
    0.2126 * (data[shoe * 4]! / 255) +
    0.7152 * (data[shoe * 4 + 1]! / 255) +
    0.0722 * (data[shoe * 4 + 2]! / 255);
  assert.ok(lum > 0.72, `expected chalk lift, got lum=${lum}`);
  assert.ok(lum < 0.96, `expected lattice depth, got lum=${lum}`);
});

test("hex swatch for white still resolves chalkWhite target", () => {
  const named = recolorTargetForColor("white");
  const hex = recolorTargetForColor("#f3f1ee");
  assert.ok(named?.chalkWhite);
  assert.ok(hex?.chalkWhite);
});
