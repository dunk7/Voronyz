import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { getProductThumbnail } from "./productImages";
import {
  V3_SLIDES_DETAIL_LATTICE_IMAGE,
  V3_SLIDES_HERO_IMAGE,
  V3_SLIDES_HOVER_IMAGE,
  V3_SLIDES_IMAGES,
} from "./footwear";

const publicRoot = join(process.cwd(), "public");

test("V3 studio gallery leads with hero and never thumbs the detail lattice", () => {
  assert.equal(V3_SLIDES_IMAGES[0], V3_SLIDES_HERO_IMAGE);
  assert.equal(V3_SLIDES_IMAGES[1], V3_SLIDES_HOVER_IMAGE);
  assert.ok(V3_SLIDES_IMAGES.includes(V3_SLIDES_DETAIL_LATTICE_IMAGE));
  assert.notEqual(V3_SLIDES_IMAGES[0], V3_SLIDES_DETAIL_LATTICE_IMAGE);
  assert.equal(getProductThumbnail({ slug: "v3-slides" }), V3_SLIDES_HERO_IMAGE);
  assert.equal(
    getProductThumbnail({
      slug: "unknown",
      images: [V3_SLIDES_DETAIL_LATTICE_IMAGE, V3_SLIDES_HERO_IMAGE],
    }),
    V3_SLIDES_HERO_IMAGE,
  );
});

test("V3 studio listing photo files exist in public/", () => {
  for (const src of V3_SLIDES_IMAGES) {
    const abs = join(publicRoot, src.replace(/^\//, ""));
    assert.ok(existsSync(abs), `missing ${src}`);
  }
});

test("V3 PDP keeps 360 as gallery slot #2 after hero", () => {
  // Mirrors products/[slug]/page.tsx: images first, then splice spin360 at index 1.
  const gallery: string[] = [...V3_SLIDES_IMAGES];
  gallery.splice(1, 0, "__spin360__");
  assert.equal(gallery[0], V3_SLIDES_HERO_IMAGE);
  assert.equal(gallery[1], "__spin360__");
  assert.equal(gallery[2], V3_SLIDES_HOVER_IMAGE);
});
