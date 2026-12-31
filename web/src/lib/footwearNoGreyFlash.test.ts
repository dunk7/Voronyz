import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = join(process.cwd(), "src");

function read(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

test("showroom shelves never wash black shoes with off-center opacity", () => {
  const css = read("components/showroom/showroom.css");
  // Transparent product stage — opaque #ffffff plates painted white boxes
  // on the architectural grid behind every footwear card.
  assert.match(css, /\.showroom-product\s*\{[^}]*background:\s*transparent/s);
  assert.match(
    css,
    /\.showroom-shelf\s+\.showroom-product\s*\{[^}]*opacity:\s*1/s,
  );
  assert.doesNotMatch(
    css,
    /\.showroom-shelf\s+\.showroom-product\s*\{[^}]*opacity:\s*0\.9/s,
  );
});

test("showroom carousel images decode sync and load eager", () => {
  const src = read("components/showroom/FootwearShowroom.tsx");
  assert.match(src, /loading="eager"/);
  assert.match(src, /decoding="sync"/);
  assert.doesNotMatch(src, /decoding="async"/);
});

test("footwear shelf wall preloads every silhouette", () => {
  const src = read("components/footwear/FootwearShelfWall.tsx");
  assert.match(src, /priority\b/);
  assert.match(src, /loading="eager"/);
  assert.doesNotMatch(src, /priority=\{index\s*</);
});

test("SoftImage defaults to sync decode and keeps grey placeholder off", () => {
  const src = read("components/ui/SoftImage.tsx");
  assert.match(src, /showLogoPlaceholder\s*=\s*false/);
  assert.match(src, /decoding=\{props\.decoding \?\? "sync"\}/);
  assert.doesNotMatch(src, /bg-neutral-100/);
});
