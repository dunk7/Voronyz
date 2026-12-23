import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { shouldShowMobileStickyAtc } from "./pdpMobileStickyAtc";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

test("sticky ATC shows when inline ATC scrolled above viewport", () => {
  assert.equal(
    shouldShowMobileStickyAtc({ inlineAtcBottom: -1, footerInView: false }),
    true,
  );
  assert.equal(
    shouldShowMobileStickyAtc({ inlineAtcBottom: 0, footerInView: false }),
    false,
  );
  assert.equal(
    shouldShowMobileStickyAtc({ inlineAtcBottom: 120, footerInView: false }),
    false,
  );
});

test("sticky ATC hides when footer is in view", () => {
  assert.equal(
    shouldShowMobileStickyAtc({ inlineAtcBottom: -40, footerInView: true }),
    false,
  );
  assert.equal(
    shouldShowMobileStickyAtc({ inlineAtcBottom: -40, footerInView: false }),
    true,
  );
});

test("AddToCart wires sticky helper and mounts .pdp-mobile-sticky-atc", () => {
  const atc = read("components/cart/AddToCart.tsx");
  assert.match(atc, /shouldShowMobileStickyAtc/);
  assert.match(atc, /pdp-mobile-sticky-atc/);
  assert.match(atc, /querySelector\("footer"\)/);
  assert.match(atc, /footerInView/);
  // Pass #9: FAQ intersection must not gate sticky visibility.
  assert.doesNotMatch(atc, /faqInStickyBand|faqInView/);
  assert.doesNotMatch(atc, /querySelector\("\[data-pdp-faq\]"\)/);
});

test("FAQ keeps mobile padding so rows clear the sticky bar", () => {
  const pdp = read("app/products/[slug]/page.tsx");
  assert.match(pdp, /data-pdp-faq/);
  assert.match(pdp, /max-md:pb-24/);
  assert.match(pdp, /max-md:scroll-mt-24/);
});
