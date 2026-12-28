import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { isHealthSlug } from "@/lib/productCategories";
import { getHealthCatalogSeed } from "@/lib/trailMix";
import {
  AMBER_SUNSHOWER_SLUG,
  AMETHYST_STARLIGHT_SLUG,
  applyCelticMistBogoToQuantityPricedLines,
  applyCelticMistBogoToStripeLineItems,
  CELTIC_MIST_BOGO_GROUP,
  CELTIC_MIST_BRAND,
  CELTIC_MIST_HERO_EYEBROW,
  CELTIC_MIST_HERO_LINE,
  CELTIC_MIST_BOTTLES_TRIO,
  CELTIC_MIST_LIFESTYLE_SHOES,
  CELTIC_MIST_LIFESTYLE_SHOES_WIDE,
  CELTIC_MIST_PARTNER_LEDE,
  CELTIC_MIST_PDP_POSITIONING,
  CELTIC_MIST_PRICE_2OZ_CENTS,
  CELTIC_MIST_PRICE_4OZ_CENTS,
  CELTIC_MIST_PRODUCTS,
  CELTIC_MIST_SIZE_2OZ,
  CELTIC_MIST_SIZE_4OZ,
  CELTIC_MIST_SLUGS,
  celticMistUnitPriceCents,
  countCelticMistBogoFreeUnits,
  EMERALD_RAIN_SLUG,
  FOOTWEAR_DISINFECTANT_LABEL,
  FOOTWEAR_DISINFECTANT_LEDE,
  getCelticMistBogoOffCents,
  getCelticMistProduct,
  isCelticMistSlug,
  LEGACY_AINE_FERN_SLUG,
} from "@/lib/celticMist";

const publicDir = join(dirname(fileURLToPath(import.meta.url)), "../..", "public");

test("Celtic Mist catalog matches shopcelticmist.com prices and footwear-first order", () => {
  assert.equal(CELTIC_MIST_BRAND, "Celtic Mist");
  assert.equal(CELTIC_MIST_SLUGS[0], EMERALD_RAIN_SLUG);
  assert.equal(CELTIC_MIST_PRODUCTS.length, 3);
  assert.equal(CELTIC_MIST_PRICE_2OZ_CENTS, 950);
  assert.equal(CELTIC_MIST_PRICE_4OZ_CENTS, 1450);
  assert.equal(celticMistUnitPriceCents(CELTIC_MIST_SIZE_2OZ), 950);
  assert.equal(celticMistUnitPriceCents(CELTIC_MIST_SIZE_4OZ), 1450);
  for (const slug of CELTIC_MIST_SLUGS) {
    assert.ok(isCelticMistSlug(slug));
    assert.ok(isHealthSlug(slug));
    const product = getCelticMistProduct(slug);
    assert.ok(product);
    assert.match(product!.description.toLowerCase(), /shoe|footwear/);
    assert.ok(existsSync(join(publicDir, product!.thumbnail.slice(1).split("?")[0]!)));
    for (const url of product!.images) {
      const path = url.slice(1).split("?")[0]!;
      assert.ok(existsSync(join(publicDir, path)), `missing ${url}`);
    }
  }
  assert.ok(
    existsSync(join(publicDir, CELTIC_MIST_LIFESTYLE_SHOES.slice(1).split("?")[0]!)),
  );
  assert.ok(
    existsSync(join(publicDir, CELTIC_MIST_LIFESTYLE_SHOES_WIDE.slice(1).split("?")[0]!)),
  );
  assert.ok(
    existsSync(join(publicDir, CELTIC_MIST_BOTTLES_TRIO.slice(1).split("?")[0]!)),
  );
  assert.match(CELTIC_MIST_LIFESTYLE_SHOES, /celtic-mist-spray\.webp\?v=/);
  assert.match(CELTIC_MIST_LIFESTYLE_SHOES_WIDE, /celtic-mist-spray\.webp\?v=/);
  // Collaborative / Accessories cards must object-contain mist bottles (never cover-crop).
  assert.match(
    readFileSync(new URL("../app/products/ProductsContent.tsx", import.meta.url), "utf8"),
    /isCelticMistSlug\(key\)[\s\S]*?object-contain object-center/,
  );
  assert.match(CELTIC_MIST_BOTTLES_TRIO, /bottles-trio\.jpg\?v=/);
});

