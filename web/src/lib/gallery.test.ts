import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { GALLERY_PHOTOS, galleryPhotoLayout } from "./gallery";

const PUBLIC_DIR = join(process.cwd(), "public");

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

test("gallery catalog does not include duplicate boat photo or cartoon winter art", () => {
  const sources = GALLERY_PHOTOS.map((photo) => photo.src);
  assert.equal(sources.includes("/products/slip-ons/cloud-slides-boat.jpg"), false);
  assert.equal(sources.includes("/season/winter-jump-snow.jpg"), false);
});
