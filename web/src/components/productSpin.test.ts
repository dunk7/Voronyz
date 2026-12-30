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
const gearCard = readFileSync(
  join(process.cwd(), "src", "components", "engineering", "EngineeringGearCard.tsx"),
  "utf8",
);
const netlifyToml = readFileSync(join(process.cwd(), "..", "netlify.toml"), "utf8");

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

test("Engineering homepage shows Filament + decorative gear; concept teaser is gone", () => {
  assert.match(products, /EngineeringGearCard/);
  assert.doesNotMatch(products, /ExtruderGallery/);
  assert.doesNotMatch(products, /detail-hopper-pellets/);
  assert.doesNotMatch(products, /detail-gauge-barrel-nozzle/);
  assert.doesNotMatch(products, /detail-spool-filament/);
  assert.doesNotMatch(products, /\/accessories\/concept/);
  assert.doesNotMatch(products, /[Cc]lassified/);

  // Gear is decorative only — no link, cursor, or teaser copy.
  assert.doesNotMatch(gearCard, /from "next\/link"/);
  assert.doesNotMatch(gearCard, /<Link\b/);
  assert.doesNotMatch(gearCard, /href=/);
  assert.doesNotMatch(gearCard, /cursor-pointer/);
  assert.doesNotMatch(gearCard, /onClick/);
  assert.match(gearCard, /pointer-events-none/);
  assert.match(gearCard, /aria-hidden="true"/);
  assert.doesNotMatch(gearCard, /Concept|Explore|Reveal|Classified/i);
  assert.match(gearCard, /extruder-real\.jpg/);

  assert.equal(
    existsSync(join(process.cwd(), "src", "app", "accessories", "concept", "page.tsx")),
    false,
  );
  assert.equal(
    existsSync(join(process.cwd(), "src", "components", "engineering", "ExtruderGallery.tsx")),
    false,
  );
  assert.equal(existsSync(join(root, "images", "extruder")), false);
  assert.equal(existsSync(join(root, "images", "extruder", "detail-hopper-pellets.webp")), false);
  assert.equal(
    existsSync(join(root, "images", "extruder", "detail-gauge-barrel-nozzle.webp")),
    false,
  );
  assert.equal(existsSync(join(root, "images", "extruder", "detail-spool-filament.webp")), false);

  assert.ok(existsSync(join(root, "images", "extruder-real.jpg")));
  assert.ok(statSync(join(root, "images", "extruder-real.jpg")).size > 40_000);

  assert.match(netlifyToml, /from = "\/accessories\/concept"/);
  assert.match(netlifyToml, /to = "\/"/);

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