test("Celtic Mist appears in Collaborative seed; Emerald Rain leads", () => {
  const seed = getHealthCatalogSeed();
  const mist = seed.filter((p) => isCelticMistSlug(p.slug));
  assert.equal(mist.length, 3);
  assert.equal(mist[0]?.slug, EMERALD_RAIN_SLUG);
  assert.equal(mist[0]?.priceCents, 950);
  assert.ok(seed.every((p) => p.slug !== LEGACY_AINE_FERN_SLUG));
});

test("Buy 2 Get 1 Free: 3 same-size bottles → 1 free; mix scents OK; mixed sizes do not cross", () => {
  assert.equal(CELTIC_MIST_BOGO_GROUP, 3);

  const threeSame = countCelticMistBogoFreeUnits([
    { productSlug: EMERALD_RAIN_SLUG, size: CELTIC_MIST_SIZE_2OZ, quantity: 3 },
  ]);
  assert.equal(threeSame.totalFree, 1);

  const mixScents = countCelticMistBogoFreeUnits([
    { productSlug: EMERALD_RAIN_SLUG, size: CELTIC_MIST_SIZE_2OZ, quantity: 1 },
    { productSlug: AMETHYST_STARLIGHT_SLUG, size: CELTIC_MIST_SIZE_2OZ, quantity: 1 },
    { productSlug: AMBER_SUNSHOWER_SLUG, size: CELTIC_MIST_SIZE_2OZ, quantity: 1 },
  ]);
  assert.equal(mixScents.totalFree, 1);

  const mixedSizes = countCelticMistBogoFreeUnits([
    { productSlug: EMERALD_RAIN_SLUG, size: CELTIC_MIST_SIZE_2OZ, quantity: 2 },
    { productSlug: AMETHYST_STARLIGHT_SLUG, size: CELTIC_MIST_SIZE_4OZ, quantity: 2 },
  ]);
  assert.equal(mixedSizes.totalFree, 0);

  const six = countCelticMistBogoFreeUnits([
    { productSlug: EMERALD_RAIN_SLUG, size: CELTIC_MIST_SIZE_4OZ, quantity: 6 },
  ]);
  assert.equal(six.totalFree, 2);

  const off = getCelticMistBogoOffCents([
    {
      productSlug: EMERALD_RAIN_SLUG,
      size: CELTIC_MIST_SIZE_2OZ,
      quantity: 3,
      unitCents: 950,
    },
  ]);
  assert.equal(off, 950);

  const applied = applyCelticMistBogoToQuantityPricedLines([
    {
      productSlug: EMERALD_RAIN_SLUG,
      productName: "Emerald Rain Freshening Spray",
      size: CELTIC_MIST_SIZE_2OZ,
      quantity: 3,
      unitCents: 950,
    },
  ]);
  const paid = applied.filter((l) => l.unitCents > 0);
  const free = applied.filter((l) => l.unitCents === 0);
  assert.equal(
    paid.reduce((s, l) => s + l.quantity * l.unitCents, 0),
    1900,
  );
  assert.equal(free.reduce((s, l) => s + l.quantity, 0), 1);

  const stripe = applyCelticMistBogoToStripeLineItems([
    {
      quantity: 3,
      __celticMistSlug: EMERALD_RAIN_SLUG,
      __celticMistSize: CELTIC_MIST_SIZE_4OZ,
      price_data: {
        unit_amount: 1450,
        product_data: { name: "Emerald Rain Freshening Spray" },
      },
    },
  ]);
  const stripeTotal = stripe.reduce(
    (s, l) => s + (l.price_data?.unit_amount ?? 0) * (l.quantity ?? 0),
    0,
  );
  assert.equal(stripeTotal, 2900);
});

