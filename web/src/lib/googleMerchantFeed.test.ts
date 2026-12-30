import assert from "node:assert/strict";
import test from "node:test";
import {
  buildGoogleMerchantFeedXml,
  buildGoogleMerchantItems,
} from "./googleMerchantFeed";

test("merchant feed includes Recovery Air Slides at $50 with brand Voronyz", () => {
  const items = buildGoogleMerchantItems();
  const slides = items.filter((item) => item.item_group_id === "v3-slides");
  assert.ok(slides.length > 0, "expected v3-slides variants");
  const sample = slides.find((item) => item.availability === "in_stock");
  assert.ok(sample);
  assert.equal(sample!.price, "50.00 USD");
  assert.equal(sample!.brand, "Voronyz");
  assert.equal(sample!.condition, "new");
  assert.equal(sample!.google_product_category, "187");
  assert.ok(sample!.color);
  assert.ok(sample!.size);
  assert.equal(sample!.gender, "unisex");
  assert.match(sample!.link, /\/products\/v3-slides$/);
  assert.match(sample!.image_link, /^https?:\/\//);
  assert.doesNotMatch(sample!.image_link, /ai-generated|placeholder/i);
});

test("merchant feed XML is valid RSS with g: namespace and required tags", () => {
  const xml = buildGoogleMerchantFeedXml();
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /xmlns:g="http:\/\/base\.google\.com\/ns\/1\.0"/);
  assert.match(xml, /<g:id>V3-BLK-US8<\/g:id>/);
  assert.match(xml, /<g:title>Voronyz Recovery Air Slides/);
  assert.match(xml, /<g:price>50\.00 USD<\/g:price>/);
  assert.match(xml, /<g:brand>Voronyz<\/g:brand>/);
  assert.match(xml, /<g:condition>new<\/g:condition>/);
  assert.match(xml, /<g:availability>in_stock<\/g:availability>/);
  assert.match(xml, /<g:google_product_category>187<\/g:google_product_category>/);
  assert.match(xml, /<g:image_link>https?:\/\/.+\/images\/showroom\/slides\//);
});

test("merchant feed includes apparel and footwear item groups", () => {
  const groups = new Set(buildGoogleMerchantItems().map((i) => i.item_group_id));
  assert.ok(groups.has("v3-slides"));
  assert.ok(groups.has("slip-ons"));
  assert.ok(groups.has("dragonfly"));
  assert.ok(groups.has("apocalypse-boots"));
  assert.ok(groups.has("alien-runners"));
  assert.ok(groups.has("loafers"));
  assert.ok(groups.has("voronyz-oversized-tee"));
  assert.ok(groups.has("voronyz-core-hoodie"));
});

test("merchant feed uses brand-value list prices for footwear and apparel", () => {
  const items = buildGoogleMerchantItems();
  const priceFor = (groupId: string) =>
    items.find((item) => item.item_group_id === groupId && item.availability === "in_stock")
      ?.price;
  assert.equal(priceFor("apocalypse-boots"), "135.00 USD");
  assert.equal(priceFor("dragonfly"), "95.00 USD");
  assert.equal(priceFor("alien-runners"), "55.00 USD");
  assert.equal(priceFor("slip-ons"), "45.00 USD");
  assert.equal(priceFor("loafers"), "45.00 USD");
  assert.equal(priceFor("voronyz-oversized-tee"), "45.00 USD");
  assert.equal(priceFor("voronyz-core-hoodie"), "75.00 USD");
});

test("merchant feed lists Apocalypse Boots and Alien Runners with live colors", () => {
  const items = buildGoogleMerchantItems();
  const boots = items.filter((item) => item.item_group_id === "apocalypse-boots");
  const runners = items.filter((item) => item.item_group_id === "alien-runners");
  assert.ok(boots.length > 0, "expected apocalypse-boots variants");
  assert.ok(runners.length > 0, "expected alien-runners variants");
  assert.ok(boots.some((item) => item.color === "Green" || item.color === "Black"));
  assert.match(boots[0]!.link, /\/products\/apocalypse-boots$/);
  assert.match(runners[0]!.link, /\/products\/alien-runners$/);
  assert.match(boots[0]!.image_link, /apocalypse-boots/);
  assert.match(runners[0]!.image_link, /alien-runners/);
});

test("merchant feed lists Apocalypse Boots in stock at $135", () => {
  const boots = buildGoogleMerchantItems().filter(
    (item) => item.item_group_id === "apocalypse-boots",
  );
  assert.ok(boots.length > 0, "expected apocalypse-boots variants");
  for (const item of boots) {
    assert.equal(item.availability, "in_stock", `${item.id} must be in_stock`);
    assert.equal(item.price, "135.00 USD");
    assert.doesNotMatch(item.availability, /out_of_stock|preorder/);
  }
});
