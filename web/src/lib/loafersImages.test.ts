import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { getProductThumbnail } from "./productImages";
import {
  LOAFERS_BLACK_FRAMES,
  LOAFERS_CAMPAIGN,
  LOAFERS_NAME,
  LOAFERS_PRICE_CENTS,
  LOAFERS_RENDER_CACHE,
  LOAFERS_SHOWROOM_IMAGES,
  LOAFERS_SIDE_ONLY_COLORS,
  LOAFERS_SLUG,
  LOAFERS_VARIANTS,
  loafersCatalogProduct,
  loafersColorImages,
  loafersCutoutPath,
  loafersRenderGallery,
  loafersRenderPath,
} from "./footwear";
import {
  SHOWROOM_FOOTWEAR,
  showroomColorImagesForProduct,
  showroomHeroForColor,
} from "./showroom";

const publicRoot = join(dirname(fileURLToPath(import.meta.url)), "../..", "public");

test("Loafers match Sport Clogs price tier and lead with side_lateral thumbs", () => {
  assert.equal(LOAFERS_PRICE_CENTS, 4500);
  assert.equal(LOAFERS_NAME, "Loafers");
  assert.equal(LOAFERS_CAMPAIGN, "Bringing Comfort to the Office");
  assert.equal(LOAFERS_SHOWROOM_IMAGES[0], loafersRenderPath("black", "side_lateral"));
  assert.equal(getProductThumbnail({ slug: LOAFERS_SLUG }), loafersRenderPath("black", "side_lateral"));
  assert.equal(LOAFERS_SHOWROOM_IMAGES.length, LOAFERS_BLACK_FRAMES.length);
  assert.equal(LOAFERS_RENDER_CACHE, "v003");
  assert.doesNotMatch(LOAFERS_SHOWROOM_IMAGES[0], /v002/);
  assert.deepEqual(
    [...LOAFERS_BLACK_FRAMES],
    ["side_lateral", "front_34", "heel", "top", "sole", "pair", "front", "rear_34"],
  );
});

test("Loafers: Black multi-angle gallery; Green/White side-only (no Black borrow)", () => {
  const mapped = showroomColorImagesForProduct(LOAFERS_SLUG);
  assert.ok(mapped);
  assert.deepEqual(mapped, loafersColorImages());

  assert.equal(mapped!.black!.length, LOAFERS_BLACK_FRAMES.length);
  assert.equal(mapped!.black![0], loafersRenderPath("black", "side_lateral"));
  for (const frame of LOAFERS_BLACK_FRAMES) {
    const rel = loafersRenderPath("black", frame);
    assert.ok(existsSync(join(publicRoot, rel.replace(/^\//, ""))), rel);
  }

  for (const color of LOAFERS_SIDE_ONLY_COLORS) {
    assert.deepEqual(mapped![color], [loafersRenderPath(color, "side_lateral")]);
    assert.equal(loafersRenderGallery(color).length, 1);
    // Must not include Black companion angles.
    for (const src of mapped![color]!) {
      assert.doesNotMatch(src, /\/black\//);
      assert.match(src, new RegExp(`/${color}/side_lateral-${LOAFERS_RENDER_CACHE}\\.webp$`));
    }
    const cutout = loafersCutoutPath(color);
    assert.ok(existsSync(join(publicRoot, cutout.replace(/^\//, ""))), cutout);
  }

  assert.ok(existsSync(join(publicRoot, loafersCutoutPath("black").replace(/^\//, ""))));

  const item = SHOWROOM_FOOTWEAR.find((entry) => entry.id === LOAFERS_SLUG);
  assert.ok(item);
  assert.match(showroomHeroForColor(item!, "black"), /side_lateral-v003\.webp$/);
  assert.match(showroomHeroForColor(item!, "green"), /side_lateral-v003\.webp$/);
  assert.match(showroomHeroForColor(item!, "white"), /side_lateral-v003\.webp$/);
  assert.match(item!.description, /Bringing Comfort to the Office/);
});

test("Loafers catalog mirrors Sport Clogs size range and colorways", () => {
  const product = loafersCatalogProduct();
  assert.equal(product.priceCents, 4500);
  assert.deepEqual(product.sizes, ["5", "6", "7", "8", "9", "10", "11", "12"]);
  assert.deepEqual([...product.primaryColors], ["black", "green", "white"]);
  assert.equal(LOAFERS_VARIANTS.length, 7);
  for (const variant of LOAFERS_VARIANTS) {
    if (variant.color === "black" || variant.color === "green" || variant.color === "white") {
      assert.ok(variant.stock > 0, `${variant.color} should be in stock`);
    } else {
      assert.equal(variant.stock, 0, `${variant.color} should stay unavailable`);
    }
  }
});
