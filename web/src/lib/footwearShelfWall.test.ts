import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  ALIEN_RUNNERS_PRICE_CENTS,
  APOCALYPSE_BOOTS_PRICE_CENTS,
  DRAGONFLY_PRICE_CENTS,
  LOAFERS_PRICE_CENTS,
  RECOVERY_AIR_SLIDES_PRICE_CENTS,
  SLIP_ONS_PRICE_CENTS,
} from "./footwear";
import { SHOWROOM_FOOTWEAR } from "./showroom";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const wall = readFileSync(
  join(root, "components/footwear/FootwearShelfWall.tsx"),
  "utf8",
);
const wallCss = readFileSync(
  join(root, "components/footwear/footwear-shelf-wall.css"),
  "utf8",
);
const products = readFileSync(
  join(root, "app/products/ProductsContent.tsx"),
  "utf8",
);
const page = readFileSync(join(root, "app/page.tsx"), "utf8");
const showroom = readFileSync(
  join(root, "components/showroom/FootwearShowroom.tsx"),
  "utf8",
);

test("All Footwear /products uses white studio wall with direct PDP Links", () => {
  assert.match(products, /FootwearShelfWall/);
  assert.match(products, /<FootwearShelfWall\s*\/>/);
  assert.ok(existsSync(join(root, "components/footwear/FootwearShelfWall.tsx")));
  assert.ok(
    existsSync(join(root, "components/footwear/footwear-shelf-wall.css")),
  );
  assert.match(wall, /SHOWROOM_FOOTWEAR/);
  assert.match(wall, /showroomFootwearHref/);
  assert.match(wall, /prefetch/);
  assert.match(wall, /cursor-pointer/);
  // Direct PDP navigation — no dead-end drawer / dock.
  assert.doesNotMatch(wall, /openDetail|fsw__detail|fsw__dock|View full product|Back to wall/);
  assert.doesNotMatch(wall, /createPortal|Add to bag/);
  assert.match(wallCss, /#ffffff|#fff\b|var\(--fsw-wall\)/);
  // No horizontal shelf / LED indicator bars under shoes.
  assert.doesNotMatch(wall, /fsw__shelf/);
  assert.match(wallCss, /--fsw-wall:\s*#ffffff/);
  assert.match(wallCss, /fsw__grid-frame::before/);
  assert.match(wallCss, /zero grid lines behind shoes/i);
  assert.match(wallCss, /max-width:\s*min\(22rem,\s*100%\)/);
  assert.match(wallCss, /\.fsw__label\s*\{[^}]*opacity:\s*1/s);
  assert.match(wallCss, /\.fsw__label\s*\{[^}]*transform:\s*translate\(-50%,\s*0\)/s);
  assert.doesNotMatch(wallCss, /\.fsw__label\s*\{[^}]*opacity:\s*0/s);
  assert.match(wall, /sizes="\(max-width: 1024px\) 20vw, 22rem"/);
  assert.doesNotMatch(wallCss, /background:\s*#0a0a0b|background:\s*#3a3633|background:\s*#121214/);
  assert.doesNotMatch(wall, /rounded-\[1\.75rem\].*bg-neutral-950/);
  assert.doesNotMatch(wall, /small-batch|small batch/i);
});

test("All Footwear shelf wall keeps exact live brand-value prices", () => {
  assert.equal(RECOVERY_AIR_SLIDES_PRICE_CENTS, 5000);
  assert.equal(APOCALYPSE_BOOTS_PRICE_CENTS, 13500);
  assert.equal(ALIEN_RUNNERS_PRICE_CENTS, 5500);
  assert.equal(DRAGONFLY_PRICE_CENTS, 9500);
  assert.equal(SLIP_ONS_PRICE_CENTS, 4500);
  assert.equal(LOAFERS_PRICE_CENTS, 4500);

  const bySlug = Object.fromEntries(
    SHOWROOM_FOOTWEAR.map((item) => [item.productSlug, item.priceCents]),
  );
  assert.equal(bySlug["v3-slides"], 5000);
  assert.equal(bySlug["apocalypse-boots"], 13500);
  assert.equal(bySlug["alien-runners"], 5500);
  assert.equal(bySlug.dragonfly, 9500);
  assert.equal(bySlug["slip-ons"], 4500);
  assert.equal(bySlug.loafers, 4500);
  assert.equal(SHOWROOM_FOOTWEAR.length, 7);
});

test("Homepage horizontal footwear showcase stays untouched by the shelf wall", () => {
  assert.doesNotMatch(page, /FootwearShelfWall/);
  assert.match(page, /ShowroomExperience|sections="footwear"/);
  assert.doesNotMatch(showroom, /FootwearShelfWall/);
  assert.match(showroom, /showroom-shelf|SHOWROOM_FOOTWEAR/);
  assert.match(showroom, /prefetch/);
  assert.match(showroom, /cursor-pointer/);
});

test("Desktop shelf shoes are enlarged and always show name only", () => {
  assert.match(wallCss, /max-width:\s*min\(22rem,\s*100%\)/);
  assert.match(wallCss, /min-height:\s*clamp\(16\.5rem,\s*42vh,\s*26rem\)/);
  const labelRule = wallCss.match(/\.fsw__label\s*\{([^{}]*)\}/);
  assert.ok(labelRule, "expected .fsw__label rule");
  assert.match(labelRule![1]!, /opacity:\s*1/);
  assert.doesNotMatch(labelRule![1]!, /opacity:\s*0/);
  assert.match(wall, /fsw__label-name/);
  assert.doesNotMatch(wall, /fsw__label-price/);
});
