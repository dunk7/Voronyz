import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = join(process.cwd(), "public", "graphics");
const footGlow = readFileSync(
  join(process.cwd(), "src", "components", "FootGlowSection.tsx"),
  "utf8",
);
const productSpin = readFileSync(
  join(process.cwd(), "src", "components", "ProductSpin.tsx"),
  "utf8",
);
const css = readFileSync(join(process.cwd(), "src", "app", "globals.css"), "utf8");

test("All Footwear uses the making-of Reel loop, not the sprint canvas", () => {
  assert.match(footGlow, /ProductSpin/);
  assert.doesNotMatch(footGlow, /DragonflySprint/);
  assert.match(footGlow, /paper=\{false\}/);
  assert.match(footGlow, /Making of the Recovery Air Slides reel/i);
  assert.match(footGlow, /hideCaption/);
  assert.doesNotMatch(footGlow, /aria-label="Voronyz/);
});

test("making-of Reel ships as a square MP4 with poster and mute control", () => {
  const mp4 = join(root, "voronyz-making-of-reel.mp4");
  const poster = join(root, "voronyz-making-of-reel-poster.jpg");
  assert.ok(existsSync(mp4), "expected voronyz-making-of-reel.mp4");
  assert.ok(existsSync(poster), "expected voronyz-making-of-reel-poster.jpg");
  assert.ok(statSync(mp4).size > 50_000, "MP4 too small");
  assert.ok(statSync(mp4).size < 2_500_000, "MP4 too large for the All Footwear slot");
  assert.equal(existsSync(join(root, "v3-slides-layers-v6.mp4")), false);
  assert.equal(existsSync(join(root, "v3-slides-layers-v6-poster.png")), false);
  assert.equal(existsSync(join(root, "v3-slides-layers-v5.mp4")), false);
  assert.equal(existsSync(join(root, "v3-slides-spin.gif")), false);
  assert.equal(existsSync(join(root, "v3-slides-spin.mp4")), false);
  assert.equal(existsSync(join(root, "v3-slides-spin-v2.mp4")), false);
  assert.match(productSpin, /voronyz-making-of-reel\.mp4/);
  assert.match(productSpin, /Making-of Reel/);
  assert.match(productSpin, /product-reel-mute/);
  assert.match(productSpin, /autoPlay/);
  assert.match(productSpin, /playsInline/);
  assert.match(productSpin, /loop/);
  assert.doesNotMatch(productSpin, /\.gif/);
  assert.doesNotMatch(productSpin, /spinning 360/);
  assert.match(css, /\.glow-poster-sheet-spin \{[\s\S]*?#ffffff/);
  assert.match(css, /\.product-reel-video \{[\s\S]*?#ffffff/);
  assert.match(css, /\.product-reel-mute/);
});

test("old running Dragonfly GIF and sprint module are gone", () => {
  assert.equal(existsSync(join(root, "dragonfly-run.gif")), false);
  assert.equal(existsSync(join(root, "dragonfly-run-v2.gif")), false);
  assert.equal(
    existsSync(join(process.cwd(), "src", "components", "DragonflySprint.tsx")),
    false,
  );
  assert.equal(
    existsSync(join(process.cwd(), "src", "lib", "dragonflySprint.ts")),
    false,
  );
});
