import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const publicRoot = join(process.cwd(), "public");

function read(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

test("Celtic Mist / Trail Mix / Filament PDPs use footwear-pdp-surface white studio", () => {
  const page = read("app/products/[slug]/page.tsx");
  assert.match(page, /isCelticMist \|\| isTrailMix \|\| isFilament/);
  assert.match(page, /footwear-pdp-surface/);
});

test("secondary pages and 404 use studio-white-page", () => {
  for (const rel of [
    "app/reviews/page.tsx",
    "app/contact/page.tsx",
    "app/careers/page.tsx",
    "app/affiliates/page.tsx",
    "app/privacy/page.tsx",
    "app/terms/page.tsx",
    "app/apparel/ApparelSubcategoryContent.tsx",
    "app/not-found.tsx",
  ]) {
    const src = read(rel);
    assert.match(src, /studio-white-page/, rel);
    assert.doesNotMatch(src, /className="bg-texture-white/, rel);
  }
  const notFound = read("app/not-found.tsx");
  assert.match(notFound, /rounded-\[2px\]/);
  assert.match(notFound, /Go home/i);
  assert.doesNotMatch(notFound, /rounded-full/);
});

test("mobile sticky ATC hides when footer intersects", () => {
  const atc = read("components/cart/AddToCart.tsx");
  assert.match(atc, /querySelector\("footer"\)/);
  assert.match(atc, /footerInView/);
  assert.match(atc, /IntersectionObserver/);
  // Pass #9: FAQ no longer gates sticky ATC — footer hide only.
  assert.doesNotMatch(atc, /faqInStickyBand|faqInView/);
  const pdp = read("app/products/[slug]/page.tsx");
  assert.match(pdp, /data-pdp-faq/);
});

test("apparel listings hide prices on cards", () => {
  const grid = read("components/apparel/ApparelProductGrid.tsx");
  assert.doesNotMatch(grid, /formatCentsAsCurrency/);
  assert.doesNotMatch(grid, /SHOP_PRICE_CLASS/);
});

test("products footwear breadcrumb is monochrome dark, not orange", () => {
  const css = read("components/footwear/footwear-shelf-wall.css");
  assert.match(css, /--fsw-led:\s*#121214/);
  assert.doesNotMatch(css, /--fsw-led:\s*#ff7a33/);
  assert.doesNotMatch(css, /\.fsw__eyebrow\s*\{[^}]*#ff7a33/s);
});

test("Sport Clogs v659 studio + cutout hero assets exist for every color", () => {
  for (const color of ["black", "green", "white"]) {
    for (const path of [
      `images/showroom/slip-ons/${color}/hero-v659.webp`,
      `images/showroom/slip-ons/${color}/angle-03-v659.webp`,
      `images/showroom/slip-ons/${color}/angle-05-v659.webp`,
      `images/showroom/slip-ons/${color}/angle-04-v659.webp`,
      `images/showroom/slip-ons/${color}/angle-01-v659.webp`,
      `images/showroom/slip-ons/${color}/angle-02-v659.webp`,
      `images/showroom/slip-ons/${color}/cutout/hero-v659.webp`,
    ]) {
      assert.ok(existsSync(join(publicRoot, path)), path);
    }
  }
});

test("gender tabs and lace selectors use ≤2px corners", () => {
  const atc = read("components/cart/AddToCart.tsx");
  assert.match(atc, /grid grid-cols-3 gap-1 rounded-\[2px\]/);
  assert.match(atc, /min-h-12 rounded-\[2px\] px-3 py-2\.5/);
  assert.match(
    atc,
    /Secondary \/ Lace Color[\s\S]*rounded-\[2px\] px-3 py-2\.5/,
  );
});
