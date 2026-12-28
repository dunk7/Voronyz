import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

function read(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

test("About page renders name-origin section between story and quiz promo", () => {
  const page = read("app/about/page.tsx");
  assert.match(page, /AboutNameOrigin/);
  assert.match(page, /AboutStory/);
  assert.match(page, /TakeTheQuizPromo/);

  const storyIdx = page.indexOf("<AboutStory");
  const originIdx = page.indexOf("<AboutNameOrigin");
  const quizIdx = page.indexOf("<TakeTheQuizPromo");
  assert.ok(storyIdx > -1 && originIdx > storyIdx, "name origin follows AboutStory");
  assert.ok(quizIdx > originIdx, "quiz promo follows name origin");
});

test("AboutNameOrigin uses semantic h2/h3 and natural brand/SEO phrasing", () => {
  const src = read("components/about/AboutNameOrigin.tsx");

  assert.match(src, /<h2[\s\S]*?>\s*Why Voronyz\s*<\/h2>/);
  assert.match(
    src,
    /<h3[\s\S]*?>\s*From Voronoi Pattern to Lattice Structures\s*<\/h3>/,
  );
  assert.match(src, /aria-labelledby="about-name-origin-heading"/);

  assert.match(src, /Voronyz takes its name from the/);
  assert.match(src, /Voronoi pattern/);
  assert.match(src, /3D-printed footwear/);
  assert.match(src, /lattice structures/);
  assert.match(src, /cellular\s+structures/);
  assert.match(src, /bone trabeculae/);
  assert.match(src, /leaf veins/);
  assert.match(src, /dragonfly wings/);
  assert.match(src, /Our first models used Voronoi patterns heavily/);
  assert.match(src, /Multi-density lattice engineering/);
});

test("AboutNameOrigin stays elevated — never small-batch or cheap", () => {
  const src = read("components/about/AboutNameOrigin.tsx");
  assert.doesNotMatch(src, /small-batch|small batch|cheap|affordable/i);
});

test("About metadata mentions Voronoi for SEO without stuffing", () => {
  const page = read("app/about/page.tsx");
  assert.match(page, /description:/);
  assert.match(page, /Voronoi/);
  assert.match(page, /3D-printed footwear/);
  assert.doesNotMatch(page, /small-batch|cheap|affordable/i);
});
