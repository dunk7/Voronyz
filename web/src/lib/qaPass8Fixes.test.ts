import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

test("products Suspense fallback matches shelf + studio (desktop CLS)", () => {
  const page = read("app/products/page.tsx");
  assert.match(page, /ProductsShelfFallback/);
  assert.match(page, /clamp\(16\.5rem,\s*42vh,\s*26rem\)\s*\+\s*3\.35rem/);
  assert.match(page, /aspect-\[4\/3\]/);
  assert.doesNotMatch(page, /min\(100svh,\s*52rem\)/);
});

test("mobile sticky ATC ignores FAQ intersection; FAQ has pb-24 clearance", () => {
  const atc = read("components/cart/AddToCart.tsx");
  assert.match(atc, /pdp-mobile-sticky-atc/);
  assert.match(atc, /shouldShowMobileStickyAtc/);
  assert.doesNotMatch(atc, /faqInStickyBand|STICKY_BAND_PX/);
  assert.doesNotMatch(atc, /rootMargin:\s*"0px 0px -12% 0px"/);
  const pdp = read("app/products/[slug]/page.tsx");
  assert.match(pdp, /data-pdp-faq/);
  assert.match(pdp, /max-md:pb-24|max-md:scroll-mt-24/);
});

test("carousel Prev/Next stay identical on hover (no dark border mismatch)", () => {
  const css = read("components/showroom/showroom.css");
  assert.match(
    css,
    /\.showroom-carousel__nav:hover:not\(:disabled\)\s*\{[^}]*border-color:\s*#e5e5e5/s,
  );
  assert.match(
    css,
    /\.showroom-carousel__nav:hover:not\(:disabled\)\s*\{[^}]*color:\s*#121212/s,
  );
  assert.doesNotMatch(
    css,
    /\.showroom-carousel__nav:hover:not\(:disabled\)\s*\{[^}]*border-color:\s*#121212/s,
  );
});

test("Trail Mix selected sold-out flavor sub-text is dark ≥4.5:1", () => {
  const atc = read("components/cart/AddToCart.tsx");
  assert.match(
    atc,
    /flavor\.description && \([\s\S]{0,360}text-\[#111111\]/,
  );
  const globals = read("app/globals.css");
  assert.match(
    globals,
    /footwear-pdp-surface button\.bg-black:disabled \.text-white[\s\S]{0,160}#111111/,
  );
});

test("square leftovers ≤2px: sold out, quiz, filament, reviews stars", () => {
  const atc = read("components/cart/AddToCart.tsx");
  assert.match(atc, /soldOut && \(\s*<div className="rounded-\[2px\]/);
  assert.doesNotMatch(atc, /soldOut && \(\s*<div className="rounded-2xl/);

  const products = read("app/products/ProductsContent.tsx");
  assert.match(
    products,
    /rounded-\[2px\] px-3 py-1 text-\[11px\][\s\S]{0,160}Sold Out/,
  );
  assert.doesNotMatch(
    products,
    /rounded-full px-3 py-1 text-\[11px\][\s\S]{0,160}Sold Out/,
  );

  const quiz = read("components/apparel/TakeTheQuizPromo.tsx");
  assert.match(quiz, /rounded-\[2px\]/);
  assert.doesNotMatch(quiz, /rounded-2xl/);

  const filament = read("components/products/FilamentSelection.tsx");
  assert.match(filament, /rounded-\[2px\] bg-white ring-1/);
  assert.doesNotMatch(filament, /rounded-3xl/);

  const reviews = read("components/reviews/CustomerReviewsSection.tsx");
  assert.match(reviews, /rounded-\[2px\] p-1 focus-visible:outline-none/);
  assert.doesNotMatch(reviews, /className="rounded p-1/);
});

test("Winter promo is a non-blocking text banner; discount auto-applies", () => {
  const popup = read("components/season/WinterPairPopup.tsx");
  assert.match(popup, /writeWinterPairOptIn\(\)/);
  assert.match(popup, /data-winter-promo-banner/);
  assert.doesNotMatch(popup, /winter-jump-snow\.jpg/);
  assert.doesNotMatch(popup, /DESKTOP_MODAL_DELAY_MS/);
  assert.doesNotMatch(popup, /setTimeout\([^,]+,\s*900\)/);
  assert.doesNotMatch(popup, /aria-modal/);
  assert.doesNotMatch(popup, /hidden md:block/);
});

test("apparel rack routes tee/hoodie WebP through next/image", () => {
  const rack = read("components/showroom/ApparelRack.tsx");
  assert.match(rack, /from "next\/image"/);
  assert.match(rack, /sizes="\(max-width: 767px\) 42vw/);
  assert.doesNotMatch(rack, /no-img-element/);
  assert.doesNotMatch(rack, /fetchPriority="high"/);
});
