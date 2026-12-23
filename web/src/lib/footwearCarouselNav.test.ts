import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const css = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../components/showroom/showroom.css"),
  "utf8",
);

test("homepage footwear carousel arrows sit on the shoe-name row, not over the photo", () => {
  assert.match(css, /\.showroom-carousel__nav\s*\{[^}]*top:\s*auto/s);
  assert.match(css, /\.showroom-carousel__nav\s*\{[^}]*bottom:\s*(?:var\([^)]+,\s*)?calc/s);
  assert.match(css, /--showroom-nav-bottom/);
  assert.doesNotMatch(css, /\.showroom-carousel__nav\s*\{[^}]*top:\s*42%/s);

  const showroom = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "../components/showroom/FootwearShowroom.tsx"),
    "utf8",
  );
  assert.match(showroom, /showroom-label__name/);
  assert.match(showroom, /--showroom-nav-bottom/);
});

test("homepage footwear carousel Prev and Next share identical square button chrome", () => {
  assert.match(css, /\.showroom-carousel__nav--prev,\s*\n?\s*\.showroom-carousel__nav--next/);
  assert.match(
    css,
    /\.showroom-carousel__nav--prev,\s*\n?\s*\.showroom-carousel__nav--next\s*\{[^}]*background:\s*#ffffff/s,
  );
  assert.match(css, /\.showroom-carousel__nav\s*\{[^}]*border-radius:\s*2px/s);
  assert.doesNotMatch(
    css,
    /\.showroom-carousel__nav--next\s*\{[^}]*background:\s*#0b0b0d/s,
  );
  // Hover keeps white fill + border shift (never black invert that sticks after click).
  assert.match(css, /@media \(hover:\s*hover\) and \(pointer:\s*fine\)/);
  assert.match(
    css,
    /\.showroom-carousel__nav:hover:not\(:disabled\)\s*\{[^}]*background:\s*#ffffff/s,
  );
  assert.doesNotMatch(
    css,
    /\.showroom-carousel__nav:hover:not\(:disabled\)[^{]*\{[^}]*background:\s*#0b0b0d/s,
  );
  assert.match(
    css,
    /\.showroom-carousel__nav:focus-visible:not\(:disabled\)\s*\{[^}]*background:\s*#ffffff/s,
  );
  assert.match(
    css,
    /\.showroom-carousel__nav:focus:not\(:focus-visible\)[\s\S]*?background:\s*#ffffff/,
  );
});

test("desktop footwear carousel hides side shoe names so arrows sit on the active label", () => {
  assert.match(
    css,
    /@media \(min-width:\s*768px\)\s*\{[\s\S]*\.showroom-carousel--rail \.showroom-shelf:not\(\.showroom-shelf--active\) \.showroom-label[\s\S]*opacity:\s*0/,
  );
});
