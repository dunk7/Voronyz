import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  GATORS_LISTING_COVER_URL,
  GATORS_PRIMARY_COLORS,
  GATORS_SLUG,
  GATORS_THUMBNAIL_URL,
  GATORS_VARIANTS,
} from "./gators";
import {
  APOCALYPSE_BOOTS_PRICE_CENTS,
  FOOTWEAR_CATALOG,
  FOOTWEAR_SLUGS,
  RECOVERY_AIR_SLIDES_NAME,
  V3_SLIDES_FIT_COMFORT,
  SLIP_ONS_COLOR_IMAGES,
  SLIP_ONS_PRIMARY_COLORS,
  SLIP_ONS_VARIANTS,
  SLIP_ONS_WHITE_AD_IMAGE,
  apocalypseBootsCatalogProduct,
  footwearShowroomImageAlt,
  isBlackSlipOnColor,
  isWhiteColor,
  slipOnsColorImages,
  slipOnsImagesForColor,
  slipOnsStudioImages,
} from "./footwear";
import {
  FOOTWEAR_PRIMARY_COLORS,
  footwearCatalogStock,
  isFootwearColorSoldOut,
} from "./footwearColors";
import { isComingSoonPreOrderProduct } from "./preorder";
import { getProductThumbnail } from "./productImages";
import { productJsonLd } from "./seo";

const productPage = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../app/products/[slug]/page.tsx"),
  "utf8",
);

const studio = [
  "/products/slip-ons/InShot_20260405_202911983.jpg",
  "/products/slip-ons/InShot_20260405_203151152.jpg",
];

