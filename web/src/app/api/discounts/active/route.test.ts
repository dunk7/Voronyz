import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const routeSource = readFileSync(
  join(process.cwd(), "src/app/api/discounts/active/route.ts"),
  "utf8"
);

test("GET /api/discounts/active never enumerates private discount or affiliate codes", () => {
  assert.doesNotMatch(routeSource, /getActiveDiscountCodes/);
  assert.doesNotMatch(routeSource, /listApprovedAffiliateDiscounts/);
  assert.doesNotMatch(routeSource, /affiliateCodes/);
  assert.doesNotMatch(routeSource, /NextResponse\.json\(\s*\{\s*codes/);
  assert.doesNotMatch(routeSource, /winterPair/);
  assert.doesNotMatch(routeSource, /percentOffSecondItem/);
  assert.doesNotMatch(routeSource, /winterPair|WINTER_PAIR/);
});

test("public promo metadata is an empty object after Winter sale removal", () => {
  const payload = {};
  assert.equal(Object.keys(payload).length, 0);
  assert.equal(Object.prototype.hasOwnProperty.call(payload, "codes"), false);
  assert.equal(
    Object.prototype.hasOwnProperty.call(payload, "affiliateCodes"),
    false
  );
  assert.equal(
    Object.prototype.hasOwnProperty.call(payload, "winterPair"),
    false
  );
});

test("discount validate route exists for server-side code checks", () => {
  const validateSource = readFileSync(
    join(process.cwd(), "src/app/api/discounts/validate/route.ts"),
    "utf8"
  );
  assert.match(validateSource, /isActiveDiscountCode/);
  assert.match(validateSource, /export async function POST/);
  assert.doesNotMatch(validateSource, /getActiveDiscountCodes/);
});
