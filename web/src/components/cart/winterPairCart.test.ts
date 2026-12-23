import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  getWinterPairTarget,
  isWinterPairEnabled,
} from "@/lib/winterPair";

const popupSource = readFileSync(
  join(process.cwd(), "src/components/season/WinterPairPopup.tsx"),
  "utf8"
);
const cartSource = readFileSync(
  join(process.cwd(), "src/components/cart/CartClient.tsx"),
  "utf8"
);
const headerSource = readFileSync(
  join(process.cwd(), "src/components/Header.tsx"),
  "utf8"
);

test("Winter promo banner opts in immediately on desktop + mobile (no Continue modal)", () => {
  assert.match(popupSource, /writeWinterPairOptIn\(\)/);
  assert.match(popupSource, /data-winter-promo-banner/);
  // Visible on both breakpoints — no desktop-only gate.
  assert.doesNotMatch(popupSource, /hidden md:block/);
  assert.doesNotMatch(popupSource, /if \(mq\.matches\) return/);
  assert.doesNotMatch(popupSource, /setTimeout\([^,]+,\s*900\)/);
  assert.doesNotMatch(popupSource, /winter-jump-snow\.jpg/);
  // Banner is integrated into the fixed header stack.
  assert.match(headerSource, /WinterPairPopup/);
  assert.match(headerSource, /data-site-header-spacer/);
});

test("CartClient uses isWinterPairEnabled so mobile widths get the same discount", () => {
  assert.match(cartSource, /isWinterPairEnabled/);
  assert.match(cartSource, /Winter pair · you save/);
  assert.match(cartSource, /winterTarget/);
  // Same summary DOM for all breakpoints — no mobile-only duplicate that skips winter.
  assert.doesNotMatch(cartSource, /md:hidden[\s\S]{0,80}Winter pair/);
  assert.doesNotMatch(cartSource, /hidden md:block[\s\S]{0,80}Winter pair/);
});

test("winter pair savings match QA Pass #5 desktop examples on any viewport", () => {
  // Slides $50 + Tee $20 → save $10 on tee
  const teePair = getWinterPairTarget([
    { quantity: 1, unitCents: 5000 },
    { quantity: 1, unitCents: 2000 },
  ]);
  assert.equal(teePair?.savingsCents, 1000);
  assert.equal(5000 + 2000 - (teePair?.savingsCents ?? 0), 6000);

  // Slides $50 + Sport Clogs $45 → save $22.50 on clogs
  const clogsPair = getWinterPairTarget([
    { quantity: 1, unitCents: 5000 },
    { quantity: 1, unitCents: 4500 },
  ]);
  assert.equal(clogsPair?.savingsCents, 2250);
  assert.equal(5000 + 4500 - (clogsPair?.savingsCents ?? 0), 7250);

  // Outside season the cart helper must not claim enabled without opt-in storage.
  assert.equal(isWinterPairEnabled(new Date("2026-03-01T12:00:00.000Z")), false);
});