test("Accessories listing uses Footwear Disinfectant; partner copy stays footwear-led", () => {
  assert.equal(FOOTWEAR_DISINFECTANT_LABEL, "Footwear Disinfectant");
  assert.match(FOOTWEAR_DISINFECTANT_LEDE.toLowerCase(), /antibacterial|mist|shoe/);
  assert.equal(CELTIC_MIST_HERO_EYEBROW, "Made for footwear");
  assert.equal(CELTIC_MIST_HERO_LINE, "Keep every pair fresh");
  assert.doesNotMatch(CELTIC_MIST_HERO_LINE, /smelling/i);
  assert.match(CELTIC_MIST_PARTNER_LEDE.toLowerCase(), /shoes/);
  assert.match(CELTIC_MIST_PARTNER_LEDE.toLowerCase(), /fresh/);
  assert.match(CELTIC_MIST_PDP_POSITIONING.toLowerCase(), /disinfectant/);
  assert.ok(CELTIC_MIST_PARTNER_LEDE.split(/\s+/).length <= 12);
});

test("homepage hides Celtic Mist; Accessories lists Footwear Disinfectant; PDP keeps brand", () => {
  const homeSource = readFileSync(
    new URL("../app/products/ProductsContent.tsx", import.meta.url),
    "utf8",
  );
  // Legacy hash anchors remain for old links; no Celtic Mist section/copy on homepage.
  assert.match(homeSource, /id="celtic-mist"/);
  assert.match(homeSource, /id="aine-fern"/);
  assert.doesNotMatch(homeSource, /Áine & Fern/);
  assert.doesNotMatch(homeSource, /HOME_CELTIC_MIST_TEASER_SLUGS/);
  assert.doesNotMatch(homeSource, /CELTIC_MIST_LIFESTYLE_SHOES/);
  assert.doesNotMatch(homeSource, /Explore Celtic Mist/);
  assert.doesNotMatch(homeSource, /home-celtic-mist-heading/);
  assert.doesNotMatch(homeSource, /celtic-mist-section/);
  assert.doesNotMatch(homeSource, /CELTIC_MIST_BOTTLES_TRIO|bottles-trio/);
  assert.match(homeSource, /omitHomeApparelTeaser/);
  assert.match(homeSource, /EngineeringGearCard/);
  assert.equal(homeSource.indexOf('id="stl-files"'), -1, "Blueprints are tucked at /blueprints, not homepage");
  assert.ok(homeSource.indexOf('id="engineering"') > -1);

  const apparelHub = readFileSync(
    new URL("../app/apparel/ApparelHubContent.tsx", import.meta.url),
    "utf8",
  );
  assert.match(apparelHub, /FOOTWEAR_DISINFECTANT_LABEL/);
  assert.match(apparelHub, /id="accessories"/);
  assert.match(apparelHub, /EMERALD_RAIN_SLUG/);
  assert.doesNotMatch(apparelHub, />Celtic Mist</);

  const pdpSource = readFileSync(
    new URL("../app/products/[slug]/page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(pdpSource, /isCelticMist/);
  assert.match(pdpSource, /fit=\{[^}]*isCelticMist[^}]*"contain"/);
  assert.match(pdpSource, /Celtic Mist/);
  assert.match(pdpSource, /CELTIC_MIST_PDP_POSITIONING/);
  assert.doesNotMatch(pdpSource, /footwear front and center/);

  // PDP gallery must skip footwear recolor / white-studio wash for mist bottles.
  const buyBoxSource = readFileSync(
    new URL("../components/products/PdpGalleryBuyBox.tsx", import.meta.url),
    "utf8",
  );
  assert.match(buyBoxSource, /isCelticMistSlug/);
  assert.match(buyBoxSource, /celticMistStudio/);
  assert.match(buyBoxSource, /skipWhiteStudio/);
  assert.match(buyBoxSource, /data-celtic-mist-studio/);

  const nextConfig = readFileSync(
    new URL("../../next.config.ts", import.meta.url),
    "utf8",
  );
  assert.match(
    nextConfig,
    /aine-fern-peppermint-freshening-mist[\s\S]*emerald-rain-freshening-mist/,
  );
  assert.match(nextConfig, /\/products\/dragonflies[\s\S]*\/products\/dragonfly/);
  assert.match(
    nextConfig,
    /\/products\/recovery-air-slides[\s\S]*\/products\/v3-slides/,
  );
  assert.match(nextConfig, /source:\s*"\/engineering"[\s\S]*\/accessories/);
  assert.match(nextConfig, /source:\s*"\/stl"[\s\S]*super-high-tech-stl/);
});
