import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = join(process.cwd(), "public");
const products = readFileSync(
  join(process.cwd(), "src", "app", "products", "ProductsContent.tsx"),
  "utf8",
);
const studio = readFileSync(
  join(process.cwd(), "src", "components", "footwear", "AllFootwearStudioRender.tsx"),
  "utf8",
);
const extruderGallery = readFileSync(
  join(process.cwd(), "src", "components", "engineering", "ExtruderGallery.tsx"),
  "utf8",
);
const conceptPage = readFileSync(
  join(process.cwd(), "src", "app", "accessories", "concept", "page.tsx"),
  "utf8",
);

const CLUE_PATHS = [
  "images/extruder-real.jpg",
  "images/extruder/detail-hopper-pellets.webp",
  "images/extruder/detail-gauge-barrel-nozzle.webp",
  "images/extruder/detail-spool-filament.webp",
] as const;

test("All Footwear is footwear-only — no Engineering / Filament block underneath", () => {
  assert.match(products, /FootwearShelfWall/);
  assert.doesNotMatch(products, /AllFootwearStudioRender/);
  assert.doesNotMatch(products, /FootGlowSection/);
  assert.doesNotMatch(products, /ProductSpin/);
  assert.match(studio, /return null/);
  assert.doesNotMatch(studio, /ExtruderGallery/);
  assert.doesNotMatch(studio, /<video/);
  assert.doesNotMatch(studio, /futuristic-3d-printer/);
  assert.doesNotMatch(studio, /Siraya/);
  assert.equal(existsSync(join(root, "images", "futuristic-3d-printer.jpg")), false);
  assert.equal(existsSync(join(root, "graphics", "voronyz-making-of-reel.mp4")), false);
  assert.equal(
    existsSync(join(root, "graphics", "voronyz-making-of-reel-poster.jpg")),
    false,
  );
  assert.equal(
    existsSync(join(process.cwd(), "src", "components", "ProductSpin.tsx")),
    false,
  );
});

test("Engineering homepage shows Filament + gear; mystery macros only on concept page", () => {
  assert.match(products, /EngineeringGearCard/);
  assert.doesNotMatch(products, /ExtruderGallery/);
  assert.doesNotMatch(products, /detail-hopper-pellets/);
  assert.doesNotMatch(products, /detail-gauge-barrel-nozzle/);
  assert.doesNotMatch(products, /detail-spool-filament/);
  assert.match(conceptPage, /ExtruderGallery/);
  assert.match(extruderGallery, /extruder-gallery__clues/);
  assert.match(extruderGallery, /extruder-gallery--stealth/);
  assert.doesNotMatch(extruderGallery, /extruder-gallery__stage/);
  assert.match(extruderGallery, /extruder-real\.jpg/);
  assert.match(extruderGallery, /detail-hopper-pellets\.webp/);
  assert.match(extruderGallery, /detail-gauge-barrel-nozzle\.webp/);
  assert.match(extruderGallery, /detail-spool-filament\.webp/);
  // No visible part labels / captions on the stealth reveal.
  assert.doesNotMatch(extruderGallery, /label:\s*"/);
  assert.doesNotMatch(extruderGallery, /extruder-gallery__clue-label/);
  assert.doesNotMatch(extruderGallery, />Hopper<|>Pellets<|>Gauge<|>Spool</);
  assert.doesNotMatch(extruderGallery, /exploded-toolhead/);
  for (const rel of CLUE_PATHS) {
    const abs = join(root, rel);
    assert.ok(existsSync(abs), `missing ${rel}`);
    assert.ok(statSync(abs).size > 10_000, `too small ${rel}`);
  }
  assert.ok(statSync(join(root, "images", "extruder-real.jpg")).size > 40_000);
  // Full-machine leftovers must stay gone from public/
  assert.equal(existsSync(join(root, "images", "exploded-toolhead.jpg")), false);
  assert.equal(existsSync(join(root, "images", "tpu-air-manufacturing.webp")), false);
  assert.equal(existsSync(join(root, "tpu-air-manufacturing.webp")), false);
});

test("old running Dragonfly GIF and sprint module are gone", () => {
  assert.equal(existsSync(join(root, "graphics", "dragonfly-run.gif")), false);
  assert.equal(existsSync(join(root, "graphics", "dragonfly-run-v2.gif")), false);
  assert.equal(
    existsSync(join(process.cwd(), "src", "components", "DragonflySprint.tsx")),
    false,
  );
  assert.equal(
    existsSync(join(process.cwd(), "src", "lib", "dragonflySprint.ts")),
    false,
  );
});
