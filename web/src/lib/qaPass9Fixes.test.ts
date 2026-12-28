import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { shouldShowMobileStickyAtc } from "./pdpMobileStickyAtc";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

test("P1: mobile sticky ATC renders past inline ATC and hides for footer", () => {
  assert.equal(
    shouldShowMobileStickyAtc({ inlineAtcBottom: -8, footerInView: false }),
    true,
  );
  assert.equal(
    shouldShowMobileStickyAtc({ inlineAtcBottom: -8, footerInView: true }),
    false,
  );
  const atc = read("components/cart/AddToCart.tsx");
  assert.match(atc, /pdp-mobile-sticky-atc/);
  assert.match(atc, /shouldShowMobileStickyAtc/);
  assert.doesNotMatch(atc, /faqInStickyBand|faqInView|STICKY_BAND_PX/);
});

test("P1: PDP gallery + meta row reserve height for Slow 4G CLS", () => {
  const buyBox = read("components/products/PdpGalleryBuyBox.tsx");
  assert.match(buyBox, /data-pdp-gallery-shell/);
  assert.match(buyBox, /min-h-\[min\(100vw,42rem\)\]/);
  assert.match(buyBox, /min-h-\[22rem\]/);
  assert.doesNotMatch(buyBox, /rounded-full bg-neutral-100/);

  const gallery = read("components/V3Gallery.tsx");
  assert.match(gallery, /aspect-square/);
  assert.match(gallery, /min-h-\[5\.5rem\]/);
  assert.match(gallery, /min-h-20/);

  const pdp = read("app/products/[slug]/page.tsx");
  assert.match(pdp, /flex min-h-5 items-center gap-4/);
  assert.match(pdp, /min-h-\[5\.5rem\] space-y-3/);
});

test("P2: Winter pair promo is removed (no banner, popup, or cart discount)", () => {
  assert.equal(existsSync(join(root, "components/season/WinterPairPopup.tsx")), false);
  assert.equal(existsSync(join(root, "lib/winterPair.ts")), false);
  assert.equal(existsSync(join(root, "lib/winterPromoBanner.ts")), false);
  const header = read("components/Header.tsx");
  const cart = read("components/cart/CartClient.tsx");
  assert.match(header, /data-site-header-spacer/);
  assert.doesNotMatch(header, /WinterPairPopup|data-winter-banner|winterBannerVisible/);
  assert.doesNotMatch(cart, /Winter pair · you save|winterPair|getWinterPairTarget/);
});

test("P2: leftover homepage / filament / mobile controls are ≤2px square", () => {
  const products = read("app/products/ProductsContent.tsx");
  assert.match(products, /EngineeringGearCard/);
  assert.match(
    products,
    /aspect-square w-full overflow-hidden rounded-\[2px\] bg-white ring-1 ring-black\/5 shadow-\[0_10px_28px/,
  );
  assert.match(products, /whitespace-nowrap rounded-\[2px\] bg-neutral-900/);
  assert.doesNotMatch(
    products,
    /max-w-3xl overflow-hidden rounded-2xl/,
  );
  const extruderCss = read("app/globals.css");
  assert.match(extruderCss, /\.extruder-gallery__clue-media\s*\{[^}]*border-radius:\s*2px/s);
  assert.match(extruderCss, /\.extruder-gallery__clues/);
  assert.match(extruderCss, /\.extruder-gallery--stealth/);

  const quiz = read("components/apparel/TakeTheQuizPromo.tsx");
  assert.match(quiz, /rounded-\[2px\] bg-neutral-900/);
  assert.doesNotMatch(quiz, /rounded-md/);

  const homeFw = read("components/footwear/HomeAdvancedFootwear.tsx");
  assert.match(homeFw, /rounded-\[2px\]/);
  assert.doesNotMatch(homeFw, /rounded-md/);

  const sale = read("components/ui/SalePrice.tsx");
  assert.match(sale, /rounded-\[2px\] bg-emerald-700/);
  assert.doesNotMatch(sale, /rounded-full bg-emerald-700/);

  const header = read("components/Header.tsx");
  assert.match(header, /flex items-center gap-3 rounded-\[2px\] px-4 py-3\.5/);
  assert.doesNotMatch(
    header,
    /flex items-center gap-3 rounded-xl px-4 py-3\.5/,
  );
});

test("P2: cart reserves min-h-[60vh] so footer does not jump on Slow 4G", () => {
  const cart = read("app/cart/page.tsx");
  assert.match(cart, /min-h-\[60vh\]/);
});
