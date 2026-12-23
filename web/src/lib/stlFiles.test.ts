import assert from "node:assert/strict";
import { test } from "node:test";
import {
  STL_FILES_ALT_IMAGE_URL,
  STL_FILES_NAME,
  STL_FILES_PRICE_CENTS,
  STL_FILES_SLUG,
  STL_FILES_THUMBNAIL_URL,
  STL_FILES_VARIANTS,
  STL_SHOE_FILES,
  STL_SHOE_MEDIA,
  isDigitalProductSlug,
  orderIncludesStlDownload,
  orderPurchasedRequestedShoe,
  purchasedStlShoes,
  stlShoeByName,
  stlShoeCover,
  stlShoeHasFile,
} from "./stlFiles";

test("STL listing is Digital Files at $1 per shoe file", () => {
  assert.equal(STL_FILES_SLUG, "super-high-tech-stl");
  assert.equal(STL_FILES_NAME, "Digital Files");
  assert.equal(STL_FILES_PRICE_CENTS, 100);
  assert.equal(isDigitalProductSlug(STL_FILES_SLUG), true);
  assert.equal(isDigitalProductSlug("slip-ons"), false);
  assert.equal(orderIncludesStlDownload([{ productSlug: STL_FILES_SLUG }]), true);
  assert.equal(orderIncludesStlDownload([{ name: "Sport Clogs" }]), false);
  assert.equal(orderIncludesStlDownload([{ name: "Slip-Ons" }]), false);
});

test("five $1 shoes with Nike-style names and no Gators", () => {
  assert.deepEqual(
    STL_SHOE_FILES.map((shoe) => shoe.id),
    [
      "v3-slides",
      "slip-ons",
      "dragonfly",
      "apocalypse-boots",
      "alien-runners",
    ],
  );
  assert.deepEqual(
    STL_SHOE_FILES.map((shoe) => shoe.name),
    ["Recovery Air Slides", "Sport Clogs", "Dragonflies", "Apocalypse Boots", "Alien Runners"],
  );
  assert.equal(
    STL_SHOE_FILES.some((shoe) => (shoe.id as string) === "gators"),
    false,
  );
  assert.equal(
    STL_SHOE_FILES.some((shoe) => /voronyz/i.test(shoe.name)),
    false,
  );

  for (const shoe of STL_SHOE_FILES) {
    assert.equal(stlShoeHasFile(shoe), true);
    assert.ok(shoe.file);
    assert.ok(STL_SHOE_MEDIA[shoe.id]?.images.length);
    // Full-color showroom studio renders — never the old grayscale textured stubs.
    assert.match(STL_SHOE_MEDIA[shoe.id].images[0], /\/images\/showroom\//);
    assert.doesNotMatch(STL_SHOE_MEDIA[shoe.id].images[0], /\/products\/stl-files\/textured\//);
  }

  assert.match(STL_FILES_THUMBNAIL_URL, /\/images\/showroom\//);
  assert.match(STL_FILES_ALT_IMAGE_URL, /\/images\/showroom\//);
  assert.equal(
    STL_SHOE_MEDIA["apocalypse-boots"].videos?.some((v) =>
      /timelapse/i.test(v.src),
    ),
    undefined,
  );

  for (const variant of STL_FILES_VARIANTS) {
    assert.equal(variant.stock, 9999);
    assert.equal(variant.priceCents, 100);
  }

  // Success-page download buttons match flavor labels exactly.
  assert.equal(stlShoeByName("Slides")?.id, "v3-slides");
  assert.equal(stlShoeByName("Sport Clogs")?.id, "slip-ons");
  assert.equal(stlShoeByName("Slip-Ons")?.id, "slip-ons");
  assert.equal(stlShoeByName("Dragonflies")?.id, "dragonfly");
  assert.equal(stlShoeByName("Apocalypse Boots")?.id, "apocalypse-boots");
  assert.equal(stlShoeByName("Alien Runners")?.id, "alien-runners");
});

test("download auth only allows shoes present on the paid order", () => {
  const order = [
    {
      productSlug: STL_FILES_SLUG,
      variantName: "Sport Clogs",
      color: "slip-ons",
    },
  ];
  assert.deepEqual(
    purchasedStlShoes(order).map((shoe) => shoe.id),
    ["slip-ons"],
  );
  assert.equal(orderPurchasedRequestedShoe(order, "slip-ons"), true);
  assert.equal(
    orderPurchasedRequestedShoe(
      [{ productSlug: STL_FILES_SLUG, variantName: "Slip-Ons" }],
      "slip-ons",
    ),
    true,
  );
  assert.equal(orderPurchasedRequestedShoe(order, "v3-slides"), false);
  assert.equal(orderPurchasedRequestedShoe(order, "alien-runners"), false);
});
