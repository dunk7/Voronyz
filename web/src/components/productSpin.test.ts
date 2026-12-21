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

test("All Footwear uses in-house TPU AIR manufacturing still — not reel or rejected printer JPG", () => {
  assert.match(products, /AllFootwearStudioRender/);
  assert.doesNotMatch(products, /FootGlowSection/);
  assert.doesNotMatch(products, /ProductSpin/);
  assert.match(studio, /tpu-air-manufacturing\.webp/);
  assert.match(studio, /aspect-video/);
  assert.match(studio, /TPU AIR/);
  assert.doesNotMatch(studio, /<video/);
  assert.doesNotMatch(studio, /futuristic-3d-printer/);
  assert.doesNotMatch(studio, /Siraya/);
  assert.equal(existsSync(join(root, "images", "tpu-air-manufacturing.webp")), true);
  assert.ok(statSync(join(root, "images", "tpu-air-manufacturing.webp")).size > 40_000);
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
