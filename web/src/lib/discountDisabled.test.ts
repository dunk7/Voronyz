import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isProtectedCatalogDiscountCode,
  omitProtectedCatalogCodes,
} from "./discountCatalogProtect";
import {
  isTonight10Active,
  TONIGHT10_EXPIRES_AT_MS,
} from "./discountDisabled";
import { VALID_DISCOUNT_CODES } from "./discountPricing";

const CATALOG_CREATOR_CODES = [
  "arabella50",
  "aryan50",
  "aryan10",
  "pedro30",
  "andy50",
  "nicole50",
  "maximus27",
  "chud25",
  "emptyaus",
  "fam45",
  "superdeal35",
  "super20",
  "young",
  "winter25",
  "pink2",
] as const;

test("Arabella, Pedro, Andy, and the other catalog codes stay protected", () => {
  for (const code of CATALOG_CREATOR_CODES) {
    assert.equal(isProtectedCatalogDiscountCode(code), true, code);
  }
  assert.equal(isProtectedCatalogDiscountCode("nediak177"), false);
  assert.equal(isProtectedCatalogDiscountCode("kaiden"), false);
});

test("every hardcoded catalog discount code is protected", () => {
  for (const code of VALID_DISCOUNT_CODES) {
    assert.equal(isProtectedCatalogDiscountCode(code), true, code);
  }
});

test("restoring omits catalog codes from the disabled set and keeps affiliate codes", () => {
  const disabled = omitProtectedCatalogCodes([
    "arabella50",
    "pedro30",
    "andy50",
    "maximus27",
    "emptyaus",
    "aryan10",
    "super20",
    "superdeal35",
    "nediak177",
    "ARABELLA50",
  ]);
  assert.equal(disabled.has("arabella50"), false);
  assert.equal(disabled.has("pedro30"), false);
  assert.equal(disabled.has("andy50"), false);
  assert.equal(disabled.has("nediak177"), true);
  assert.deepEqual(
    [...VALID_DISCOUNT_CODES].filter((code) => disabled.has(code)),
    []
  );
});

test("tonight10 stays active through 2026-12-15T07:59:59Z and expires after", () => {
  assert.equal(TONIGHT10_EXPIRES_AT_MS, Date.parse("2026-12-15T07:59:59.000Z"));
  assert.equal(isTonight10Active(new Date("2026-12-14T20:00:00.000Z")), true);
  assert.equal(isTonight10Active(new Date("2026-12-15T07:59:59.000Z")), true);
  assert.equal(isTonight10Active(new Date("2026-12-15T08:00:00.000Z")), false);
  assert.equal(isTonight10Active(new Date("2026-12-16T00:00:00.000Z")), false);
});

test("tonight10 catalog filter drops the code after expiry", () => {
  const before = [...VALID_DISCOUNT_CODES].filter(
    (code) => code !== "tonight10" || isTonight10Active(new Date("2026-12-14T23:00:00.000Z"))
  );
  assert.ok(before.includes("tonight10"));
  assert.ok(before.includes("famzero"));

  const after = [...VALID_DISCOUNT_CODES].filter(
    (code) => code !== "tonight10" || isTonight10Active(new Date("2026-12-15T08:00:00.000Z"))
  );
  assert.equal(after.includes("tonight10"), false);
  assert.ok(after.includes("famzero"));
});
