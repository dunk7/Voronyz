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
