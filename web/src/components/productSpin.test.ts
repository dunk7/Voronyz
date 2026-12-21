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

test("All Footwear uses the futuristic 3D-printer studio still, not a making-of reel", () => {
  assert.match(products, /AllFootwearStudioRender/);
  assert.doesNotMatch(products, /FootGlowSection/);
  assert.doesNotMatch(products, /ProductSpin/);
  assert.match(studio, /futuristic-3d-printer\.jpg/);
  assert.match(studio, /aspect-video/);
  assert.match(studio, /object-contain/);
  assert.doesNotMatch(studio, /<video/);
  assert.doesNotMatch(studio, /VORONYZ/);
});

test("futuristic 3D-printer still ships as a 16:9 JPEG under public/images", () => {
  const jpg = join(root, "images", "futuristic-3d-printer.jpg");
  assert.ok(existsSync(jpg), "expected futuristic-3d-printer.jpg");
  assert.ok(statSync(jpg).size > 40_000, "printer still too small");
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
