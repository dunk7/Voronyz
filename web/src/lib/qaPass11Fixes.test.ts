import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

test("P1: Winter pair sync / opt-in code is gone from /cart", () => {
  const cart = read("components/cart/CartClient.tsx");
  assert.doesNotMatch(cart, /isWinterPairSeason|writeWinterPairOptIn|WINTER_PAIR_EVENT/);
  assert.doesNotMatch(cart, /setWinterPair|isWinterPairEnabled|winterPairStacksWithDiscountCode/);
  assert.equal(existsSync(join(root, "lib/winterPair.ts")), false);
});

test("P1: /cart shipping notice is high-contrast (≥7:1) with ≤2px corners", () => {
  const cart = read("components/cart/CartClient.tsx");
  assert.match(cart, /data-cart-shipping-notice/);
  assert.match(cart, /rounded-\[2px\]/);
  assert.match(cart, /bg-\[#ECFDF3\]/);
  assert.match(cart, /border-\[#BBF7D0\]/);
  assert.match(cart, /text-\[#0B3D24\]/);
  assert.match(cart, /Free US shipping on all orders/);
  assert.match(cart, /International \+/);
  assert.doesNotMatch(
    cart,
    /data-cart-shipping-notice[\s\S]{0,400}bg-emerald-50/,
  );
  assert.doesNotMatch(
    cart,
    /data-cart-shipping-notice[\s\S]{0,400}text-emerald-700/,
  );
  assert.doesNotMatch(
    cart,
    /data-cart-shipping-notice[\s\S]{0,200}rounded-lg/,
  );
});

test("P1: Winter announcement dismiss keys and CLS CSS are gone", () => {
  assert.equal(existsSync(join(root, "components/season/WinterPairPopup.tsx")), false);
  assert.equal(existsSync(join(root, "lib/winterPromoBanner.ts")), false);
  const layout = read("app/layout.tsx");
  assert.doesNotMatch(layout, /voronyz-winter-promo-dismissed/);
  assert.doesNotMatch(layout, /winterPromoBannerBootScript/);
  assert.doesNotMatch(layout, /data-winter-banner-dismissed/);
  assert.doesNotMatch(layout, /data-winter-promo-banner/);
});

test("P1: header cart button is squared (≤2px), not pill-rounded", () => {
  const button = read("components/ui/Button.tsx");
  const header = read("components/Header.tsx");
  assert.match(button, /rounded-\[2px\]/);
  assert.doesNotMatch(button, /rounded-full/);
  assert.match(header, /data-header-cart-button/);
  assert.match(
    header,
    /rounded-\[2px\][^"]*" data-header-cart-button/,
  );
});

test("P2: Winter pair cart math helpers are removed", () => {
  assert.equal(existsSync(join(root, "lib/winterPair.ts")), false);
  assert.equal(existsSync(join(root, "lib/winterPair.test.ts")), false);
  const cart = read("components/cart/CartClient.tsx");
  assert.doesNotMatch(cart, /getWinterPairTarget|winterOff|Winter pair/);
});
