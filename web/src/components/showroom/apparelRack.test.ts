import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)));
const gridSrc = readFileSync(join(root, "ApparelStudioGrid.tsx"), "utf8");
const experienceSrc = readFileSync(join(root, "ShowroomExperience.tsx"), "utf8");
const cssSrc = readFileSync(join(root, "showroom.css"), "utf8");

describe("ApparelStudioGrid — no scroll-hijack", () => {
  test("ShowroomExperience mounts ApparelStudioGrid instead of ApparelRack", () => {
    assert.match(experienceSrc, /ApparelStudioGrid/);
    assert.doesNotMatch(experienceSrc, /ApparelRack/);
    assert.ok(existsSync(join(root, "ApparelStudioGrid.tsx")));
  });

  test("uses a normal studio product grid with instant prefetch Links", () => {
    assert.match(gridSrc, /apparel-studio__grid/);
    assert.match(gridSrc, /prefetch/);
    assert.match(gridSrc, /showroomApparelHref/);
    assert.match(gridSrc, /cursor-pointer/);
    assert.match(gridSrc, /Heavyweight Tee|SHOWROOM_APPAREL/);
    assert.match(gridSrc, /\$20|priceLabel|priceCents/);
  });

  test("supports front/back hover or tap toggle without sticky scrub", () => {
    assert.match(gridSrc, /Front|Back|flipped/);
    assert.doesNotMatch(gridSrc, /thrifting-scroll-track|progressFromScroll|SCRUB_PX/);
    assert.doesNotMatch(gridSrc, /router\.push/);
    assert.doesNotMatch(cssSrc, /\.thrifting-scroll-track\s*\{[^}]*position:\s*sticky/);
  });

  test("routes tee/hoodie images through next/image", () => {
    assert.match(gridSrc, /from "next\/image"/);
    assert.match(gridSrc, /sizes="\(max-width: 767px\) 46vw/);
    assert.doesNotMatch(gridSrc, /no-img-element/);
  });

  test("CSS reserves square white studio cards (CLS = 0)", () => {
    assert.match(cssSrc, /\.apparel-studio__stage\s*\{/);
    assert.match(cssSrc, /aspect-ratio:\s*1\s*\/\s*1/);
    assert.match(cssSrc, /background:\s*#ffffff/);
    assert.match(cssSrc, /border-radius:\s*2px/);
  });
});
