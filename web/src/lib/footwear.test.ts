import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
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
  FOOTWEAR_CATALOG,
  FOOTWEAR_SLUGS,
  RECOVERY_AIR_SLIDES_NAME,
  SLIP_ONS_COLOR_IMAGES,
  SLIP_ONS_PRIMARY_COLORS,
  SLIP_ONS_VARIANTS,
  SLIP_ONS_WHITE_AD_IMAGE,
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
import { getProductThumbnail } from "./productImages";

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
});

test("footwear body colors: Black, White, Alien Green live; Pink and Tan hidden", () => {
  assert.deepEqual([...SLIP_ONS_PRIMARY_COLORS], ["black", "white", "green"]);
  assert.deepEqual([...GATORS_PRIMARY_COLORS], [...FOOTWEAR_PRIMARY_COLORS]);
  assert.equal(SLIP_ONS_PRIMARY_COLORS.includes("pink" as never), false);
  assert.equal(SLIP_ONS_PRIMARY_COLORS.includes("bisque" as never), false);
  assert.equal(SLIP_ONS_PRIMARY_COLORS.includes("tan" as never), false);

  for (const color of ["black", "white", "green"] as const) {
    assert.equal(footwearCatalogStock(color) > 0, true, `${color} should be active`);
    assert.equal(isFootwearColorSoldOut(color), false);
  }
  for (const color of ["pink", "bisque", "tan"] as const) {
    assert.equal(footwearCatalogStock(color), 0, `${color} should stay unavailable`);
    assert.equal(isFootwearColorSoldOut(color), true);
  }

  for (const variant of SLIP_ONS_VARIANTS) {
    if (variant.color === "black" || variant.color === "white" || variant.color === "green") {
      assert.ok(variant.stock > 0, `${variant.color} should be in stock`);
    } else if (variant.color === "pink" || variant.color === "bisque") {
      assert.equal(variant.stock, 0, `${variant.color} should stay unavailable`);
    }
  }

  for (const variant of GATORS_VARIANTS) {
    if (variant.color === "black" || variant.color === "white" || variant.color === "green") {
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

test("Dragonfly listing uses real-lattice showroom heroes everywhere", () => {
  const dragonfly = FOOTWEAR_CATALOG.find((item) => item.slug === "dragonfly");
  const hero = "/images/showroom/dragonflies/black/hero.webp";
  const angle01 = "/images/showroom/dragonflies/black/angle-01.webp";
  assert.equal(dragonfly?.images[0], hero);
  assert.equal(dragonfly?.images[1], angle01);
  assert.equal(getProductThumbnail({ slug: "dragonfly", images: dragonfly?.images }), hero);
  assert.match(productPage, /DRAGONFLY_IMAGES/);
  assert.match(productPage, /DRAGONFLY_HERO_IMAGE/);
  assert.doesNotMatch(productPage, /\/products\/dragonfly\/InShot_/);

  const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
  // Quoted path literals only — no retired Dragonflies InShot assets in code.
  let rgOut = "";
  try {
    rgOut = execFileSync(
      "rg",
      [
        "-n",
        "--glob",
        "!**/footwear.test.ts",
        String.raw`["']/products/dragonfly/InShot_`,
        join(root, "src"),
        join(root, "prisma"),
        join(root, "scripts"),
      ],
      { encoding: "utf8" },
    );
  } catch (err) {
    const failed = err as { status?: number };
    if (failed.status !== 1) throw err;
    rgOut = "";
  }
  assert.equal(rgOut.trim(), "", `retired Dragonflies InShot path still referenced:\n${rgOut}`);

  const oldDir = join(root, "public/products/dragonfly");
  if (existsSync(oldDir)) {
    const leftovers = readdirSync(oldDir).filter((name) => /^InShot_/i.test(name));
    assert.deepEqual(leftovers, [], `old Dragonflies InShot files still in public: ${leftovers.join(", ")}`);
  }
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
  assert.match(browse, /grid grid-cols-3/);
  assert.match(browse, /SHOWROOM_FOOTWEAR/);
  assert.doesNotMatch(browse, /Sold Out/);
  assert.doesNotMatch(browse, /aspect-\[16\/9\]/);
  assert.doesNotMatch(browse, /LATTICE_INSOLES/);
  assert.doesNotMatch(browse, /animate-bounce/);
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
    "/images/showroom/slip-ons/white/hero.webp",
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
