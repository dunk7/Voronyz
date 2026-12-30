import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { getProductThumbnail } from "./productImages";
import {
  SLIP_ONS_PRICE_CENTS,
  SLIP_ONS_SHOWROOM_IMAGES,
  SPORT_CLOGS_NAME,
  SPORT_CLOGS_RENDER_CACHE,
  SPORT_CLOGS_RENDER_FRAMES,
  sportClogsRenderPath,
} from "./footwear";
import {
  SHOWROOM_FOOTWEAR,
  showroomColorImagesForProduct,
  showroomHeroForColor,
} from "./showroom";
import { STL_SHOE_MEDIA } from "./stlFiles";

const publicRoot = join(process.cwd(), "public");

const SLIP_ONS_STUDIO_FRAMES = SPORT_CLOGS_RENDER_FRAMES.map(
  (frame) => `${frame}-${SPORT_CLOGS_RENDER_CACHE}`,
);

test("Sport Clogs gallery leads with pure-side hero and stays $45", () => {
  assert.equal(
    SLIP_ONS_SHOWROOM_IMAGES[0],
    sportClogsRenderPath("black", "hero"),
  );
  assert.equal(SLIP_ONS_SHOWROOM_IMAGES.length, 6);
  assert.deepEqual(
    [...SLIP_ONS_SHOWROOM_IMAGES],
    SPORT_CLOGS_RENDER_FRAMES.map((frame) =>
      sportClogsRenderPath("black", frame),
    ),
  );
  assert.equal(SLIP_ONS_PRICE_CENTS, 4500);
  assert.equal(SPORT_CLOGS_NAME, "Sport Clogs");
  assert.doesNotMatch(SPORT_CLOGS_NAME, /Voronyz/i);
  assert.doesNotMatch(SPORT_CLOGS_NAME, /small-batch/i);
  assert.doesNotMatch(SPORT_CLOGS_NAME, /Siraya/i);
  assert.equal(
    getProductThumbnail({ slug: "slip-ons" }),
    sportClogsRenderPath("black", "hero"),
  );
});

test("Sport Clogs showroom listing photo files exist in public/", () => {
  for (const src of SLIP_ONS_SHOWROOM_IMAGES) {
    const abs = join(publicRoot, src.replace(/^\//, ""));
    assert.ok(existsSync(abs), `missing ${src}`);
  }
});

test("Sport Clogs ship 6-angle v659 studio stills + transparent rail cutouts", () => {
  const mapped = showroomColorImagesForProduct("slip-ons");
  assert.ok(mapped);
  for (const color of ["black", "green", "white"] as const) {
    assert.equal(mapped![color]?.length, 6);
    assert.equal(
      mapped![color]![0],
      sportClogsRenderPath(color, "hero"),
    );
    // No duplicate thumbnails in the gallery set.
    assert.equal(new Set(mapped![color]).size, mapped![color]!.length);
    for (const frame of SLIP_ONS_STUDIO_FRAMES) {
      const studio = `/images/showroom/slip-ons/${color}/${frame}.webp`;
      assert.ok(existsSync(join(publicRoot, studio.slice(1))), studio);
      assert.ok(mapped![color]!.includes(studio), studio);
    }
    const cutout = `/images/showroom/slip-ons/${color}/cutout/hero-${SPORT_CLOGS_RENDER_CACHE}.webp`;
    assert.ok(existsSync(join(publicRoot, cutout.slice(1))), cutout);
  }

  const slipOns = SHOWROOM_FOOTWEAR.find((item) => item.id === "slip-ons");
  assert.ok(slipOns);
  assert.equal(slipOns!.mirrorX, undefined);
  assert.match(
    showroomHeroForColor(slipOns!, "black"),
    new RegExp(`/cutout/hero-${SPORT_CLOGS_RENDER_CACHE}\\.webp$`),
  );
  assert.match(
    showroomHeroForColor(slipOns!, "green"),
    new RegExp(`/cutout/hero-${SPORT_CLOGS_RENDER_CACHE}\\.webp$`),
  );
  assert.match(
    showroomHeroForColor(slipOns!, "white"),
    new RegExp(`/cutout/hero-${SPORT_CLOGS_RENDER_CACHE}\\.webp$`),
  );
  assert.equal(slipOns!.priceCents, 4500);
  assert.equal(slipOns!.name, "Sport Clogs");
});

test("Sport Clogs STL card leads with Black Cycles studio hero", () => {
  const media = STL_SHOE_MEDIA["slip-ons"];
  assert.equal(media.images[0], sportClogsRenderPath("black", "hero"));
  assert.ok(
    existsSync(
      join(publicRoot, sportClogsRenderPath("black", "hero").slice(1)),
    ),
  );
  assert.ok(
    existsSync(
      join(publicRoot, `images/showroom/cutouts/slip-ons-${SPORT_CLOGS_RENDER_CACHE}.webp`),
    ),
  );
  assert.equal(
    existsSync(join(publicRoot, "images/showroom/cutouts/slip-ons-v730.webp")),
    false,
  );
});

test("Sport Clogs no longer ship v730 gcode-toolpath renders", () => {
  for (const color of ["black", "green", "white"] as const) {
    for (const frame of [
      "hero",
      "side_lateral",
      "side_medial",
      "front_34",
      "rear_34",
      "top",
      "bottom",
    ] as const) {
      const studio = join(
        publicRoot,
        `images/showroom/slip-ons/${color}/${frame}-v730.webp`,
      );
      const cutout = join(
        publicRoot,
        `images/showroom/slip-ons/${color}/cutout/${frame}-v730.webp`,
      );
      assert.equal(existsSync(studio), false, studio);
      assert.equal(existsSync(cutout), false, cutout);
    }
  }
});
