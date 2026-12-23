import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)));
const rackSrc = readFileSync(join(root, "ApparelRack.tsx"), "utf8");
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
    assert.match(rackSrc, /snapTo\(index\)/);
  });

  test("captures pointer on .thrifting-scroll (not the parent stage)", () => {
    assert.match(rackSrc, /e\.currentTarget\.setPointerCapture\(e\.pointerId\)/);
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

  test("ArrowLeft/ArrowRight work when rack is ≥50% in view; ends fade chevron only", () => {
    assert.match(rackSrc, /intersectionRatio\s*>=\s*0\.5/);
    assert.match(rackSrc, /ArrowLeft/);
    assert.match(rackSrc, /ArrowRight/);
    assert.match(rackSrc, /data-at-end/);
    assert.match(cssSrc, /\.thrifting-nav\[data-at-end="true"\]/);
    assert.match(cssSrc, /opacity:\s*0\.35/);
    assert.match(cssSrc, /\.thrifting-piece--white-tee/);
    assert.match(cssSrc, /\.thrifting-piece--white-hoodie/);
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
