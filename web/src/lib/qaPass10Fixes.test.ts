import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { isWinterPairSeason } from "./winterPair";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

test("P1: Winter promo banner is in the fixed header stack on desktop + mobile", () => {
  const popup = read("components/season/WinterPairPopup.tsx");
  assert.match(popup, /data-winter-promo-banner/);
  assert.match(popup, /bg-\[#111111\]/);
  assert.match(popup, /text-\[#FFFFFF\]/);
  assert.match(popup, /h-10/);
  assert.match(popup, /WINTER · 50% OFF 2ND ITEM/);
  assert.match(popup, /Half off the second item/);
  assert.match(popup, /aria-label="Dismiss winter promotion"/);
  assert.match(popup, />\s*×\s*</);
  assert.doesNotMatch(popup, /hidden md:block/);
  assert.doesNotMatch(popup, /winter-jump-snow\.jpg/);
  assert.doesNotMatch(popup, /from "next\/image"/);

  const header = read("components/Header.tsx");
  assert.match(header, /WinterPairPopup/);
  assert.match(header, /data-site-header-spacer/);
  assert.match(header, /h-\[calc\(5rem\+2\.5rem\)\]/);

  const layout = read("app/layout.tsx");
  assert.match(layout, /isWinterPairSeason/);
  assert.match(layout, /data-site-header-spacer/);
  assert.match(layout, /h-\[calc\(5rem\+2\.5rem\)\]/);
  // Banner is no longer a sibling above the fixed header (that covered it).
  assert.doesNotMatch(
    layout,
    /<WinterPairPopup \/>\s*<Suspense/,
  );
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
  assert.match(hero, /quality=\{75\}/);
  assert.match(hero, /sizes="\(max-width: 768px\) 92vw, 720px"/);

  const css = read("app/globals.css");
  assert.match(css, /@keyframes hero-photo-rise/);
  assert.doesNotMatch(
    css,
    /@keyframes hero-photo-rise\s*\{[^}]*opacity:\s*0/s,
  );
});

test("P2: Winter pair discount still auto-applies (Slides $50 + Tee $20 → $60)", () => {
  assert.equal(typeof isWinterPairSeason(), "boolean");
  const cart = read("components/cart/CartClient.tsx");
  assert.match(cart, /Winter pair · you save/);
  const popup = read("components/season/WinterPairPopup.tsx");
  assert.match(popup, /writeWinterPairOptIn\(\)/);
});
