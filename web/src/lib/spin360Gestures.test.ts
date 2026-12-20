import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  SPIN360_EDGE_NAV_THRESHOLD_PX,
  SPIN360_EDGE_RATIO,
  spin360EdgeSwipeDirection,
  spin360FlickAwayDirection,
  spin360PointerZone,
} from "./spin360Gestures";

test("spin360PointerZone maps left/center/right strips", () => {
  assert.equal(spin360PointerZone(10, 0, 100, 0.2), "left-edge");
  assert.equal(spin360PointerZone(50, 0, 100, 0.2), "center");
  assert.equal(spin360PointerZone(95, 0, 100, 0.2), "right-edge");
  // Bounds offset
  assert.equal(spin360PointerZone(210, 200, 100, 0.18), "left-edge");
  assert.equal(spin360PointerZone(250, 200, 100, 0.18), "center");
});

test("spin360EdgeSwipeDirection requires threshold and canNavigate flags", () => {
  assert.equal(
    spin360EdgeSwipeDirection(-(SPIN360_EDGE_NAV_THRESHOLD_PX - 1), {
      canNavigatePrev: true,
      canNavigateNext: true,
    }),
    null,
  );
  assert.equal(
    spin360EdgeSwipeDirection(-SPIN360_EDGE_NAV_THRESHOLD_PX, {
      canNavigatePrev: true,
      canNavigateNext: true,
    }),
    "next",
  );
  assert.equal(
    spin360EdgeSwipeDirection(SPIN360_EDGE_NAV_THRESHOLD_PX, {
      canNavigatePrev: true,
      canNavigateNext: true,
    }),
    "prev",
  );
  assert.equal(
    spin360EdgeSwipeDirection(-80, {
      canNavigatePrev: true,
      canNavigateNext: false,
    }),
    null,
  );
  assert.equal(
    spin360EdgeSwipeDirection(80, {
      canNavigatePrev: false,
      canNavigateNext: true,
    }),
    null,
  );
});

test("spin360FlickAwayDirection needs distance, speed, and matching sign", () => {
  assert.equal(
    spin360FlickAwayDirection(-120, -0.8, {
      canNavigatePrev: true,
      canNavigateNext: true,
    }),
    "next",
  );
  assert.equal(
    spin360FlickAwayDirection(120, 0.8, {
      canNavigatePrev: true,
      canNavigateNext: true,
    }),
    "prev",
  );
  // Too slow
  assert.equal(
    spin360FlickAwayDirection(-150, -0.2, {
      canNavigatePrev: true,
      canNavigateNext: true,
    }),
    null,
  );
  // Too short
  assert.equal(
    spin360FlickAwayDirection(-80, -0.9, {
      canNavigatePrev: true,
      canNavigateNext: true,
    }),
    null,
  );
  // Conflicting signs
  assert.equal(
    spin360FlickAwayDirection(-120, 0.9, {
      canNavigatePrev: true,
      canNavigateNext: true,
    }),
    null,
  );
});

test("default edge ratio leaves a usable center spin area", () => {
  assert.ok(SPIN360_EDGE_RATIO >= 0.12 && SPIN360_EDGE_RATIO <= 0.25);
  const width = 390;
  const left = width * SPIN360_EDGE_RATIO;
  const right = width * (1 - SPIN360_EDGE_RATIO);
  assert.ok(right - left > width * 0.5, "center should be majority of width");
});

test("V3Gallery wires 360 escape navigation and keeps mobile arrows", () => {
  const src = readFileSync(
    join(process.cwd(), "src", "components", "V3Gallery.tsx"),
    "utf8",
  );
  assert.match(src, /onGalleryNavigate/);
  assert.match(src, /canNavigatePrev=\{activeIndex > 0\}/);
  assert.match(src, /canNavigateNext=\{activeIndex < media\.length - 1\}/);
  // Arrows must not be desktop-only (that trapped mobile users on 360).
  assert.doesNotMatch(
    src,
    /hidden sm:flex items-center justify-center w-10 h-10/,
  );
  assert.match(src, /active\?\.type === "spin360"/);
});

test("Spin360Viewer exposes edge/flick gallery escape props", () => {
  const src = readFileSync(
    join(process.cwd(), "src", "components", "Spin360Viewer.tsx"),
    "utf8",
  );
  assert.match(src, /onGalleryNavigate/);
  assert.match(src, /spin360PointerZone/);
  assert.match(src, /spin360EdgeSwipeDirection/);
  assert.match(src, /spin360FlickAwayDirection/);
  assert.match(src, /Edges or arrows for more photos/);
});
