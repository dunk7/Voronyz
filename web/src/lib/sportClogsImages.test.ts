import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { getProductThumbnail } from "./productImages";
import {
  SLIP_ONS_PRICE_CENTS,
  SLIP_ONS_SHOWROOM_IMAGES,
  SPORT_CLOGS_NAME,
} from "./footwear";
import {
  SHOWROOM_FOOTWEAR,
  showroomColorImagesForProduct,
  showroomHeroForColor,
} from "./showroom";
import { STL_SHOE_MEDIA } from "./stlFiles";

const publicRoot = join(process.cwd(), "public");

const SLIP_ONS_STUDIO_FRAMES = [
  "hero-v658",
  "angle-01-v658",
  "angle-02-v658",
  "angle-03-v658",
  "angle-04-v658",
  "angle-05-v658",
] as const;

test("Sport Clogs gallery leads with side-lateral hero and stays $45", () => {
  assert.equal(
    SLIP_ONS_SHOWROOM_IMAGES[0],
    "/images/showroom/slip-ons/black/hero-v658.webp",
  );
  assert.equal(SLIP_ONS_SHOWROOM_IMAGES.length, 6);
  assert.equal(SLIP_ONS_PRICE_CENTS, 4500);
  assert.equal(SPORT_CLOGS_NAME, "Sport Clogs");
  assert.doesNotMatch(SPORT_CLOGS_NAME, /Voronyz/i);
  assert.doesNotMatch(SPORT_CLOGS_NAME, /small-batch/i);
  assert.doesNotMatch(SPORT_CLOGS_NAME, /Siraya/i);
  assert.equal(
    getProductThumbnail({ slug: "slip-ons" }),
    "/images/showroom/slip-ons/black/hero-v658.webp",
  );
});

test("Sport Clogs showroom listing photo files exist in public/", () => {
  for (const src of SLIP_ONS_SHOWROOM_IMAGES) {
    const abs = join(publicRoot, src.replace(/^\//, ""));
    assert.ok(existsSync(abs), `missing ${src}`);
  }
});

test("Sport Clogs ship 6-angle studio stills + transparent rail cutouts", () => {
  const mapped = showroomColorImagesForProduct("slip-ons");
  assert.ok(mapped);
  for (const color of ["black", "green", "white"] as const) {
    assert.equal(mapped![color]?.length, 6);
    assert.equal(
      mapped![color]![0],
      `/images/showroom/slip-ons/${color}/hero-v658.webp`,
    );
    // No duplicate thumbnails in the gallery set.
    assert.equal(new Set(mapped![color]).size, mapped![color]!.length);
    for (const frame of SLIP_ONS_STUDIO_FRAMES) {
      const studio = `/images/showroom/slip-ons/${color}/${frame}.webp`;
      const cutout = `/images/showroom/slip-ons/${color}/cutout/${frame}.webp`;
      assert.ok(existsSync(join(publicRoot, studio.slice(1))), studio);
      assert.ok(existsSync(join(publicRoot, cutout.slice(1))), cutout);
      assert.ok(mapped![color]!.includes(studio), studio);
    }
  }

  const slipOns = SHOWROOM_FOOTWEAR.find((item) => item.id === "slip-ons");
  assert.ok(slipOns);
  assert.equal(slipOns!.mirrorX, undefined);
  assert.match(showroomHeroForColor(slipOns!, "black"), /\/cutout\/hero-v658\.webp$/);
  assert.match(showroomHeroForColor(slipOns!, "green"), /\/cutout\/hero-v658\.webp$/);
  assert.match(showroomHeroForColor(slipOns!, "white"), /\/cutout\/hero-v658\.webp$/);
  assert.equal(slipOns!.priceCents, 4500);
  assert.equal(slipOns!.name, "Sport Clogs");
});

test("Sport Clogs STL card leads with Black Cycles studio hero", () => {
  const media = STL_SHOE_MEDIA["slip-ons"];
  assert.equal(media.images[0], "/images/showroom/slip-ons/black/hero-v658.webp");
  assert.ok(
    existsSync(join(publicRoot, "images/showroom/slip-ons/black/hero-v658.webp")),
  );
  assert.ok(
    existsSync(join(publicRoot, "images/showroom/cutouts/slip-ons-v658.webp")),
  );
});
