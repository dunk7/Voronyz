import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  inferTrafficSource,
  isAnalyticsEventName,
} from "@/lib/analyticsShared";

describe("inferTrafficSource", () => {
  it("prefers click ids over UTM", () => {
    assert.equal(
      inferTrafficSource({ fbclid: "abc", utmSource: "google" }),
      "meta"
    );
    assert.equal(inferTrafficSource({ gclid: "1" }), "google");
    assert.equal(inferTrafficSource({ ttclid: "1" }), "tiktok");
  });

  it("maps common UTMs and referrers", () => {
    assert.equal(
      inferTrafficSource({ utmSource: "instagram" }),
      "instagram"
    );
    assert.equal(
      inferTrafficSource({ utmSource: "facebook", utmMedium: "paid" }),
      "meta"
    );
    assert.equal(
      inferTrafficSource({ referrer: "https://www.google.com/search?q=slides" }),
      "google"
    );
    assert.equal(
      inferTrafficSource({ referrer: "https://www.tiktok.com/@x" }),
      "tiktok"
    );
    assert.equal(inferTrafficSource({}), "direct");
    assert.equal(
      inferTrafficSource({ referrer: "https://voronyz.com/products" }),
      "direct"
    );
  });
});

describe("isAnalyticsEventName", () => {
  it("accepts known events only", () => {
    assert.equal(isAnalyticsEventName("page_view"), true);
    assert.equal(isAnalyticsEventName("purchase"), true);
    assert.equal(isAnalyticsEventName("hack"), false);
  });
});
