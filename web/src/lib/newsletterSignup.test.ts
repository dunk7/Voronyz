import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DROP_ALERT_DISCOUNT_CODE,
  normalizeNewsletterEmail,
} from "./newsletterSignup";

test("normalizeNewsletterEmail accepts valid addresses", () => {
  assert.equal(normalizeNewsletterEmail("  Alex@Voronyz.com "), "alex@voronyz.com");
  assert.equal(normalizeNewsletterEmail("bad"), null);
  assert.equal(normalizeNewsletterEmail(""), null);
});

test("drop alert welcome code is DROP10", () => {
  assert.equal(DROP_ALERT_DISCOUNT_CODE, "drop10");
});
