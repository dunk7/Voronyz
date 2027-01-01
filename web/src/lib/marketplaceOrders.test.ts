import assert from "node:assert/strict";
import { createHmac } from "crypto";
import { test } from "node:test";
import {
  displayOrderSource,
  formatOrderSourceLabel,
  normalizeMarketplaceSource,
  parseMarketplaceSizeLabel,
  SITE_ORDER_SOURCE,
  validateMarketplaceIngestPayload,
  validateMarketplaceManualForm,
  verifyOrderIngestAuth,
} from "./marketplaceOrders";

test("normalizeMarketplaceSource maps aliases", () => {
  assert.equal(normalizeMarketplaceSource("Etsy"), "etsy");
  assert.equal(normalizeMarketplaceSource("TikTok Shop"), "tiktok");
  assert.equal(normalizeMarketplaceSource("IG"), "instagram");
  assert.equal(normalizeMarketplaceSource("site"), SITE_ORDER_SOURCE);
  assert.equal(displayOrderSource(null), SITE_ORDER_SOURCE);
});

test("parseMarketplaceSizeLabel understands M/W/K labels", () => {
  assert.deepEqual(parseMarketplaceSizeLabel("M11"), {
    size: "11",
    gender: "men",
    sizeLabel: "M11",
  });
  assert.deepEqual(parseMarketplaceSizeLabel("w9"), {
    size: "9",
    gender: "women",
    sizeLabel: "W9",
  });
  assert.deepEqual(parseMarketplaceSizeLabel("OWB"), {
    size: "OWB",
    sizeLabel: "OWB",
  });
});

test("validateMarketplaceIngestPayload requires core fields", () => {
  const bad = validateMarketplaceIngestPayload({});
  assert.equal(bad.ok, false);
  if (bad.ok) return;
  const fields = bad.errors.map((e) => e.field);
  assert.ok(fields.includes("source"));
  assert.ok(fields.includes("externalOrderId"));
  assert.ok(fields.includes("amountPaidCents"));
  assert.ok(fields.includes("buyerName"));
  assert.ok(fields.includes("items"));
});

test("validateMarketplaceIngestPayload rejects site source", () => {
  const result = validateMarketplaceIngestPayload({
    source: "voronyz.com",
    externalOrderId: "x1",
    amountPaidCents: 100,
    buyerName: "Ada",
    items: [{ product: "Slides", sizeLabel: "M10", color: "black" }],
  });
  assert.equal(result.ok, false);
});

