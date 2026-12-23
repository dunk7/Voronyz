import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
  applyWinterPairToQuantityPricedLines,
  getWinterPairTarget,
  WINTER_PAIR_EVENT,
  WINTER_PAIR_STORAGE_KEY,
  writeWinterPairOptIn,
} from "./winterPair";
import {
  WINTER_PROMO_BANNER_DISMISSED_KEY,
  winterPromoBannerBootScript,
} from "./winterPromoBanner";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

test("P1: mobile /cart winter-pair sync cannot recurse into call-stack overflow", () => {
  const cart = read("components/cart/CartClient.tsx");
  // Auto-enable runs once outside the event listener; sync only updates state.
  assert.match(cart, /isWinterPairSeason\(\)/);
  assert.match(cart, /writeWinterPairOptIn\(\)/);
  assert.match(
    cart,
    /const sync = \(\) => \{\s*setWinterPair\(isWinterPairEnabled\(\)\);\s*\};/s,
  );
  assert.match(cart, /addEventListener\(WINTER_PAIR_EVENT,\s*sync\)/);
  // The WINTER_PAIR_EVENT listener must not call writeWinterPairOptIn (that was the loop).
  const syncBlock = cart.match(
    /const sync = \(\) => \{[\s\S]*?\};\s*sync\(\);/,
  )?.[0];
  assert.ok(syncBlock, "expected sync() definition");
  assert.doesNotMatch(syncBlock, /writeWinterPairOptIn/);

  // Idempotent write: repeated calls under a fake window dispatch once.
  const store = new Map<string, string>();
  let dispatches = 0;
  const originalWindow = globalThis.window;
  // @ts-expect-error test stub
  globalThis.window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
    dispatchEvent: (event: Event) => {
      if ((event as { type?: string }).type === WINTER_PAIR_EVENT) dispatches += 1;
      return true;
    },
  };
  try {
    writeWinterPairOptIn();
    writeWinterPairOptIn();
    writeWinterPairOptIn();
    // Simulate the old buggy listener: sync that writes again on every event.
    const buggySync = () => {
      writeWinterPairOptIn();
    };
    globalThis.window.dispatchEvent = (event: Event) => {
      if ((event as { type?: string }).type === WINTER_PAIR_EVENT) {
        dispatches += 1;
        if (dispatches > 50) throw new Error("Maximum call stack size exceeded");
        buggySync();
      }
      return true;
    };
    // Fresh key so the next write is a change — but memory/storage already "on",
    // so writeWinterPairOptIn must no-op and the fake listener never re-enters.
    store.set(WINTER_PAIR_STORAGE_KEY, "on");
    assert.doesNotThrow(() => writeWinterPairOptIn());
    assert.equal(store.get(WINTER_PAIR_STORAGE_KEY), "on");
  } finally {
    // @ts-expect-error restore
    globalThis.window = originalWindow;
  }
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

test("P1: Winter announcement × dismissal persists in sessionStorage (CLS-safe)", () => {
  const popup = read("components/season/WinterPairPopup.tsx");
  const bannerLib = read("lib/winterPromoBanner.ts");
  const layout = read("app/layout.tsx");

  assert.match(bannerLib, /WINTER_PROMO_BANNER_DISMISSED_KEY/);
  assert.equal(WINTER_PROMO_BANNER_DISMISSED_KEY, "voronyz-winter-promo-dismissed");
  assert.match(popup, /sessionStorage\.setItem\(WINTER_PROMO_BANNER_DISMISSED_KEY/);
  assert.match(popup, /markWinterPromoBannerDismissed/);
  assert.match(popup, /readSession:\s*false/);
  assert.match(popup, /data-winter-promo-banner/);

  const boot = winterPromoBannerBootScript();
  assert.match(boot, /sessionStorage\.getItem/);
  assert.match(boot, /winterBannerDismissed/);
  assert.match(layout, /winterPromoBannerBootScript/);
  assert.match(
    layout,
    /html\[data-winter-banner-dismissed="1"\] \[data-winter-promo-banner\]/,
  );
  assert.match(
    layout,
    /html\[data-winter-banner-dismissed="1"\] \[data-site-header-spacer\]/,
  );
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

test("P2: Winter pair cart math unchanged (Slides $50 + Tee $20 → $60)", () => {
  const lines = applyWinterPairToQuantityPricedLines([
    { quantity: 1, unitCents: 5000 },
    { quantity: 1, unitCents: 2000 },
  ]);
  const total = lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);
  assert.equal(total, 6000);
  const target = getWinterPairTarget([
    { quantity: 1, unitCents: 5000 },
    { quantity: 1, unitCents: 2000 },
  ]);
  assert.equal(target?.savingsCents, 1000);
});
