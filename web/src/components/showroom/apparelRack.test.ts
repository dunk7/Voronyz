import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)));
const rackSrc = readFileSync(join(root, "ApparelRack.tsx"), "utf8");
const experienceSrc = readFileSync(join(root, "ShowroomExperience.tsx"), "utf8");
const footwearSrc = readFileSync(join(root, "FootwearShowroom.tsx"), "utf8");
const cssSrc = readFileSync(join(root, "showroom.css"), "utf8");

describe("ApparelRack hanger clothes-rack — no vertical scroll-hijack", () => {
  test("ShowroomExperience mounts ApparelRack (not studio grid)", () => {
    assert.match(experienceSrc, /ApparelRack/);
    assert.doesNotMatch(experienceSrc, /ApparelStudioGrid/);
    assert.ok(existsSync(join(root, "ApparelRack.tsx")));
  });

  test("garments hang on a metal rail with boutique hangers", () => {
    assert.match(rackSrc, /BoutiqueHanger/);
    assert.match(rackSrc, /StraightRail/);
    assert.match(rackSrc, /handrail-hanger/);
    assert.match(rackSrc, /\/apparel\/hanger\.webp/);
    assert.match(rackSrc, /handrail-rail-wrap/);
    assert.match(cssSrc, /\.handrail-rail-wrap\s*\{/);
    assert.match(cssSrc, /\.handrail-hanger\s*\{/);
  });

  test("uses horizontal overflow scroll + snap — no sticky scrub track", () => {
    assert.match(rackSrc, /handrail-scroll/);
    assert.match(cssSrc, /overflow-x:\s*auto/);
    assert.match(cssSrc, /scroll-snap-type:\s*x\s+mandatory/);
    assert.doesNotMatch(rackSrc, /thrifting-scroll-track|progressFromScroll|SCRUB_PX/);
    // Horizontal scroller only — never window scroll driving the rack.
    assert.match(rackSrc, /root\.addEventListener\("scroll"/);
    assert.doesNotMatch(rackSrc, /window\.addEventListener\("scroll"/);
    assert.doesNotMatch(cssSrc, /\.thrifting-scroll-track\s*\{/);
    assert.doesNotMatch(cssSrc, /\.thrifting-sticky\s*\{[^}]*position:\s*sticky/);
  });

  test("never converts vertical wheel into rack motion (no page scroll hijack)", () => {
    assert.doesNotMatch(rackSrc, /onWheel/);
    assert.doesNotMatch(rackSrc, /deltaY/);
    assert.doesNotMatch(rackSrc, /addEventListener\("wheel"/);
    assert.doesNotMatch(rackSrc, /scrollLeft\s*\+=\s*e\.deltaY/);
  });

  test("square Zellerfeld arrow buttons + mouse drag + prefetch Links", () => {
    assert.match(rackSrc, /CarouselChevron/);
    assert.match(rackSrc, /handrail-nav--prev/);
    assert.match(rackSrc, /handrail-nav--next/);
    assert.match(cssSrc, /\.handrail-nav\s*\{[^}]*border-radius:\s*2px/s);
    assert.match(rackSrc, /onPointerDown/);
    assert.match(rackSrc, /setPointerCapture/);
    assert.match(rackSrc, /prefetch/);
    assert.match(rackSrc, /showroomApparelHref/);
    assert.match(rackSrc, /from "next\/image"/);
  });

  test("ArrowLeft/ArrowRight only when rack ≥50% in view; ends fade chevron", () => {
    assert.match(rackSrc, /stageRef/);
    assert.match(rackSrc, /io\.observe\(stage\)/);
    assert.match(rackSrc, /intersectionRatio\s*>=\s*0\.5/);
    assert.match(rackSrc, /dataset\.apparelRackActive/);
    assert.match(footwearSrc, /dataset\.apparelRackActive\s*===\s*"1"/);
    assert.match(rackSrc, /ArrowLeft/);
    assert.match(rackSrc, /ArrowRight/);
    assert.match(rackSrc, /data-at-end/);
    assert.match(cssSrc, /\.handrail-nav\[data-at-end="true"\]/);
    assert.match(cssSrc, /opacity:\s*0\.35/);
  });

  test("pure white studio framing behind garments", () => {
    assert.match(rackSrc, /data-apparel-white-stage/);
    assert.match(cssSrc, /\.handrail\s*\{[^}]*background:\s*#ffffff/s);
    assert.match(cssSrc, /\.handrail-stage\s*\{[^}]*background:\s*#ffffff/s);
    assert.match(cssSrc, /\.showroom-stage--apparel\s*\{[^}]*background:\s*#ffffff/s);
  });
});
