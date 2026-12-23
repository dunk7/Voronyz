import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)));
const rackSrc = readFileSync(join(root, "ApparelRack.tsx"), "utf8");
const footwearSrc = readFileSync(join(root, "FootwearShowroom.tsx"), "utf8");
const cssSrc = readFileSync(join(root, "showroom.css"), "utf8");

describe("ApparelRack 3D thrifting scrub", () => {
  test("applies 3D transform on the interactive piece (not only an inner visual)", () => {
    assert.match(rackSrc, /node\.style\.transform\s*=/);
    assert.match(rackSrc, /itemRefs/);
    // Must not drive coverflow solely via thrifting-piece__visual refs.
    assert.doesNotMatch(rackSrc, /visualRefs/);
    assert.match(rackSrc, /thrifting-piece__hit/);
  });

  test("uses a sticky scrub track so vertical page scroll advances garments", () => {
    assert.match(rackSrc, /thrifting-scroll-track/);
    assert.match(rackSrc, /thrifting-sticky/);
    assert.match(rackSrc, /progressFromScroll/);
    assert.match(rackSrc, /addEventListener\("scroll"/);
    assert.match(cssSrc, /\.thrifting-scroll-track\s*\{/);
    assert.match(cssSrc, /position:\s*sticky/);
  });

  test("attaches non-passive native wheel listener (no React onWheel preventDefault)", () => {
    assert.match(
      rackSrc,
      /addEventListener\("wheel",\s*onWheel,\s*\{\s*passive:\s*false\s*\}/,
    );
    assert.doesNotMatch(rackSrc, /onWheel=\{/);
    assert.match(cssSrc, /touch-action:\s*pan-y/);
  });

  test("keeps prev/next arrows and click-to-center side garments", () => {
    assert.match(rackSrc, /thrifting-nav--prev/);
    assert.match(rackSrc, /thrifting-nav--next/);
    assert.match(rackSrc, /onPieceClick/);
    assert.match(rackSrc, /activatePieceAt/);
    assert.match(rackSrc, /snapTo\(index\)/);
  });

  test("pointerup without drag resolves garment via elementsFromPoint", () => {
    assert.match(rackSrc, /pieceIndexFromPoint/);
    assert.match(rackSrc, /elementsFromPoint/);
    assert.match(rackSrc, /thrifting-piece__hit/);
    assert.match(rackSrc, /activatePieceAt/);
    assert.match(rackSrc, /router\.push\(href\)/);
    // Side garment centers; centered garment navigates.
    assert.match(rackSrc, /id !== focusIdRef\.current/);
    assert.match(rackSrc, /showroomApparelHref/);
  });

  test("captures pointer on .thrifting-scroll only after the drag threshold", () => {
    const downFn = rackSrc.match(
      /const onPointerDown =[\s\S]*?const onPointerMove/,
    );
    assert.ok(downFn, "expected onPointerDown handler");
    assert.doesNotMatch(downFn![0], /setPointerCapture/);
    assert.doesNotMatch(downFn![0], /draggingRef\.current\s*=\s*true/);

    const moveFn = rackSrc.match(/const onPointerMove =[\s\S]*?const endDrag/);
    assert.ok(moveFn, "expected onPointerMove handler");
    assert.match(moveFn![0], /Math\.abs\(dx\)\s*>\s*6/);
    assert.match(moveFn![0], /drag\.moved\s*=\s*true/);
    assert.match(moveFn![0], /draggingRef\.current\s*=\s*true/);
    assert.match(moveFn![0], /suppressClickRef\.current\s*=\s*true/);
    assert.match(moveFn![0], /e\.currentTarget\.setPointerCapture\(e\.pointerId\)/);
    const movedIdx = moveFn![0].indexOf("drag.moved = true");
    const captureIdx = moveFn![0].indexOf("setPointerCapture");
    assert.ok(
      movedIdx >= 0 && captureIdx > movedIdx,
      "setPointerCapture must run after the drag threshold",
    );

    assert.match(rackSrc, /e\.currentTarget\.releasePointerCapture\(e\.pointerId\)/);
    assert.match(rackSrc, /className="thrifting-scroll"/);
    assert.match(rackSrc, /onPointerDown=\{onPointerDown\}/);
    assert.match(rackSrc, /onPointerMove=\{onPointerMove\}/);
    // Must not capture via the stage ref (that steals move/up/click from garments).
    assert.doesNotMatch(
      rackSrc,
      /stageRef\.current[\s\S]{0,80}setPointerCapture/,
    );
  });

  test("ArrowLeft/ArrowRight work when sticky rack is ≥50% in view; ends fade chevron only", () => {
    assert.match(rackSrc, /stickyRef/);
    assert.match(rackSrc, /io\.observe\(sticky\)/);
    assert.doesNotMatch(rackSrc, /io\.observe\(root\)/);
    assert.match(rackSrc, /intersectionRatio\s*>=\s*0\.5/);
    assert.match(rackSrc, /dataset\.apparelRackActive/);
    assert.match(footwearSrc, /dataset\.apparelRackActive\s*===\s*"1"/);
    assert.match(rackSrc, /ArrowLeft/);
    assert.match(rackSrc, /ArrowRight/);
    assert.match(rackSrc, /data-at-end/);
    assert.match(cssSrc, /\.thrifting-nav\[data-at-end="true"\]/);
    assert.match(cssSrc, /opacity:\s*0\.35/);
    assert.match(cssSrc, /\.thrifting-piece--white-tee/);
    assert.match(cssSrc, /\.thrifting-piece--white-hoodie/);
  });

  test("desktop sticky panel fills the viewport and CTA stays white on hover", () => {
    // Pass #7: compact sticky stage so LISTINGS follows without a multi-viewport void.
    assert.match(
      cssSrc,
      /@media \(min-width:\s*721px\)\s*\{[\s\S]*?\.thrifting-sticky\s*\{[^}]*min-height:\s*min\(78svh,\s*46rem\)/,
    );
    assert.match(cssSrc, /min-height:\s*clamp\(26rem,\s*62svh,\s*42rem\)/);
    assert.match(cssSrc, /width:\s*clamp\(11\.5rem,\s*15\.5vw,\s*16\.75rem\)/);
    const ctaHover = cssSrc.match(/\.thrifting-cta:hover\s*\{([^{}]*)\}/);
    assert.ok(ctaHover, "expected .thrifting-cta:hover rule");
    assert.match(ctaHover![1]!, /background:\s*#ffffff/);
    assert.doesNotMatch(ctaHover![1]!, /background:\s*#121212/);
  });

  test("scrub distance stays tight so the rack does not leave a ~3000px void", () => {
    assert.match(rackSrc, /SCRUB_PX_PER_STEP\s*=\s*160/);
    assert.doesNotMatch(rackSrc, /SCRUB_PX_PER_STEP\s*=\s*560/);
  });

  test("ancestors use overflow-x clip so sticky is not broken", () => {
    assert.match(cssSrc, /overflow-x:\s*clip/);
    const scrollRule = cssSrc.match(/\.thrifting-scroll\s*\{([^{}]*)\}/);
    assert.ok(scrollRule, "expected .thrifting-scroll rule");
    const body = scrollRule![1]!.replace(/\/\*[\s\S]*?\*\//g, "");
    assert.match(body, /overflow-x:\s*clip/);
    assert.doesNotMatch(body, /overflow:\s*hidden/);
  });
});
