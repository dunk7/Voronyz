import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  DRAGONFLIES_360,
  DRAGONFLIES_360_GREEN,
  DRAGONFLIES_360_WHITE,
  V3_SLIDES_360,
  V3_SLIDES_360_GREEN,
  V3_SLIDES_360_WHITE,
  dragonflies360ForColor,
  spin360ConfigForColorway,
  spin360FrameSrc,
  spin360IsPrecolored,
  spin360PadWidth,
  spin360WrapIndex,
  v3Slides360ForColor,
} from "./spin360";

test("V3 slides 360 config points at sixty padded webp frames", () => {
  assert.equal(V3_SLIDES_360.frameCount, 60);
  assert.equal(spin360PadWidth(V3_SLIDES_360), 2);
  assert.equal(spin360FrameSrc(V3_SLIDES_360, 0), "/360/v3-slides/slide_00.webp");
  assert.equal(spin360FrameSrc(V3_SLIDES_360, 59), "/360/v3-slides/slide_59.webp");
  assert.equal(spin360FrameSrc(V3_SLIDES_360, 60), "/360/v3-slides/slide_00.webp");
  assert.equal(spin360FrameSrc(V3_SLIDES_360, -1), "/360/v3-slides/slide_59.webp");
});

test("v3-slides PDP keeps pure-white 8-angle stills and does not append legacy grey 360", () => {
  const page = readFileSync(
    join(process.cwd(), "src", "app", "products", "[slug]", "page.tsx"),
    "utf8",
  );
  // Dragonflies still append a 360; Recovery Air Slides must not (old grey-gradient set).
  assert.match(page, /slug === "dragonfly"/);
  assert.match(page, /dragonflies360ForColor/);
  assert.doesNotMatch(page, /v3Slides360ForColor/);
  assert.doesNotMatch(page, /slug === "v3-slides"[\s\S]{0,280}type:\s*"spin360"/);
  assert.doesNotMatch(page, /C1150\.mp4/);
});

test("spin360 wrap and pad helpers support a sharper 180-frame swap", () => {
  assert.equal(spin360WrapIndex(180, 180), 0);
  assert.equal(spin360WrapIndex(-1, 180), 179);
  assert.equal(
    spin360FrameSrc(
      { basePath: "/360/v3-slides-hq", frameCount: 180, pad: 3 },
      7,
    ),
    "/360/v3-slides-hq/slide_007.webp",
  );
});

test("shipped V3 slides 360 frames exist on disk", () => {
  const dir = join(process.cwd(), "public", "360", "v3-slides");
  for (let i = 0; i < V3_SLIDES_360.frameCount; i++) {
    const name = `slide_${String(i).padStart(2, "0")}.webp`;
    assert.ok(existsSync(join(dir, name)), `missing ${name}`);
  }
});

test("v3 slides colorway helpers resolve green/white to baked full-color sets", () => {
  assert.equal(v3Slides360ForColor("black").basePath, "/360/v3-slides");
  assert.equal(v3Slides360ForColor("green").basePath, "/360/v3-slides/green");
  assert.equal(v3Slides360ForColor("#C0EA57").basePath, "/360/v3-slides/green");
  assert.equal(v3Slides360ForColor("white").basePath, "/360/v3-slides/white");
  assert.equal(spin360IsPrecolored(V3_SLIDES_360), false);
  assert.equal(spin360IsPrecolored(V3_SLIDES_360_GREEN), true);
  assert.equal(spin360IsPrecolored(V3_SLIDES_360_WHITE), true);
});

test("Dragonflies 360 config points at twenty-four padded webp frames", () => {
  assert.equal(DRAGONFLIES_360.frameCount, 24);
  assert.equal(spin360PadWidth(DRAGONFLIES_360), 2);
  assert.equal(spin360FrameSrc(DRAGONFLIES_360, 0), "/360/dragonflies/frame_00.webp");
  assert.equal(spin360FrameSrc(DRAGONFLIES_360, 23), "/360/dragonflies/frame_23.webp");
  assert.equal(spin360FrameSrc(DRAGONFLIES_360, 24), "/360/dragonflies/frame_00.webp");
  assert.equal(spin360FrameSrc(DRAGONFLIES_360, -1), "/360/dragonflies/frame_23.webp");
});

