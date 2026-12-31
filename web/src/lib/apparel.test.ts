import assert from "node:assert/strict";
import { test } from "node:test";
import {
  TEE_PRICE_CENTS,
  HOODIE_PRICE_CENTS,
  APPAREL_SIZES,
  HOODIE_MIN_SALE_CENTS,
  apparelCatalogProduct,
  apparelGalleryViewLabel,
  apparelImageAlt,
  apparelProductShopHref,
  apparelProductShopLabel,
  apparelUnavailableSizes,
  apparelVariantStock,
  apparelCoverObjectPositionClass,
  apparelPriceCentsForSelection,
  apparelPriceCentsForSize,
  catalogUnitPriceCents,
  getApparelImages,
  getApparelImagesForColor,
  getApparelItem,
  getApparelListingOffer,
  getApparelSizeOffer,
  getStandaloneApparelItems,
  isApparelColorOutOfStock,
  isApparelSizeAvailable,
  isObsoleteApparelSlug,
  withCatalogListPrices,
} from "./apparel";
import { isComingSoonPreOrderProduct } from "./preorder";

test("core hoodie listing is named The Atelier Hoodie", () => {
  assert.equal(getApparelItem("voronyz-core-hoodie")?.name, "The Atelier Hoodie");
});

test("shirt listing is named Heavyweight Tee (Nike-style, no Voronyz prefix)", () => {
  assert.equal(getApparelItem("voronyz-oversized-tee")?.name, "Heavyweight Tee");
});

test("The Atelier Hoodie is a live listing, not a pre-order", () => {
  assert.equal(getApparelItem("voronyz-core-hoodie")?.comingSoon, false);
  assert.equal(isComingSoonPreOrderProduct("voronyz-core-hoodie"), false);
});

test("hoodie listing back link returns to Apparel", () => {
  assert.equal(apparelProductShopHref("voronyz-core-hoodie"), "/apparel");
  assert.equal(apparelProductShopLabel("voronyz-core-hoodie"), "Back to Apparel");
});

test("The Atelier Hoodie ships in black, grey, and white with matching front and back shots", () => {
  const hoodie = getApparelItem("voronyz-core-hoodie");
  assert.ok(hoodie);
  assert.deepEqual(hoodie.colors, ["black", "grey", "white"]);
  assert.equal(hoodie.outOfStockColors, undefined);
  assert.equal(hoodie.image, "/products/apparel/hoodie-atelier-black-front-logo.jpg");
  assert.deepEqual(getApparelImages(hoodie), [
    "/products/apparel/hoodie-atelier-black-front-logo.jpg",
    "/products/apparel/hoodie-atelier-black-back-voronyz.jpg",
  ]);
  assert.deepEqual(getApparelImagesForColor(hoodie, "black"), [
    "/products/apparel/hoodie-atelier-black-front-logo.jpg",
    "/products/apparel/hoodie-atelier-black-back-voronyz.jpg",
  ]);
  assert.deepEqual(getApparelImagesForColor(hoodie, "grey"), [
    "/products/apparel/hoodie-atelier-grey-front-logo.jpg",
    "/products/apparel/hoodie-atelier-grey-back-voronyz-v731.jpg",
  ]);
  assert.deepEqual(getApparelImagesForColor(hoodie, "white"), [
    "/products/apparel/hoodie-atelier-white-front-logo-v3.jpg",
    "/products/apparel/hoodie-atelier-white-back-voronyz.jpg",
  ]);
  assert.equal(isApparelColorOutOfStock(hoodie, "black"), false);
  assert.equal(isApparelColorOutOfStock(hoodie, "grey"), false);
  assert.equal(isApparelColorOutOfStock(hoodie, "white"), false);
  assert.equal(apparelVariantStock(hoodie, "black"), 999);

  const listing = apparelCatalogProduct(hoodie);
  assert.deepEqual(listing.primaryColors, ["black", "grey", "white"]);
  assert.deepEqual(
    listing.variants.map((variant) => variant.color),
    ["black", "grey", "white"],
  );
});

test("tee listing back link returns to Apparel", () => {
  assert.equal(apparelProductShopHref("voronyz-oversized-tee"), "/apparel");
  assert.equal(apparelProductShopLabel("voronyz-oversized-tee"), "Back to Apparel");
});

