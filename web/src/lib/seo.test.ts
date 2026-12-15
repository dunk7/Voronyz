import assert from "node:assert/strict";
import test from "node:test";
import {
  brandDescription,
  brandTitle,
  organizationWebsiteJsonLd,
  productJsonLd,
} from "./seo";

test("brandTitle leads with Voronyz", () => {
  assert.equal(brandTitle("V3 Slides"), "Voronyz — V3 Slides");
  assert.equal(brandTitle("Voronyz Tee"), "Voronyz Tee");
});

test("brandDescription leads with Voronyz when missing", () => {
  assert.match(brandDescription("Lightweight slides."), /^Voronyz /);
  assert.equal(
    brandDescription("Voronyz engineered for comfort."),
    "Voronyz engineered for comfort.",
  );
});

test("organizationWebsiteJsonLd includes name, url, logo, sameAs", () => {
  const data = organizationWebsiteJsonLd();
  const graph = data["@graph"] as Array<Record<string, unknown>>;
  const org = graph.find((node) => node["@type"] === "Organization")!;
  const website = graph.find((node) => node["@type"] === "WebSite")!;
  assert.equal(org.name, "Voronyz");
  assert.match(String(org.url), /voronyz\.com|localhost/);
  assert.match(String(org.logo), /\/logo\.png$/);
  assert.ok(Array.isArray(org.sameAs));
  assert.ok(
    (org.sameAs as string[]).some((u) => u.includes("instagram.com/voronyz")),
  );
  assert.ok(
    (org.sameAs as string[]).some((u) => u.includes("tiktok.com/@voronyz")),
  );
  assert.equal(website.name, "Voronyz");
});

test("productJsonLd emits USD offer with brand Voronyz", () => {
  const data = productJsonLd({
    name: "V3 Slides",
    description: "Lightweight slides.",
    slug: "v3-slides",
    images: ["/products/v3-slides/InShot_20260212_194352014.jpg"],
    priceCents: 7500,
    sku: "V3-BLK",
    inStock: true,
  });
  assert.equal(data["@type"], "Product");
  assert.equal(data.brand.name, "Voronyz");
  assert.equal(data.offers.price, "75.00");
  assert.equal(data.offers.priceCurrency, "USD");
  assert.match(data.offers.availability, /InStock/);
  assert.match(String(data.offers.url), /\/products\/v3-slides$/);
});
