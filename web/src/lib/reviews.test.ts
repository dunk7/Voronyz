import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  computeReviewStats,
  googleReviewsUrl,
  parseReviewSubmitInput,
} from "./reviews";
import {
  aggregateRatingJsonLd,
  organizationWebsiteJsonLd,
  productJsonLd,
} from "./seo";

const ORIGINAL_REVIEWS_URL = process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL;
const ORIGINAL_PLACE_ID = process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID;

afterEach(() => {
  if (ORIGINAL_REVIEWS_URL === undefined) {
    delete process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL;
  } else {
    process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL = ORIGINAL_REVIEWS_URL;
  }
  if (ORIGINAL_PLACE_ID === undefined) {
    delete process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID;
  } else {
    process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID = ORIGINAL_PLACE_ID;
  }
});

test("parseReviewSubmitInput accepts a real review payload", () => {
  const parsed = parseReviewSubmitInput({
    name: "  Alex  ",
    email: "alex@example.com",
    rating: 5,
    body: "Comfortable lattice slides.",
  });
  assert.ok(!("error" in parsed));
  if ("error" in parsed) return;
  assert.equal(parsed.name, "Alex");
  assert.equal(parsed.email, "alex@example.com");
  assert.equal(parsed.rating, 5);
  assert.equal(parsed.body, "Comfortable lattice slides.");
});

test("parseReviewSubmitInput rejects missing rating, short body, and bad email", () => {
  assert.equal(
    "error" in parseReviewSubmitInput({ name: "Alex", rating: 0, body: "Great pair." }),
    true,
  );
  assert.equal(
    "error" in parseReviewSubmitInput({ name: "Alex", rating: 4, body: "Hi" }),
    true,
  );
  assert.equal(
    "error" in
      parseReviewSubmitInput({
        name: "Alex",
        email: "not-an-email",
        rating: 4,
        body: "Great pair of slides.",
      }),
    true,
  );
});

test("computeReviewStats returns null when there are no real ratings", () => {
  assert.equal(computeReviewStats([]), null);
  assert.equal(computeReviewStats([0, 9, 3.5]), null);
});

test("computeReviewStats averages only valid 1-5 ratings", () => {
  assert.deepEqual(computeReviewStats([5, 4, 5]), {
    count: 3,
    average: 4.7,
  });
});

test("googleReviewsUrl never invents a destination", () => {
  delete process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL;
  process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID = "ChIJ_fake_place";
  assert.equal(googleReviewsUrl(), null);

  process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL = "not-a-url";
  assert.equal(googleReviewsUrl(), null);

  process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL =
    "https://search.google.com/local/writereview?placeid=abc";
  assert.equal(
    googleReviewsUrl(),
    "https://search.google.com/local/writereview?placeid=abc",
  );
});

test("aggregateRatingJsonLd is omitted until real reviews exist", () => {
  assert.equal(aggregateRatingJsonLd(null), null);
  assert.equal(aggregateRatingJsonLd({ count: 0, average: 5 }), null);
  assert.deepEqual(aggregateRatingJsonLd({ count: 2, average: 4.5 }), {
    "@type": "AggregateRating",
    ratingValue: 4.5,
    reviewCount: 2,
    bestRating: 5,
    worstRating: 1,
  });
});

test("organization and product JSON-LD omit aggregateRating without real reviews", () => {
  const org = organizationWebsiteJsonLd(null);
  const graph = org["@graph"] as Array<Record<string, unknown>>;
  const organization = graph.find((node) => node["@type"] === "Organization")!;
  assert.equal("aggregateRating" in organization, false);

  const withReviews = organizationWebsiteJsonLd({ count: 3, average: 4.3 });
  const withGraph = withReviews["@graph"] as Array<Record<string, unknown>>;
  const rated = withGraph.find((node) => node["@type"] === "Organization")!;
  assert.deepEqual(rated.aggregateRating, {
    "@type": "AggregateRating",
    ratingValue: 4.3,
    reviewCount: 3,
    bestRating: 5,
    worstRating: 1,
  });

  const product = productJsonLd({
    name: "Recovery Air Slides",
    description: "Lightweight slides.",
    slug: "v3-slides",
    images: ["/products/v3-slides/studio-hero.jpg"],
    priceCents: 7500,
    inStock: true,
  });
  assert.equal("aggregateRating" in product, false);
});