test("v3-slides visible name is Recovery Air Slides (Nike-style, no Voronyz prefix)", () => {
  assert.equal(RECOVERY_AIR_SLIDES_NAME, "Recovery Air Slides");
  assert.equal(FOOTWEAR_CATALOG.find((p) => p.slug === "v3-slides")?.name, RECOVERY_AIR_SLIDES_NAME);
  assert.doesNotMatch(RECOVERY_AIR_SLIDES_NAME, /voronyz/i);
  assert.match(productPage, /Recovery Air Slides/);
  assert.doesNotMatch(productPage, /titleName: "V3 Slides/);
  assert.doesNotMatch(productPage, /One-Piece Lattice/);
});

test("v3-slides FAQ highlights anatomically contoured strap for high medial instep", () => {
  assert.match(V3_SLIDES_FIT_COMFORT, /anatomically contoured/i);
  assert.match(V3_SLIDES_FIT_COMFORT, /medial instep/i);
  assert.match(V3_SLIDES_FIT_COMFORT, /without pinching/i);
  assert.match(V3_SLIDES_FIT_COMFORT, /circulation/i);
  assert.doesNotMatch(V3_SLIDES_FIT_COMFORT, /small-batch|cheap/i);
  assert.match(productPage, /V3_SLIDES_FIT_COMFORT/);
  assert.match(productPage, /Fit & Comfort/);
});

test("showroom gallery alts stay frame-specific across colorways", () => {
  const side = footwearShowroomImageAlt(
    "/images/showroom/slides/green/side.webp",
    RECOVERY_AIR_SLIDES_NAME,
  );
  const front = footwearShowroomImageAlt(
    "/images/showroom/slides/white/front.webp",
    RECOVERY_AIR_SLIDES_NAME,
  );
  assert.match(side, /side view/i);
  assert.match(front, /front view/i);
  assert.notEqual(side, front);
  assert.match(
    footwearShowroomImageAlt(
      "/images/showroom/slip-ons/black/angle-05-v659.webp",
      "Sport Clogs",
    ),
    /Sport Clogs/,
  );
});

test("footwear body colors: Black, Alien Green, White live; Pink and Tan hidden", () => {
  assert.deepEqual([...SLIP_ONS_PRIMARY_COLORS], ["black", "green", "white"]);
  assert.deepEqual([...GATORS_PRIMARY_COLORS], [...FOOTWEAR_PRIMARY_COLORS]);
  assert.equal(SLIP_ONS_PRIMARY_COLORS.includes("pink" as never), false);
  assert.equal(SLIP_ONS_PRIMARY_COLORS.includes("bisque" as never), false);
  assert.equal(SLIP_ONS_PRIMARY_COLORS.includes("tan" as never), false);

  for (const color of ["black", "green", "white"] as const) {
    assert.equal(footwearCatalogStock(color) > 0, true, `${color} should be active`);
    assert.equal(isFootwearColorSoldOut(color), false);
  }
  for (const color of ["pink", "bisque", "tan"] as const) {
    assert.equal(footwearCatalogStock(color), 0, `${color} should stay unavailable`);
    assert.equal(isFootwearColorSoldOut(color), true);
  }

  for (const variant of SLIP_ONS_VARIANTS) {
    if (variant.color === "black" || variant.color === "green" || variant.color === "white") {
      assert.ok(variant.stock > 0, `${variant.color} should be in stock`);
    } else if (variant.color === "pink" || variant.color === "bisque") {
      assert.equal(variant.stock, 0, `${variant.color} should stay unavailable`);
    }
  }

  for (const variant of GATORS_VARIANTS) {
    if (variant.color === "black" || variant.color === "green" || variant.color === "white") {
      assert.ok(variant.stock > 0, `gators ${variant.color} should be in stock`);
    } else if (variant.color === "pink" || variant.color === "bisque") {
      assert.equal(variant.stock, 0, `gators ${variant.color} should stay unavailable`);
    }
  }
});

test("Lattice Insoles are removed from the live footwear catalog", () => {
  assert.equal(
    FOOTWEAR_CATALOG.some((item) => item.slug === "voronyz-lattice-insoles"),
    false,
  );
  assert.equal(FOOTWEAR_SLUGS.includes("voronyz-lattice-insoles"), false);
  assert.doesNotMatch(productPage, /latticeInsolesCatalogProduct/);
});

test("Dragonfly thumbnail is the side-profile showroom hero", () => {
  const dragonfly = FOOTWEAR_CATALOG.find((item) => item.slug === "dragonfly");
  const sideProfile = "/images/showroom/dragonflies/black/side_lateral.webp";
  const threeQuarter = "/images/showroom/dragonflies/black/front_34.webp";
  const publicDir = join(dirname(fileURLToPath(import.meta.url)), "../..", "public");
  assert.equal(dragonfly?.images[0], sideProfile);
  assert.equal(dragonfly?.images[1], threeQuarter);
  assert.equal(dragonfly?.images.length, 8);
  assert.equal(getProductThumbnail({ slug: "dragonfly", images: dragonfly?.images }), sideProfile);
  assert.match(productPage, /DRAGONFLY_SHOWROOM_IMAGES/);
  assert.match(productPage, /dragonflies360ForColor/);
  for (const color of ["black", "green", "white"] as const) {
    for (const frame of [
      "hero",
      "front_34",
      "front",
      "rear_34",
      "heel",
      "side_medial",
      "top",
      "sole",
    ] as const) {
      const rel = `/images/showroom/dragonflies/${color}/${frame}.webp`;
      assert.ok(existsSync(join(publicDir, rel)), rel);
    }
  }
  assert.match(
    footwearShowroomImageAlt(
      "/images/showroom/dragonflies/green/front_34.webp",
      "Dragonflies",
    ),
    /front three-quarter/i,
  );
});

test("Apocalypse Boots are in stock at $135 and immediately purchasable", () => {
  assert.equal(APOCALYPSE_BOOTS_PRICE_CENTS, 13500);

  const catalog = FOOTWEAR_CATALOG.find((item) => item.slug === "apocalypse-boots");
  assert.ok(catalog);
  assert.equal(catalog!.priceCents, 13500);

  const product = apocalypseBootsCatalogProduct();
  assert.equal(product.priceCents, 13500);
  assert.equal(product.variants.length, 3);
  for (const variant of product.variants) {
    assert.ok(variant.stock > 0, `${variant.color} (${variant.sku}) must be in stock`);
    assert.equal(variant.priceCents, 13500);
  }
  assert.equal(isComingSoonPreOrderProduct("apocalypse-boots"), false);

  const schema = productJsonLd({
    name: "Voronyz Apocalypse Boots",
    description: catalog!.description,
    slug: "apocalypse-boots",
    images: catalog!.images,
    priceCents: APOCALYPSE_BOOTS_PRICE_CENTS,
    sku: product.variants.find((v) => v.stock > 0)?.sku || "AB-BLK",
    inStock: product.variants.some((v) => v.stock > 0),
  });
  assert.equal(schema.offers.price, "135.00");
  assert.match(schema.offers.availability, /InStock/);
  assert.doesNotMatch(schema.offers.availability, /OutOfStock/);

  const seed = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "../../prisma/seed.ts"),
    "utf8",
  );
  assert.match(seed, /slug:\s*"apocalypse-boots"/);
  assert.match(seed, /sku:\s*"AB-BLK"[\s\S]*?stock:\s*999/);
});

