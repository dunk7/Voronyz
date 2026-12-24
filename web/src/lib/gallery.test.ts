import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  GALLERY_PHOTOS,
  galleryPhotoFit,
  galleryPhotoLayout,
} from "./gallery";

const PUBLIC_DIR = join(process.cwd(), "public");

/** Slick-surface / weak / lifestyle assets that must never re-enter the catalog. */
const BANNED_GALLERY_SRCS = [
  "/lifestyle/dragonfly-street.jpg",
  "/lifestyle/v3-slides-street.jpg",
  "/gallery/voronyz-01.jpg",
  "/gallery/voronyz-02.jpg",
  "/gallery/voronyz-03.jpg",
  "/products/celtic-mist/use-shoes.jpg",
  "/products/celtic-mist/use-shoes-21x9.jpg",
  "/products/celtic-mist/bottles-trio.jpg",
  "/products/apparel/shirt-lifestyle.jpg",
  "/products/v3-slides/InShot_20260212_195535113.jpg",
  "/products/v3-slides/InShot_20260212_195217163.jpg",
  "/products/v3-slides/side-render-of-both.jpg",
  "/products/slip-ons/listing-cover.jpg",
  "/products/stl-files/dragonflies/01_hero.jpg",
  "/products/stl-files/textured/dragonflies.jpg",
] as const;

test("gallery catalog uses unique ids and real files on disk", () => {
  const ids = GALLERY_PHOTOS.map((photo) => photo.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(GALLERY_PHOTOS.length >= 12);

  for (const photo of GALLERY_PHOTOS) {
    assert.match(photo.src, /^\//);
    assert.ok(photo.alt.trim().length > 12, photo.id);
    assert.match(photo.alt, /Voronyz/i, photo.id);
    const filePath = join(PUBLIC_DIR, photo.src.replace(/^\//, "").split("?")[0]!);
    assert.equal(existsSync(filePath), true, photo.src);
  }
});

test("gallery catalog mixes editorial layouts", () => {
  const layouts = new Set(GALLERY_PHOTOS.map((photo) => galleryPhotoLayout(photo)));
  assert.ok(layouts.has("featured"));
  assert.ok(layouts.has("wide"));
  assert.ok(layouts.has("tall"));
  assert.ok(layouts.has("square"));
});

test("gallery catalog defaults to contain fit so mist bottle is never cropped", () => {
  const mist = GALLERY_PHOTOS.find((p) => p.id === "celtic-mist-spray-dragonflies");
  assert.ok(mist, "mist-bottle Dragonflies hero required");
  assert.equal(mist.src, "/images/celtic-mist-spray.webp");
  assert.equal(galleryPhotoFit(mist), "contain");
  assert.equal(galleryPhotoLayout(mist), "featured");
});

test("gallery catalog excludes slick Dragonflies, lifestyle raws, and weak InShots", () => {
  const sources = GALLERY_PHOTOS.map((photo) => photo.src);
  for (const banned of BANNED_GALLERY_SRCS) {
    assert.equal(sources.includes(banned), false, banned);
  }
  assert.equal(sources.includes("/products/slip-ons/cloud-slides-boat.jpg"), false);
  assert.equal(sources.includes("/season/winter-jump-snow.jpg"), false);
});

test("gallery catalog includes footwear lines and apparel studio renders", () => {
  const sources = GALLERY_PHOTOS.map((photo) => photo.src);
  assert.ok(sources.some((s) => s.includes("dragonflies")));
  assert.ok(sources.some((s) => s.includes("apocalypse-boots")));
  assert.ok(sources.some((s) => s.includes("alien-runners")));
  assert.ok(
    sources.some((s) => s.includes("v3-slides") || s.includes("/slides/")),
  );
  assert.ok(sources.some((s) => s.includes("slip-ons")));
  assert.ok(sources.some((s) => s.includes("hoodie-atelier")));
  assert.ok(sources.some((s) => s.includes("shirt-front") || s.includes("shirt-back")));
  assert.doesNotMatch(
    GALLERY_PHOTOS.map((p) => `${p.caption ?? ""} ${p.alt}`).join(" "),
    /small-batch/i,
  );
});