test("oversized tee leads with the chest-logo front shot, then the VORONYZ back", () => {
  const tee = getApparelItem("voronyz-oversized-tee");
  assert.ok(tee);
  assert.equal(tee.image, "/products/apparel/shirt-front-v3.jpg");
  assert.deepEqual(getApparelImages(tee), [
    "/products/apparel/shirt-front-v3.jpg",
    "/products/apparel/shirt-back-black-voronyz.jpg",
  ]);
});

test("white oversized tee uses the black-logo front and VORONYZ back", () => {
  const tee = getApparelItem("voronyz-oversized-tee");
  assert.ok(tee);
  assert.deepEqual(getApparelImagesForColor(tee, "white"), [
    "/products/apparel/shirt-front-white-v4.jpg",
    "/products/apparel/shirt-back-white-voronyz-v2.jpg",
  ]);
  assert.deepEqual(getApparelImagesForColor(tee, "black"), [
    "/products/apparel/shirt-front-v3.jpg",
    "/products/apparel/shirt-back-black-voronyz.jpg",
  ]);
});

test("grey oversized tee uses matching front and VORONYZ back", () => {
  const tee = getApparelItem("voronyz-oversized-tee");
  assert.ok(tee);
  assert.deepEqual(getApparelImagesForColor(tee, "grey"), [
    "/products/apparel/shirt-front-grey-v5.jpg",
    "/products/apparel/shirt-back-grey-voronyz.jpg",
  ]);
});

test("flat-lay tee photos keep a centered square crop", () => {
  assert.equal(
    apparelCoverObjectPositionClass("/products/apparel/shirt-back-black-voronyz.jpg"),
    "object-center",
  );
  assert.equal(
    apparelCoverObjectPositionClass("/products/apparel/shirt-front-v3.jpg"),
    "object-center",
  );
});

test("apparel gallery alts label Front and Back for PDP thumbs", () => {
  assert.equal(
    apparelGalleryViewLabel("/products/apparel/hoodie-atelier-black-front-logo.jpg"),
    "Front",
  );
  assert.equal(
    apparelGalleryViewLabel("/products/apparel/shirt-back-grey-voronyz.jpg"),
    "Back",
  );
  assert.equal(
    apparelImageAlt(
      "/products/apparel/hoodie-atelier-grey-front-logo.jpg",
      "The Atelier Hoodie",
      "grey",
    ),
    "Voronyz The Atelier Hoodie grey — Front",
  );
});

test("retired accessory listings are obsolete and not live", () => {
  assert.deepEqual(getStandaloneApparelItems().map((item) => item.slug), []);
  assert.equal(getApparelItem("voronyz-stickers"), null);
  assert.equal(getApparelItem("voronyz-cool-shades"), null);
  assert.equal(getApparelItem("voronyz-jewelry-collab"), null);
  assert.equal(getApparelItem("voronyz-drone-parts"), null);
  assert.equal(getApparelItem("voronyz-lace-locks"), null);
  assert.equal(isObsoleteApparelSlug("voronyz-stickers"), true);
  assert.equal(isObsoleteApparelSlug("voronyz-cool-shades"), true);
  assert.equal(isObsoleteApparelSlug("voronyz-jewelry-collab"), true);
  assert.equal(isObsoleteApparelSlug("voronyz-drone-parts"), true);
  assert.equal(isObsoleteApparelSlug("voronyz-lace-locks"), true);
  assert.equal(isComingSoonPreOrderProduct("voronyz-stickers"), false);
  assert.equal(isComingSoonPreOrderProduct("voronyz-cool-shades"), false);
});

test("unknown apparel slugs fall back to Apparel", () => {
  assert.equal(apparelProductShopHref("not-a-product"), "/apparel");
  assert.equal(apparelProductShopLabel("not-a-product"), "Back to Apparel");
});