test("Apocalypse Boots catalog uses Dec 30 multi-angle studio renders", () => {
  const boots = FOOTWEAR_CATALOG.find((item) => item.slug === "apocalypse-boots");
  const side = "/images/showroom/apocalypse-boots/black/side_lateral-v730.webp";
  const publicDir = join(dirname(fileURLToPath(import.meta.url)), "../..", "public");
  assert.equal(boots?.images[0], side);
  assert.equal(boots?.images.length, 7);
  assert.equal(getProductThumbnail({ slug: "apocalypse-boots", images: boots?.images }), side);
  assert.match(productPage, /APOCALYPSE_BOOTS_SHOWROOM_IMAGES/);
  assert.match(productPage, /APOCALYPSE_BOOTS_META_DESCRIPTION/);
  assert.doesNotMatch(boots?.name ?? "", /voronyz/i);
  for (const color of ["black", "green", "white"] as const) {
    for (const frame of [
      "side_lateral-v730",
      "hero-v730",
      "side_medial-v730",
      "front_34-v730",
      "rear_34-v730",
      "top-v730",
      "bottom-v730",
    ] as const) {
      const rel = `/images/showroom/apocalypse-boots/${color}/${frame}.webp`;
      assert.ok(existsSync(join(publicDir, rel)), rel);
    }
  }
  assert.match(
    footwearShowroomImageAlt(
      "/images/showroom/apocalypse-boots/green/front_34-v730.webp",
      "Apocalypse Boots",
    ),
    /front three-quarter/i,
  );
});

test("Gators catalog photos are a centered black clog on white, not the forest crop", () => {
  const publicDir = join(dirname(fileURLToPath(import.meta.url)), "../..", "public");
  assert.equal(GATORS_THUMBNAIL_URL, "/products/gators/gators-studio.jpg");
  assert.equal(GATORS_LISTING_COVER_URL, "/products/gators/gators-listing-cover.jpg");
  assert.equal(
    getProductThumbnail({ slug: GATORS_SLUG, images: [GATORS_THUMBNAIL_URL] }),
    GATORS_THUMBNAIL_URL,
  );
  assert.ok(existsSync(join(publicDir, GATORS_THUMBNAIL_URL)));
  assert.ok(existsSync(join(publicDir, GATORS_LISTING_COVER_URL)));
  const browse = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "../components/footwear/FootwearBrowse.tsx"),
    "utf8",
  );
  assert.match(browse, /aspect-square/);
  assert.match(browse, /flex flex-col/);
  assert.match(browse, /SHOWROOM_FOOTWEAR/);
  assert.match(browse, /showroomFootwearHref/);
  assert.doesNotMatch(browse, /Sold Out/);
  assert.doesNotMatch(browse, /aspect-\[16\/9\]/);
  assert.doesNotMatch(browse, /LATTICE_INSOLES/);
  assert.doesNotMatch(browse, /animate-bounce/);
  assert.doesNotMatch(browse, /super-high-tech-stl/);
  assert.doesNotMatch(GATORS_THUMBNAIL_URL, /forest/);
  const productPageSrc = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "../app/products/[slug]/page.tsx"),
    "utf8",
  );
  assert.match(productPageSrc, /gatorsCatalogProduct/);
});

test("All Footwear lists Gators last while they are coming soon", () => {
  assert.deepEqual(FOOTWEAR_SLUGS, [
    "v3-slides",
    "slip-ons",
    "dragonfly",
    "apocalypse-boots",
    "alien-runners",
    "t-rexes",
    "loafers",
    "gators",
  ]);
  assert.equal(FOOTWEAR_CATALOG.at(-1)?.slug, "gators");
});

test("home spotlights skip Dragonfly; All Footwear still lists it", () => {
  const highlights = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "../components/footwear/HomeFootwearHighlights.tsx"),
    "utf8",
  );
  assert.match(highlights, /const SPOTLIGHT_SLUGS = \["v3-slides", "slip-ons"\]/);
  assert.doesNotMatch(highlights, /"dragonfly"/);
  assert.ok(FOOTWEAR_SLUGS.includes("dragonfly"));
});

test("white color names match the White swatch", () => {
  assert.equal(isWhiteColor("white"), true);
  assert.equal(isWhiteColor("White"), true);
  assert.equal(isWhiteColor(" white "), true);
  assert.equal(isWhiteColor("black"), false);
  assert.equal(isWhiteColor(undefined), false);
});

