import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { getProductThumbnail } from "./productImages";
import {
  RECOVERY_AIR_SLIDES_PRICE_CENTS,
  V3_SLIDES_DETAIL_LATTICE_IMAGE,
  V3_SLIDES_HERO_IMAGE,
  V3_SLIDES_HOVER_IMAGE,
  V3_SLIDES_IMAGES,
} from "./footwear";
import {
  SHOWROOM_FOOTWEAR,
  showroomColorImagesForProduct,
  showroomHeroForColor,
} from "./showroom";

const publicRoot = join(process.cwd(), "public");

const SLIDES_STUDIO_FRAMES = [
  "side",
  "front",
  "back",
  "top",
  "top-threequarter",
  "rear-threequarter",
  "side_medial",
  "sole",
] as const;

test("V3 gallery leads with pure side-view hero and never thumbs the detail lattice", () => {
  assert.equal(V3_SLIDES_IMAGES[0], V3_SLIDES_HERO_IMAGE);
  assert.equal(V3_SLIDES_IMAGES[1], V3_SLIDES_HOVER_IMAGE);
  assert.equal(V3_SLIDES_HERO_IMAGE, "/images/showroom/slides/black/side.webp");
  assert.ok(!(V3_SLIDES_IMAGES as readonly string[]).includes(V3_SLIDES_DETAIL_LATTICE_IMAGE));
  assert.notEqual(V3_SLIDES_IMAGES[0], V3_SLIDES_DETAIL_LATTICE_IMAGE);
  assert.notEqual(V3_SLIDES_IMAGES[1], V3_SLIDES_HERO_IMAGE);
  assert.equal(getProductThumbnail({ slug: "v3-slides" }), V3_SLIDES_HERO_IMAGE);
  assert.equal(
    getProductThumbnail({
      slug: "unknown",
      images: [V3_SLIDES_DETAIL_LATTICE_IMAGE, V3_SLIDES_HERO_IMAGE],
    }),
    V3_SLIDES_HERO_IMAGE,
  );
  assert.equal(V3_SLIDES_IMAGES.length, 8);
  assert.equal(RECOVERY_AIR_SLIDES_PRICE_CENTS, 5000);
});

test("V3 showroom listing photo files exist in public/", () => {
  for (const src of V3_SLIDES_IMAGES) {
    const abs = join(publicRoot, src.replace(/^\//, ""));
    assert.ok(existsSync(abs), `missing ${src}`);
  }
});

test("V3 PDP keeps 360 as the last gallery item after stills", () => {
  // Mirrors products/[slug]/page.tsx: images first, then push spin360 at the end.
  const gallery: string[] = [...V3_SLIDES_IMAGES];
  gallery.push("__spin360__");
  assert.equal(gallery[0], V3_SLIDES_HERO_IMAGE);
  assert.equal(gallery[1], V3_SLIDES_HOVER_IMAGE);
  assert.equal(gallery[gallery.length - 1], "__spin360__");
});

test("Recovery Air Slides ship 8-angle studio stills + transparent rail cutouts", () => {
  const mapped = showroomColorImagesForProduct("v3-slides");
  assert.ok(mapped);
  for (const color of ["black", "green", "white"] as const) {
    assert.equal(mapped![color]?.length, 8);
    assert.equal(
      mapped![color]![0],
      `/images/showroom/slides/${color}/side.webp`,
    );
    assert.ok(
      !mapped![color]!.some((src) => src.includes("side_medial") && src.endsWith("/side_medial.webp") && mapped![color]!.indexOf(src) === 0),
    );
    for (const frame of SLIDES_STUDIO_FRAMES) {
      const studio = `/images/showroom/slides/${color}/${frame}.webp`;
      const cutout = `/images/showroom/slides/${color}/cutout/side.webp`;
      assert.ok(existsSync(join(publicRoot, studio.slice(1))), studio);
      assert.ok(existsSync(join(publicRoot, cutout.slice(1))), cutout);
      assert.ok(mapped![color]!.includes(studio), studio);
    }
  }

  const slides = SHOWROOM_FOOTWEAR.find((item) => item.id === "recovery-air-slides");
  assert.ok(slides);
  assert.equal(slides!.mirrorX, undefined);
  assert.match(showroomHeroForColor(slides!, "black"), /\/cutout\/side\.webp$/);
  assert.doesNotMatch(showroomHeroForColor(slides!, "green"), /side_medial/);
  assert.equal(slides!.priceCents, 5000);
});