test("grey is in stock on tees and the hoodie; oversized tee sizes XS–XXL are in stock", () => {
  const tee = getApparelItem("voronyz-oversized-tee");
  const hoodie = getApparelItem("voronyz-core-hoodie");
  assert.ok(tee && hoodie);

  assert.equal(isApparelColorOutOfStock(tee, "grey"), false);
  assert.equal(isApparelColorOutOfStock(tee, "white"), false);
  assert.equal(isApparelColorOutOfStock(tee, "black"), false);
  assert.equal(apparelVariantStock(tee, "black"), 999);
  assert.equal(apparelVariantStock(tee, "white"), 999);
  assert.equal(apparelVariantStock(tee, "grey"), 999);
  for (const size of tee.sizes) {
    assert.equal(isApparelSizeAvailable(tee, size), true);
  }
  assert.deepEqual(apparelUnavailableSizes(tee), []);

  assert.equal(isApparelColorOutOfStock(hoodie, "black"), false);
  assert.equal(isApparelColorOutOfStock(hoodie, "grey"), false);
  assert.equal(isApparelColorOutOfStock(hoodie, "white"), false);
  assert.equal(apparelVariantStock(hoodie, "grey"), 999);
  assert.equal(isApparelSizeAvailable(hoodie, "M"), true);
});

test("withCatalogListPrices overlays catalog cents onto a stale DB product", () => {
  const hoodie = getApparelItem("voronyz-core-hoodie");
  assert.ok(hoodie);
  const catalog = apparelCatalogProduct(hoodie);
  const staleDb = {
    ...catalog,
    id: "db-hoodie",
    priceCents: 2000,
    variants: catalog.variants.map((variant) => ({
      ...variant,
      id: `db-${variant.color}`,
      priceCents: 2000 as number | null,
      stock: 42,
    })),
  };
  const merged = withCatalogListPrices(staleDb, catalog);
  assert.equal(merged.id, "db-hoodie");
  assert.equal(merged.priceCents, HOODIE_PRICE_CENTS);
  assert.equal(merged.variants[0]?.stock, 42);
  assert.equal(merged.variants[0]?.id, "db-black");
  for (const variant of merged.variants) {
    assert.equal(variant.priceCents, HOODIE_PRICE_CENTS);
  }
});

test("apparel keeps brand-value list prices flat across size/color", () => {
  const tee = getApparelItem("voronyz-oversized-tee");
  const hoodie = getApparelItem("voronyz-core-hoodie");
  assert.ok(tee && hoodie);
  assert.equal(TEE_PRICE_CENTS, 4500);
  assert.equal(HOODIE_PRICE_CENTS, 7500);
  assert.equal(tee.priceCents, TEE_PRICE_CENTS);
  assert.equal(hoodie.priceCents, HOODIE_PRICE_CENTS);
  for (const size of APPAREL_SIZES) {
    assert.equal(apparelPriceCentsForSize(tee, size), TEE_PRICE_CENTS);
    assert.equal(apparelPriceCentsForSize(hoodie, size), HOODIE_PRICE_CENTS);
  }
  assert.equal(
    apparelPriceCentsForSelection(hoodie, { size: "M", color: "black" }),
    HOODIE_PRICE_CENTS,
  );
  assert.equal(
    apparelPriceCentsForSelection(hoodie, { size: "XXL", color: "white" }),
    HOODIE_PRICE_CENTS,
  );
  assert.equal(catalogUnitPriceCents({
    productSlug: "voronyz-oversized-tee",
    size: "XL",
    fallbackCents: 9999,
  }), TEE_PRICE_CENTS);
  assert.equal(catalogUnitPriceCents({
    productSlug: "voronyz-core-hoodie",
    size: "XS",
    color: "black",
    fallbackCents: 9999,
  }), HOODIE_PRICE_CENTS);
  assert.equal(catalogUnitPriceCents({
    productSlug: "v3-slides",
    size: "9",
    fallbackCents: 5000,
  }), 5000);
  assert.equal(catalogUnitPriceCents({
    productSlug: "tpu-90a-filament",
    quantity: 1,
    fallbackCents: 9999,
  }), 4500);
  assert.equal(catalogUnitPriceCents({
    productSlug: "tpu-90a-filament",
    quantity: 11,
    fallbackCents: 9999,
  }), 3000);
});

test("volume-first apparel has no compare-at sale offer", () => {
  assert.equal(getApparelSizeOffer("voronyz-core-hoodie", "M"), null);
  assert.equal(getApparelSizeOffer("voronyz-core-hoodie", "L", "white"), null);
  assert.equal(getApparelListingOffer("voronyz-core-hoodie"), null);
  assert.equal(getApparelSizeOffer("voronyz-oversized-tee", "M"), null);
  assert.equal(HOODIE_MIN_SALE_CENTS, HOODIE_PRICE_CENTS);
});
