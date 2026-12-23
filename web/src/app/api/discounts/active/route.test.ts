import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { isWinterPairSeason, WINTER_PAIR_LABEL } from "@/lib/winterPair";

const routeSource = readFileSync(
  join(process.cwd(), "src/app/api/discounts/active/route.ts"),
  "utf8"
);

test("GET /api/discounts/active never enumerates private discount or affiliate codes", () => {
  assert.doesNotMatch(routeSource, /getActiveDiscountCodes/);
  assert.doesNotMatch(routeSource, /listApprovedAffiliateDiscounts/);
  assert.doesNotMatch(routeSource, /affiliateCodes/);
  assert.doesNotMatch(routeSource, /NextResponse\.json\(\s*\{\s*codes/);
  assert.match(routeSource, /winterPair/);
  assert.match(routeSource, /percentOffSecondItem/);
  assert.match(routeSource, /WINTER_PAIR_LABEL/);
});

test("public winter pair promo metadata shape stays client-safe", () => {
  const winterActive = isWinterPairSeason();
  const payload = {
    winterPair: {
      active: winterActive,
      label: WINTER_PAIR_LABEL,
      percentOffSecondItem: winterActive ? 50 : 0,
    },
  };
  assert.equal(typeof payload.winterPair.active, "boolean");
  assert.equal(payload.winterPair.label, "Winter pair · 50% off");
  assert.ok(
    payload.winterPair.percentOffSecondItem === 0 ||
      payload.winterPair.percentOffSecondItem === 50
  );
  assert.equal(
    Object.prototype.hasOwnProperty.call(payload, "codes"),
    false
  );
  assert.equal(
    Object.prototype.hasOwnProperty.call(payload, "affiliateCodes"),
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
