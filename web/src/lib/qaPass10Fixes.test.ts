import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

test("P1: Winter promo banner is gone; header spacer is nav-height only", () => {
  assert.equal(existsSync(join(root, "components/season/WinterPairPopup.tsx")), false);
  assert.equal(existsSync(join(root, "lib/winterPair.ts")), false);
  assert.equal(existsSync(join(root, "lib/winterPromoBanner.ts")), false);

  const header = read("components/Header.tsx");
  assert.doesNotMatch(header, /WinterPairPopup|winterBanner|data-winter-banner/);
  assert.match(header, /data-site-header-spacer/);
  assert.doesNotMatch(header, /h-\[calc\(5rem\+2\.5rem\)\]/);

  const layout = read("app/layout.tsx");
  assert.doesNotMatch(layout, /isWinterPairSeason|winterPromoBanner|data-winter/);
  assert.match(layout, /data-site-header-spacer/);
  assert.doesNotMatch(layout, /h-\[calc\(5rem\+2\.5rem\)\]/);
});

test("P1: mobile sticky ATC is a flush full-width white bar; FAQ clears it", () => {
  const atc = read("components/cart/AddToCart.tsx");
  assert.match(atc, /pdp-mobile-sticky-atc/);
  assert.match(atc, /createPortal/);
  assert.match(
    atc,
    /fixed inset-x-0 bottom-0[\s\S]{0,160}border-t border-neutral-200 bg-white/,
  );
  assert.match(atc, /z-\[70\]/);
  assert.match(atc, /flex h-14 w-full items-center/);
  assert.doesNotMatch(atc, /max-w-lg/);
  assert.doesNotMatch(atc, /bg-\[#0b0b0d\]/);

  const pdp = read("app/products/[slug]/page.tsx");
  assert.match(pdp, /data-pdp-faq/);
  assert.match(pdp, /max-md:pb-24/);
  assert.match(pdp, /max-md:scroll-mt-24/);
  assert.match(pdp, /max-md:scroll-mb-24/);

  const faq = read("components/FAQ.tsx");
  assert.match(faq, /scroll-mt-24/);
  assert.match(faq, /scroll-mb-24/);
  assert.match(faq, /scrollIntoView/);
});

test("P2: homepage hero Image is LCP-tuned (priority, sizes, quality, no opacity fade)", () => {
  const hero = read("components/HomeEditorialHero.tsx");
  assert.match(hero, /priority/);
  assert.match(hero, /fetchPriority="high"/);
  assert.match(hero, /quality=\{85\}/);
  assert.match(hero, /sizes="/);
  assert.match(hero, /\/images\/hero\/slides\/black-front-34\.webp/);
  assert.doesNotMatch(hero, /sf-jogger-hero/);
  assert.doesNotMatch(hero, /\/images\/hero\/lineup\//);

  const css = read("app/globals.css");
  assert.match(css, /@keyframes hero-photo-rise/);
  assert.match(css, /\.home-editorial-hero__product/);
  assert.doesNotMatch(css, /\.home-editorial-hero__lineup/);
  assert.doesNotMatch(
    css,
    /@keyframes hero-photo-rise\s*\{[^}]*opacity:\s*0/s,
  );
});

test("P2: cart and checkout no longer wire Winter pair discount", () => {
  const cart = read("components/cart/CartClient.tsx");
  assert.doesNotMatch(cart, /Winter pair · you save|winterPair|writeWinterPairOptIn/);
  const stripe = read("app/api/checkout/route.ts");
  const nano = read("app/api/checkout/nano/route.ts");
  assert.doesNotMatch(stripe, /winterPair|applyWinterPair/);
  assert.doesNotMatch(nano, /winterPair|applyWinterPair/);
});