test("Dragonflies colorway helpers resolve green/white to baked full-color sets", () => {
  assert.equal(dragonflies360ForColor("black").basePath, "/360/dragonflies");
  assert.equal(dragonflies360ForColor("green").basePath, "/360/dragonflies/green");
  assert.equal(dragonflies360ForColor("#26a83e").basePath, "/360/dragonflies/green");
  assert.equal(dragonflies360ForColor("white").basePath, "/360/dragonflies/white");
  assert.equal(spin360IsPrecolored(DRAGONFLIES_360), true);
  assert.equal(spin360IsPrecolored(DRAGONFLIES_360_GREEN), true);
  assert.equal(spin360IsPrecolored(DRAGONFLIES_360_WHITE), true);
  assert.equal(
    spin360ConfigForColorway(DRAGONFLIES_360, "green").basePath,
    "/360/dragonflies/green",
  );
  assert.equal(
    spin360ConfigForColorway(V3_SLIDES_360, "white").basePath,
    "/360/v3-slides/white",
  );
});

test("shipped Dragonflies 360 frames exist on disk for all colorways", () => {
  for (const folder of ["", "green", "white"] as const) {
    const dir = folder
      ? join(process.cwd(), "public", "360", "dragonflies", folder)
      : join(process.cwd(), "public", "360", "dragonflies");
    for (let i = 0; i < DRAGONFLIES_360.frameCount; i++) {
      const name = `frame_${String(i).padStart(2, "0")}.webp`;
      assert.ok(existsSync(join(dir, name)), `missing ${folder || "black"}/${name}`);
    }
  }
});

test("dragonfly PDP appends mist lifestyle then 360 as the last gallery items after stills", () => {
  const page = readFileSync(
    join(process.cwd(), "src", "app", "products", "[slug]", "page.tsx"),
    "utf8",
  );
  assert.match(page, /slug === "dragonfly"[\s\S]*?CELTIC_MIST_LIFESTYLE_SHOES[\s\S]*?type:\s*"spin360"/);
  assert.match(page, /dragonflies360ForColor/);
  assert.match(page, /mist bottle spraying Voronyz Dragonflies/);
});

test("shipped green/white V3 slides 360 colorway frames exist on disk", () => {
  for (const folder of ["green", "white"] as const) {
    const dir = join(process.cwd(), "public", "360", "v3-slides", folder);
    for (let i = 0; i < V3_SLIDES_360.frameCount; i++) {
      const name = `slide_${String(i).padStart(2, "0")}.webp`;
      assert.ok(existsSync(join(dir, name)), `missing ${folder}/${name}`);
    }
  }
});

test("V3 slides 360 frames are color-graded (not tiny washed-out source renders)", () => {
  // Graded jet-black frames with a white stage compress larger than the original
  // flat grey Blender sequence (~20–35KB). Guard against accidental reverts.
  const dir = join(process.cwd(), "public", "360", "v3-slides");
  for (let i = 0; i < V3_SLIDES_360.frameCount; i++) {
    const name = `slide_${String(i).padStart(2, "0")}.webp`;
    const bytes = readFileSync(join(dir, name)).byteLength;
    assert.ok(
      bytes > 40_000,
      `${name} looks like an ungraded small grey frame (${bytes} bytes)`,
    );
  }
});

test("Spin360Viewer never traps vertical page scroll", () => {
  const src = readFileSync(
    join(process.cwd(), "src", "components", "Spin360Viewer.tsx"),
    "utf8",
  );
  assert.match(src, /touchAction:\s*"pan-y pinch-zoom"/);
  assert.match(src, /touch-pan-y/);
  // Capture only after a horizontal lock — not on pointer down.
  assert.match(src, /Do not capture yet/);
  assert.doesNotMatch(
    src,
    /modeRef\.current =\s*edgeNavEnabled && zone !== "center" \? "edge-nav" : "spin";\s*e\.currentTarget\.setPointerCapture/,
  );
  assert.match(src, /axisLockRef\.current = Math\.abs\(dx\) > Math\.abs\(dy\) \? "x" : "y"/);
  assert.match(src, /Never preventDefault \/ stopPropagation on this path/);
  assert.match(src, /if \(!e\.shiftKey && absY >= absX\) return;/);
  assert.match(src, /addEventListener\("wheel", onWheel, \{ passive: false \}\)/);
});

test("V3Gallery leaves vertical swipes alone while the 360 slide is active", () => {
  const src = readFileSync(
    join(process.cwd(), "src", "components", "V3Gallery.tsx"),
    "utf8",
  );
  assert.match(src, /touchAction:\s*"pan-y pinch-zoom"/);
  assert.match(
    src,
    /onTouchStart=\{active\?\.type === "spin360" \? undefined : handleTouchStart\}/,
  );
  assert.match(
    src,
    /onTouchMove=\{active\?\.type === "spin360" \? undefined : handleTouchMove\}/,
  );
  assert.match(
    src,
    /onTouchEnd=\{active\?\.type === "spin360" \? undefined : handleTouchEnd\}/,
  );
  assert.match(src, /if \(isHorizontalSwipe\.current === false\) \{\s*isDragging\.current = false;\s*return;/);
});
