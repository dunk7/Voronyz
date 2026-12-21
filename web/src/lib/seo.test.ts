import assert from "node:assert/strict";
import test from "node:test";
import {
  BRAND_DESCRIPTION,
  BRAND_KEYWORDS,
  BRAND_TAGLINE,
  DEFAULT_OG_IMAGE_PATH,
  brandDescription,
  brandTitle,
  aggregateRatingJsonLd,
  faqPageJsonLd,
  organizationWebsiteJsonLd,
  productJsonLd,
} from "./seo";

test("brandTitle leads with Voronyz", () => {
  assert.equal(brandTitle("Recovery Air Slides"), "Voronyz — Recovery Air Slides");
  assert.equal(brandTitle("Voronyz Tee"), "Voronyz Tee");
});

test("brandDescription leads with Voronyz when missing", () => {
  assert.match(brandDescription("Lightweight slides."), /^Voronyz /);
  assert.equal(
    brandDescription("Voronyz engineered for comfort."),
    "Voronyz engineered for comfort.",
  );
});

test("brand SEO copy targets 3D-printed footwear without stuffing", () => {
  assert.match(BRAND_TAGLINE, /3D-Printed Footwear/i);
  assert.match(BRAND_DESCRIPTION, /3D-printed footwear/i);
  assert.match(BRAND_DESCRIPTION, /voronyz\.com/i);
  assert.match(DEFAULT_OG_IMAGE_PATH, /studio-hero\.jpg$/);
  assert.doesNotMatch(DEFAULT_OG_IMAGE_PATH, /detail-lattice/);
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
  assert.ok(Array.isArray(org.knowsAbout));
  assert.ok(
    (org.knowsAbout as string[]).some((t) => /3D-printed footwear/i.test(t)),
  );
  assert.ok(Array.isArray(website.alternateName));
  assert.equal("aggregateRating" in org, false);
});

test("aggregateRatingJsonLd stays off until review count is real", () => {
  assert.equal(aggregateRatingJsonLd(undefined), null);
  assert.equal(aggregateRatingJsonLd({ count: 0, average: 4.9 }), null);
});

test("productJsonLd emits USD offer with brand Voronyz", () => {
  const data = productJsonLd({
    name: "Recovery Air Slides",
    description: "Lightweight slides.",
    slug: "v3-slides",
    images: ["/products/v3-slides/studio-hero.jpg"],
    priceCents: 7500,
    sku: "V3-BLK",
    inStock: true,
  });
  assert.equal(data["@type"], "Product");
  assert.equal(data.name, "Voronyz Recovery Air Slides");
  assert.equal(data.brand.name, "Voronyz");
  assert.equal(data.offers.price, "75.00");
  assert.equal(data.offers.priceCurrency, "USD");
  assert.match(data.offers.availability, /InStock/);
  assert.match(String(data.offers.url), /\/products\/v3-slides$/);
  assert.equal(data.category, "3D printed slides");
  assert.match(String(data.offers.seller.url), /voronyz\.com|localhost/);
  assert.equal("aggregateRating" in data, false);
});

test("faqPageJsonLd emits FAQPage with questions", () => {
  const data = faqPageJsonLd([
    { q: "Are they hard plastic?", a: "No — soft multi-density TPU." },
  ]);
  assert.ok(data);
  assert.equal(data!["@type"], "FAQPage");
  const entity = data!.mainEntity as Array<Record<string, unknown>>;
  assert.equal(entity.length, 1);
  assert.equal(entity[0]!["@type"], "Question");
});

test("brand keywords cover high-intent footwear queries", () => {
  const joined = BRAND_KEYWORDS.join(" ").toLowerCase();
  assert.match(joined, /3d printed slides/);
  assert.match(joined, /3d printed shoes/);
  assert.match(joined, /3d printed clogs/);
  assert.match(joined, /tpu lattice/);
  assert.match(joined, /stl/);
});
