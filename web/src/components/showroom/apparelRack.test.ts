import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)));
const rackSrc = readFileSync(join(root, "ApparelRack.tsx"), "utf8");
const experienceSrc = readFileSync(join(root, "ShowroomExperience.tsx"), "utf8");
const footwearSrc = readFileSync(join(root, "FootwearShowroom.tsx"), "utf8");
const cssSrc = readFileSync(join(root, "showroom.css"), "utf8");
const showroomLib = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../../lib/showroom.ts"),
  "utf8",
);

describe("ApparelRack horizontal browse — no hangers, infinite wrap", () => {
  test("ShowroomExperience mounts ApparelRack (not studio grid)", () => {
    assert.match(experienceSrc, /ApparelRack/);
    assert.doesNotMatch(experienceSrc, /ApparelStudioGrid/);
    assert.ok(existsSync(join(root, "ApparelRack.tsx")));
  });

  test("hangers and boutique hanger assets are gone", () => {
    assert.doesNotMatch(rackSrc, /BoutiqueHanger/);
    assert.doesNotMatch(rackSrc, /StraightRail/);
    assert.doesNotMatch(rackSrc, /handrail-hanger/);
    assert.doesNotMatch(rackSrc, /\/apparel\/hanger\.webp/);
    assert.doesNotMatch(rackSrc, /handrail-wire/);
    assert.doesNotMatch(rackSrc, /handrail-price-tag/);
    assert.match(cssSrc, /clip-path:\s*none/);
    assert.doesNotMatch(cssSrc, /clip-path:\s*inset\(4\.5%/);
  });

  test("rail order is locked alternating tee/hoodie sequence", () => {
    assert.match(showroomLib, /APPAREL_RAIL_ORDER/);
    assert.match(showroomLib, /voronyz-oversized-tee[\s\S]*black/);
    assert.match(showroomLib, /voronyz-core-hoodie[\s\S]*grey/);
  });

  test("infinite wrap-around matches footwear LOOP_COPIES pattern", () => {
    assert.match(rackSrc, /LOOP_COPIES\s*=\s*3/);
    assert.match(rackSrc, /teleportToMiddle/);
    assert.match(rackSrc, /loopSlides/);
    assert.match(rackSrc, /touchingRef/);
    assert.match(rackSrc, /SETTLE_MS/);
    assert.match(rackSrc, /scrollend/);
    assert.match(rackSrc, /settledId/);
  });

  test("single Shop Apparel CTA — no duplicate View All / Shop the Collection", () => {
    assert.match(rackSrc, /handrail-shop/);
    assert.match(rackSrc, /Shop Apparel/);
    assert.match(rackSrc, /href="\/apparel"/);
    assert.doesNotMatch(rackSrc, /View All Apparel/);
    assert.doesNotMatch(rackSrc, /Shop the Collection/);
    assert.doesNotMatch(rackSrc, /handrail-cta/);
  });

  test("uses horizontal overflow scroll + snap — no sticky scrub track", () => {
    assert.match(rackSrc, /handrail-scroll/);
    assert.match(cssSrc, /overflow-x:\s*auto/);
    assert.match(cssSrc, /scroll-snap-type:\s*x\s+mandatory/);
    assert.doesNotMatch(rackSrc, /thrifting-scroll-track|progressFromScroll|SCRUB_PX/);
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
    assert.match(rackSrc, /router\.prefetch/);
  });

  test("ArrowLeft/ArrowRight only when rack ≥50% in view", () => {
    assert.match(rackSrc, /stageRef/);
    assert.match(rackSrc, /io\.observe\(stage\)/);
    assert.match(rackSrc, /intersectionRatio\s*>=\s*0\.5/);
    assert.match(rackSrc, /dataset\.apparelRackActive/);
    assert.match(footwearSrc, /dataset\.apparelRackActive\s*===\s*"1"/);
    assert.match(rackSrc, /ArrowLeft/);
    assert.match(rackSrc, /ArrowRight/);
  });

  test("pure white studio framing behind garments + no browse prices", () => {
    assert.match(rackSrc, /data-apparel-white-stage/);
    assert.match(cssSrc, /\.handrail\s*\{[^}]*background:\s*#ffffff/s);
    assert.match(cssSrc, /\.handrail-stage\s*\{[^}]*background:\s*#ffffff/s);
    assert.match(cssSrc, /\.showroom-stage--apparel\s*\{[^}]*background:\s*#ffffff/s);
    assert.doesNotMatch(rackSrc, /tagPrice|handrail-caption__price|handrail-price-tag/);
  });

  test("rack stays GPU-composited — no multi drop-shadow or width thrash", () => {
    // Full .handrail-garment drop-shadows stay banned; --light silhouette is OK.
    assert.doesNotMatch(
      cssSrc,
      /\.handrail-garment\s*\{[^}]*filter:\s*drop-shadow/s,
    );
    assert.match(
      cssSrc,
      /\.handrail-garment--light\s*\{[^}]*filter:\s*[\s\S]*drop-shadow/s,
    );
    assert.doesNotMatch(
      cssSrc,
      /\.handrail-piece\s*\{[^}]*transition:\s*width/s,
    );
    assert.match(cssSrc, /\.handrail-garment::after/);
    assert.match(rackSrc, /will-change:\s*transform|handrail-piece__visual/);
    assert.match(rackSrc, /translate3d\(/);
    assert.match(rackSrc, /decoding="async"/);
    assert.match(rackSrc, /progressFillRef/);
    assert.doesNotMatch(rackSrc, /setProgress\(/);
    assert.match(cssSrc, /content-visibility:\s*visible/);
    assert.match(cssSrc, /\.handrail-piece--hoodie\s+\.handrail-garment/);
    // Hood tip must never clip — contain + generous top pad, no garment overflow:hidden.
    assert.match(
      cssSrc,
      /\.handrail-garment(?:__img| img)\s*\{[^}]*object-fit:\s*contain/s,
    );
    assert.match(
      cssSrc,
      /\.handrail-piece--hoodie\s+\.handrail-garment\s*\{[^}]*padding:\s*16%/s,
    );
    assert.doesNotMatch(
      cssSrc,
      /\.handrail-garment\s*\{[^}]*overflow:\s*hidden/s,
    );
  });

  test("tees and hoodies stay face-forward — no profile rotateY twist", () => {
    assert.doesNotMatch(rackSrc, /PROFILE_ROTATE|rotateY\(/);
    assert.match(rackSrc, /FOCUS_SCALE|IDLE_SCALE/);
    assert.match(rackSrc, /scale\(/);
  });

  test("pronounced continuous focus scale via rAF DOM transforms (no scroll re-renders)", () => {
    assert.match(rackSrc, /FOCUS_SCALE\s*=\s*1\.1[0-9]/);
    assert.match(rackSrc, /IDLE_SCALE\s*=\s*0\.7[0-9]/);
    assert.match(rackSrc, /applyFocusScales/);
    assert.match(rackSrc, /scaleFromDistance/);
    assert.match(rackSrc, /visualRefs/);
    assert.match(rackSrc, /visual\.style\.transform/);
    assert.match(rackSrc, /transition\s*=\s*"none"/);
    // Viewport rects — not offsetLeft — so track padding cannot skew the focus peak.
    assert.match(rackSrc, /getBoundingClientRect/);
    // Scale must not be driven by React state every scroll pixel.
    assert.doesNotMatch(rackSrc, /setScale\(/);
    assert.match(cssSrc, /will-change:\s*transform,\s*opacity/);
  });

  test("rack apparel WebPs stay lightweight under 60KB", () => {
    const apparelDir = join(
      dirname(fileURLToPath(import.meta.url)),
      "../../../public/images/showroom/apparel",
    );
    for (const name of [
      "tee-black-v5.webp",
      "tee-white-v6.webp",
      "tee-grey-v5.webp",
      "hoodie-black-v5.webp",
      "hoodie-white-v5.webp",
      "hoodie-grey-v5.webp",
    ]) {
      const file = join(apparelDir, name);
      assert.ok(existsSync(file), name);
      const { size } = statSync(file);
      assert.ok(
        size <= 60 * 1024,
        `${name} is ${Math.round(size / 1024)}KB (want ≤60KB)`,
      );
    }
  });

  test("white rack WebPs are not the over-keyed stubs from the Dec 26 polish", () => {
    const apparelDir = join(
      dirname(fileURLToPath(import.meta.url)),
      "../../../public/images/showroom/apparel",
    );
    // Damaged bake was ~3KB (tee) / ~9KB (hoodie) with sleeves erased.
    // Paper-flat white v5 was ~5.7KB with the logo eaten; intact v6 stays above that.
    const tee = statSync(join(apparelDir, "tee-white-v6.webp")).size;
    const hoodie = statSync(join(apparelDir, "hoodie-white-v5.webp")).size;
    assert.ok(tee >= 8 * 1024, `tee-white-v6.webp is only ${tee}B`);
    assert.ok(hoodie >= 10 * 1024, `hoodie-white-v5.webp is only ${hoodie}B`);
  });

  test("rack cutouts are true alpha WebPs (no baked white plate)", () => {
    // showroom.ts must point at the live alpha set; CSS must not force a white img plate.
    assert.match(showroomLib, /tee-grey-v5\.webp/);
    assert.match(showroomLib, /tee-white-v6\.webp/);
    assert.match(showroomLib, /hoodie-white-v5\.webp/);
    assert.match(cssSrc, /background:\s*transparent\s*!important/);
  });
});