test("slip-ons live colors use locked showroom heroes", () => {
  assert.equal(isBlackSlipOnColor(undefined), true);
  assert.equal(isBlackSlipOnColor("black"), true);
  assert.equal(isBlackSlipOnColor("Black"), true);
  assert.equal(isBlackSlipOnColor("grey"), false);
  assert.deepEqual(slipOnsImagesForColor(studio, undefined), [
    SLIP_ONS_COLOR_IMAGES.black,
  ]);
  assert.deepEqual(slipOnsImagesForColor(studio, "black"), [
    SLIP_ONS_COLOR_IMAGES.black,
  ]);
  assert.deepEqual(slipOnsImagesForColor(studio, "Black"), [
    SLIP_ONS_COLOR_IMAGES.black,
  ]);
});

test("slip-ons non-black colors use one square hero image", () => {
  assert.deepEqual(slipOnsImagesForColor(studio, "white"), [
    SLIP_ONS_COLOR_IMAGES.white,
  ]);
  assert.deepEqual(slipOnsImagesForColor(studio, "White"), [
    SLIP_ONS_COLOR_IMAGES.white,
  ]);
  assert.deepEqual(slipOnsImagesForColor(studio, "grey"), [
    SLIP_ONS_COLOR_IMAGES.grey,
  ]);
  assert.deepEqual(slipOnsImagesForColor(studio, "orange"), [
    SLIP_ONS_COLOR_IMAGES.orange,
  ]);
  assert.deepEqual(slipOnsImagesForColor(studio, "pink"), [
    SLIP_ONS_COLOR_IMAGES.pink,
  ]);
  assert.deepEqual(slipOnsImagesForColor(studio, "bisque"), studio);
  assert.deepEqual(slipOnsImagesForColor(studio, "green"), [
    SLIP_ONS_COLOR_IMAGES.green,
  ]);
});

test("slip-ons color heroes exist on disk; live colors are locked showroom heroes", () => {
  const publicDir = join(dirname(fileURLToPath(import.meta.url)), "../..", "public");
  const mapped = slipOnsColorImages();
  assert.deepEqual(mapped.black, [SLIP_ONS_COLOR_IMAGES.black]);
  assert.equal(mapped.black!.length, 1);
  for (const src of mapped.black!) {
    assert.ok(existsSync(join(publicDir, src)), src);
  }
  for (const color of ["grey", "white", "green", "orange", "pink"] as const) {
    assert.equal(mapped[color]?.length, 1);
    assert.equal(mapped[color]?.[0], SLIP_ONS_COLOR_IMAGES[color]);
    assert.ok(existsSync(join(publicDir, mapped[color]![0]!)), mapped[color]![0]);
  }
  assert.equal(mapped.bisque, undefined);
  assert.equal(
    SLIP_ONS_COLOR_IMAGES.white,
    "/images/showroom/slip-ons/white/hero-v659.webp",
  );
});

test("slip-ons legacy JPEG color heroes are square on disk", () => {
  const publicDir = join(dirname(fileURLToPath(import.meta.url)), "../..", "public");
  function jpegSize(path: string): { width: number; height: number } {
    const buf = readFileSync(path);
    let i = 2;
    while (i < buf.length) {
      if (buf[i] !== 0xff) {
        i += 1;
        continue;
      }
      const marker = buf[i + 1]!;
      if (marker === 0xd9 || marker === 0xda) break;
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc2) {
        return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
    throw new Error(`No SOF in ${path}`);
  }
  for (const rel of [
    SLIP_ONS_COLOR_IMAGES.grey,
    SLIP_ONS_COLOR_IMAGES.orange,
    SLIP_ONS_COLOR_IMAGES.pink,
  ]) {
    const { width, height } = jpegSize(join(publicDir, rel));
    assert.equal(width, height, `${rel} should be square (got ${width}x${height})`);
  }
});

test("live slip-on colors resolve to locked showroom heroes", () => {
  const withAd = [studio[0], SLIP_ONS_WHITE_AD_IMAGE, studio[1], SLIP_ONS_COLOR_IMAGES.pink];
  assert.deepEqual(slipOnsImagesForColor(withAd, undefined), [
    SLIP_ONS_COLOR_IMAGES.black,
  ]);
  assert.deepEqual(slipOnsImagesForColor(withAd, "black"), [
    SLIP_ONS_COLOR_IMAGES.black,
  ]);
  assert.deepEqual(slipOnsImagesForColor(withAd, "green"), [
    SLIP_ONS_COLOR_IMAGES.green,
  ]);
});