test("validateMarketplaceIngestPayload accepts a full marketplace order", () => {
  const result = validateMarketplaceIngestPayload({
    source: "Etsy",
    externalOrderId: "  987654  ",
    amountPaidCents: 7500,
    marketplaceFeeCents: 500,
    netCents: 7000,
    buyerName: "Jane Doe",
    shipping: {
      name: "Jane Doe",
      address: {
        line1: "1 Main St",
        city: "Austin",
        state: "TX",
        postal_code: "78701",
        country: "US",
      },
    },
    items: [
      {
        product: "Recovery Air Slides",
        sizeLabel: "M11",
        color: "black",
        quantity: 1,
        amountCents: 7500,
      },
    ],
    notes: "Gift wrap",
    status: "paid",
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.source, "etsy");
  assert.equal(result.data.externalOrderId, "987654");
  assert.equal(result.data.amountPaidCents, 7500);
  assert.equal(result.data.marketplaceFeeCents, 500);
  assert.equal(result.data.netCents, 7000);
  assert.equal(result.data.status, "paid");
  assert.equal(result.data.items[0]?.sizeLabel, "M11");
  assert.equal(result.data.items[0]?.gender, "men");
  assert.equal(result.data.items[0]?.baseColor, "black");
});

test("shipped status maps to completed", () => {
  const result = validateMarketplaceIngestPayload({
    source: "ebay",
    externalOrderId: "e-1",
    amountPaidCents: 1000,
    buyerName: "Bob",
    items: [{ product: "Tee" }],
    status: "shipped",
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.status, "completed");
});

test("formatOrderSourceLabel uses marketplace display names", () => {
  assert.equal(formatOrderSourceLabel("etsy"), "Etsy");
  assert.equal(formatOrderSourceLabel("tiktok"), "TikTok Shop");
  assert.equal(formatOrderSourceLabel("ebay"), "eBay");
  assert.equal(formatOrderSourceLabel("amazon"), "Amazon");
  assert.equal(formatOrderSourceLabel("voronyz.com"), "voronyz.com");
  assert.equal(formatOrderSourceLabel(null), "voronyz.com");
});

test("validateMarketplaceIngestPayload accepts ship-by, tracking, label, and platform URL", () => {
  const result = validateMarketplaceIngestPayload({
    source: "amazon",
    externalOrderId: "amz-99",
    externalOrderUrl: "https://sellercentral.amazon.com/orders-v3/order/amz-99",
    orderDate: "2026-12-30",
    amountPaidCents: 4500,
    buyerName: "Max Buyer",
    shipByDate: "2027-01-03",
    trackingNumber: "1Z999",
    labelUrl: "https://labels.example.com/amz-99.pdf",
    items: [
      {
        product: "Heavyweight Tee",
        color: "white",
        sizeLabel: "L",
        quantity: 1,
        amountCents: 4500,
      },
    ],
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.source, "amazon");
  assert.equal(
    result.data.externalOrderUrl,
    "https://sellercentral.amazon.com/orders-v3/order/amz-99"
  );
  assert.equal(result.data.shipByDate, "2027-01-03");
  assert.equal(result.data.trackingNumber, "1Z999");
  assert.equal(
    result.data.labelUrl,
    "https://labels.example.com/amz-99.pdf"
  );
  assert.ok(result.data.orderDate instanceof Date);
});

test("validateMarketplaceIngestPayload rejects non-http label URLs", () => {
  const result = validateMarketplaceIngestPayload({
    source: "etsy",
    externalOrderId: "e2",
    amountPaidCents: 100,
    buyerName: "A",
    items: [{ product: "X" }],
    labelUrl: "javascript:alert(1)",
  });
  assert.equal(result.ok, false);
});

test("verifyOrderIngestAuth accepts bearer secret", () => {
  const prev = process.env.ORDER_INGEST_SECRET;
  process.env.ORDER_INGEST_SECRET = "test-ingest-secret";
  try {
    const headers = new Headers({
      authorization: "Bearer test-ingest-secret",
    });
    assert.equal(verifyOrderIngestAuth(headers, "{}"), true);

    const bad = new Headers({ authorization: "Bearer wrong" });
    assert.equal(verifyOrderIngestAuth(bad, "{}"), false);
  } finally {
    if (prev == null) delete process.env.ORDER_INGEST_SECRET;
    else process.env.ORDER_INGEST_SECRET = prev;
  }
});

test("verifyOrderIngestAuth accepts HMAC signature of raw body", () => {
  const prev = process.env.ORDER_INGEST_SECRET;
  process.env.ORDER_INGEST_SECRET = "hmac-secret";
  try {
    const body = JSON.stringify({ hello: "world" });
    const sig = createHmac("sha256", "hmac-secret")
      .update(body, "utf8")
      .digest("hex");
    const headers = new Headers({
      "x-voronyz-ingest-signature": `sha256=${sig}`,
    });
    assert.equal(verifyOrderIngestAuth(headers, body), true);

    const bad = new Headers({
      "x-voronyz-ingest-signature": "sha256=deadbeef",
    });
    assert.equal(verifyOrderIngestAuth(bad, body), false);
  } finally {
    if (prev == null) delete process.env.ORDER_INGEST_SECRET;
    else process.env.ORDER_INGEST_SECRET = prev;
  }
});

test("verifyOrderIngestAuth fails when secret unset", () => {
  const prev = process.env.ORDER_INGEST_SECRET;
  delete process.env.ORDER_INGEST_SECRET;
  try {
    const headers = new Headers({ authorization: "Bearer anything" });
    assert.equal(verifyOrderIngestAuth(headers, "{}"), false);
  } finally {
    if (prev == null) delete process.env.ORDER_INGEST_SECRET;
    else process.env.ORDER_INGEST_SECRET = prev;
  }
});

test("manual form validates required address + maps dollars payload shape", () => {
  const missingAddress = validateMarketplaceManualForm({
    source: "amazon",
    externalOrderId: "A-1",
    amountPaidCents: 5000,
    product: "Slides",
    sizeLabel: "W9",
    color: "pink",
    buyerName: "Casey",
    addressLine1: "",
    city: "",
    state: "CA",
    postalCode: "90001",
    country: "US",
  });
  assert.equal(missingAddress.ok, false);

  const ok = validateMarketplaceManualForm({
    source: "depop",
    externalOrderId: "D-22",
    amountPaidCents: "6500",
    product: "Recovery Air Slides",
    sizeLabel: "M10",
    color: "green",
    buyerName: "Casey",
    addressLine1: "9 Oak Ave",
    city: "Los Angeles",
    state: "CA",
    postalCode: "90001",
    country: "US",
    notes: "Manual entry",
  });
  assert.equal(ok.ok, true);
  if (!ok.ok) return;
  assert.equal(ok.data.source, "depop");
  assert.equal(ok.data.amountPaidCents, 6500);
  assert.equal(ok.data.status, "paid");
  assert.equal(ok.data.items[0]?.sizeLabel, "M10");
  assert.equal(ok.data.shipping?.address?.line1, "9 Oak Ave");
});

test("dedupe key is source + externalOrderId (same external id, different source is distinct)", () => {
  const a = validateMarketplaceIngestPayload({
    source: "etsy",
    externalOrderId: "same-id",
    amountPaidCents: 100,
    buyerName: "A",
    items: [{ product: "X" }],
  });
  const b = validateMarketplaceIngestPayload({
    source: "ebay",
    externalOrderId: "same-id",
    amountPaidCents: 100,
    buyerName: "B",
    items: [{ product: "Y" }],
  });
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  if (!a.ok || !b.ok) return;
  assert.notEqual(
    `${a.data.source}:${a.data.externalOrderId}`,
    `${b.data.source}:${b.data.externalOrderId}`
  );
  assert.equal(a.data.externalOrderId, b.data.externalOrderId);
});
