import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildTrybeOrderPayload,
  normalizeTrybeCurrency,
  resolveTrybeVid,
  TRYBE_CLICK_COOKIE,
  TRYBE_ORDERS_API_URL,
} from "./trybeOrders";
import { parseTrybeClickFromSearch } from "./trybeClient";

test("Trybe Orders API URL is the documented attribution endpoint", () => {
  assert.equal(
    TRYBE_ORDERS_API_URL,
    "https://jointrybe.com/attribution/v1/orders"
  );
  assert.equal(TRYBE_CLICK_COOKIE, "trybe_click");
});

test("parseTrybeClickFromSearch reads ?trybe=", () => {
  assert.equal(parseTrybeClickFromSearch("?trybe=abc123&utm=1"), "abc123");
  assert.equal(parseTrybeClickFromSearch("trybe=xyz"), "xyz");
  assert.equal(parseTrybeClickFromSearch("?foo=1"), null);
});

test("resolveTrybeVid prefers click id over pixel cookie", () => {
  assert.equal(resolveTrybeVid("click-1", "vid-2"), "click-1");
  assert.equal(resolveTrybeVid(null, "vid-2"), "vid-2");
  assert.equal(resolveTrybeVid("  ", "  "), null);
});

test("normalizeTrybeCurrency uppercases ISO and maps XNO to USD", () => {
  assert.equal(normalizeTrybeCurrency("usd"), "USD");
  assert.equal(normalizeTrybeCurrency("xno"), "USD");
  assert.equal(normalizeTrybeCurrency(null), "USD");
});

test("buildTrybeOrderPayload requires apiKey fields and positive value", () => {
  const ok = buildTrybeOrderPayload(
    {
      orderId: "ord_1",
      totalCents: 1000,
      currency: "usd",
      vid: "click-abc",
      email: "a@b.com",
      items: [
        {
          productSlug: "v3-slides",
          productName: "Recovery Air Slides",
          quantity: 1,
          amountCents: 1000,
        },
      ],
    },
    "test-trybe-key"
  );
  assert.ok(ok);
  assert.equal(ok!.apiKey, "test-trybe-key");
  assert.equal(ok!.orderId, "ord_1");
  assert.equal(ok!.value, 10);
  assert.equal(ok!.currency, "USD");
  assert.equal(ok!.vid, "click-abc");
  assert.equal(ok!.email, "a@b.com");
  assert.equal(ok!.items?.[0]?.productId, "v3-slides");
  assert.equal(ok!.items?.[0]?.price, 10);

  assert.equal(
    buildTrybeOrderPayload(
      { orderId: "ord_1", totalCents: 1000, vid: null },
      "test-trybe-key"
    ),
    null
  );
  assert.equal(
    buildTrybeOrderPayload(
      { orderId: "ord_1", totalCents: 0, vid: "v" },
      "test-trybe-key"
    ),
    null
  );
});
