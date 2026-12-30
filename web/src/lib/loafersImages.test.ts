import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { getProductThumbnail } from "./productImages";
import {
  LOAFERS_CAMPAIGN,
  LOAFERS_NAME,
  LOAFERS_PRICE_CENTS,
  LOAFERS_RENDER_CACHE,
  LOAFERS_RENDER_FRAMES,
  LOAFERS_SHOWROOM_IMAGES,
  LOAFERS_SLUG,
  LOAFERS_VARIANTS,
  loafersCatalogProduct,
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
  assert.equal(LOAFERS_SHOWROOM_IMAGES.length, LOAFERS_RENDER_FRAMES.length);
  assert.equal(LOAFERS_RENDER_CACHE, "v001");
});

test("Loafers ship per-color studio frames + rail cutouts under showroom/loafers/", () => {
  const mapped = showroomColorImagesForProduct(LOAFERS_SLUG);
  assert.ok(mapped);
  for (const color of ["black", "green", "white"] as const) {
    assert.equal(mapped![color]![0], loafersRenderPath(color, "side_lateral"));
    assert.equal(mapped![color]!.length, LOAFERS_RENDER_FRAMES.length);
    for (const frame of LOAFERS_RENDER_FRAMES) {
      const rel = loafersRenderPath(color, frame);
      assert.ok(existsSync(join(publicRoot, rel.replace(/^\//, ""))), rel);
    }
    const cutout = `/images/showroom/loafers/${color}/cutout/side_lateral-${LOAFERS_RENDER_CACHE}.webp`;
    assert.ok(existsSync(join(publicRoot, cutout.replace(/^\//, ""))), cutout);
  }

  const item = SHOWROOM_FOOTWEAR.find((entry) => entry.id === LOAFERS_SLUG);
  assert.ok(item);
  assert.match(showroomHeroForColor(item!, "black"), /side_lateral-v001\.webp$/);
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
  for (const variant of product.variants) {
    if (variant.color === "black" || variant.color === "green" || variant.color === "white") {
      assert.ok(variant.stock > 0);
    }
  }
});
