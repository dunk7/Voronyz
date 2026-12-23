import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(dir, "globals.css"), "utf8");
const home = readFileSync(join(dir, "page.tsx"), "utf8");
const footer = readFileSync(join(dir, "../components/Footer.tsx"), "utf8");

test("dark mode keeps cart inputs and pay CTA readable", () => {
  assert.match(css, /html\.site-dark main input/);
  assert.match(css, /background-color:\s*#1a1a1a/);
  assert.match(css, /\.cart-pay-button/);
  assert.match(css, /html\.site-dark main \.cart-pay-button/);
});

test("dark mode paints hex panels black and keeps the tiny traces light", () => {
  const darkHex = css.match(/html\.site-dark \.bg-texture-white \{[^}]+\}/);
  assert.ok(darkHex, "expected a dark-mode rule for .bg-texture-white");
  assert.match(darkHex[0], /background-color:\s*#0a0a0a/i);
  assert.doesNotMatch(darkHex[0], /background-color:\s*#ffffff/i);

  const darkTraces = css.match(/html\.site-dark \.bg-texture-white::before \{[\s\S]*?\n\}/);
  assert.ok(darkTraces, "expected inverted hex traces on the dark field");
  assert.match(darkTraces[0], /stroke='%23ffffff'/);
  assert.match(darkTraces[0], /stroke-opacity='0\.34'/);
});

test("homepage hero stage stays black and does not reuse the shop hex tile", () => {
  assert.doesNotMatch(css, /\.hero-stage::before/);
  const hero = css.match(/\.hero-stage \{[^}]+\}/);
  assert.ok(hero, "expected a homepage hero stage");
  assert.match(hero[0], /background-color:\s*#000/);
});

test("top hero is a full-bleed multi-model editorial lineup on technical obsidian", () => {
  assert.match(home, /HomeEditorialHero/);
  assert.doesNotMatch(home, /HomeEngineeringBand/);
  assert.match(home, /TakeTheQuizPromo/);
  assert.doesNotMatch(home, /HomeStlPromoStrip/);
  assert.match(home, /omitHomeFootwearHighlights/);
  assert.match(home, /omitHomeApparelTeaser/);
  assert.match(home, /sections="footwear"/);
  assert.match(home, /sections="apparel"/);
  assert.doesNotMatch(home, /FootGlowSection/);
  assert.doesNotMatch(home, /hero-paper/);
  assert.doesNotMatch(home, /crinkled-poster/);
  assert.doesNotMatch(css, /\.hero-paper/);
  assert.match(css, /\.home-editorial-hero/);
  assert.match(css, /--tech-orange:\s*#ff7a33/i);
  assert.match(css, /--tech-obsidian:\s*#0a0a0b/i);
  assert.match(css, /--tech-lab:\s*#ffffff/i);
  assert.match(css, /\.tech-grid/);
  assert.match(css, /\.tech-grid--lab/);
  assert.match(css, /\.tech-grid--arch/);
  assert.match(css, /\.tech-lab/);
  assert.doesNotMatch(css, /\.home-stl-strip/);
  assert.match(css, /\.stl-portal|\.home-stl-listing/);
  assert.match(css, /\.home-lab-section/);
  assert.match(home, /HomeEditorialHero/);
  // Hero introduces Voronyz first; footwear showcase sits below it.
  const heroAt = home.indexOf("HomeEditorialHero");
  const footwearAt = home.indexOf('sections="footwear"');
  assert.ok(heroAt >= 0 && footwearAt > heroAt, "hero must precede footwear showcase");
  assert.doesNotMatch(home, /glow-poster-compact/);
});

test("shop hex tiles stay static and are not pointer-driven", () => {
  const shopMesh = css.match(/\.bg-texture-white::before \{[\s\S]*?\n\}/);
  assert.ok(shopMesh, "expected a hex overlay on shop panels");
  assert.match(shopMesh[0], /stroke='%23000000'/);
  assert.match(shopMesh[0], /stroke-opacity='0\.08'/);
  assert.doesNotMatch(shopMesh[0], /hero-bg\.jpg/);
  assert.doesNotMatch(shopMesh[0], /animation/);
  assert.doesNotMatch(shopMesh[0], /--hex-shift/);
  assert.doesNotMatch(shopMesh[0], /translate3d/);
  assert.doesNotMatch(css, /HexTextureMotion/);
});

test("homepage uses solid black without hex; shop pages keep the honeycomb", () => {
  assert.doesNotMatch(home, /HeroVoronoiLattice/);
  assert.doesNotMatch(home, /shop-hex-rail/);
  assert.doesNotMatch(home, /bg-texture-hex/);
  assert.doesNotMatch(home, /bg-texture-white/);
  assert.match(home, /bg-white|HomeEditorialHero/);
  assert.match(home, /HomeEditorialHero/);
  assert.doesNotMatch(home, /hero-paper/);
  assert.match(footer, /bg-texture-white/);
  assert.doesNotMatch(footer, /bg-texture-hex/);
  assert.doesNotMatch(css, /\.shop-hex-rail/);
  assert.doesNotMatch(css, /\.bg-texture-hex/);
});

test("hero stage has no colorful Voronoi topology behind the GIF", () => {
  assert.doesNotMatch(css, /\.hero-voronoi-lattice/);
  assert.doesNotMatch(css, /hero-lattice-breathe/);
  assert.doesNotMatch(css, /hero-lattice-light/);
  assert.doesNotMatch(css, /#ff4d6d/);
  assert.doesNotMatch(css, /#4cc9f0/);
  const hero = css.match(/\.hero-stage \{[^}]+\}/);
  assert.ok(hero, "expected a homepage hero stage");
  assert.match(hero[0], /background-color:\s*#000/);
  assert.doesNotMatch(hero[0], /background-image/);
  assert.doesNotMatch(css, /\.hero-industrial::before \{[\s\S]*?#ff4d6d/);
});

test("homepage Recovery Air Slides clip is not a sticky scroll trap", () => {
  assert.doesNotMatch(home, /data-hero-scrub/);
  assert.doesNotMatch(home, /220vh/);
  assert.doesNotMatch(home, /sticky top-0/);
  // Bottom Recovery Air Slides HomeSlide block was removed — All Footwear stands alone.
  assert.doesNotMatch(home, /afterAboutBlock=\{<HomeSlide \/>\}/);
  assert.doesNotMatch(home, /function HomeSlide/);
});

test("homepage keeps Celtic Mist then Engineering; Blueprints tucked off footwear", () => {
  const products = readFileSync(join(dir, "products/ProductsContent.tsx"), "utf8");
  const footer = readFileSync(join(dir, "../components/Footer.tsx"), "utf8");
  const stlAt = products.indexOf('id="stl-files"');
  const celticAt = products.indexOf('id="celtic-mist"');
  const engineeringAt = products.indexOf('id="engineering"');
  assert.equal(stlAt, -1, "$1 Blueprints must not sit on the homepage footwear flow");
  assert.ok(celticAt >= 0, "expected Celtic Mist section");
  assert.ok(engineeringAt >= 0, "expected Engineering section");
  assert.ok(celticAt < engineeringAt, "Celtic Mist must come before Engineering");
  assert.doesNotMatch(products, /HomeStlListing/);
  assert.match(footer, /href="\/blueprints"/);
  assert.match(footer, /Blueprints/);
  assert.match(products, /omitHomeFootwearHighlights/);
  assert.match(products, /omitHomeApparelTeaser/);
  assert.match(home, /omitAdvancedFootwear/);
  assert.match(home, /TakeTheQuizPromo/);
  assert.doesNotMatch(products, /CustomerReviewsSection/);
  assert.doesNotMatch(products, /betweenFootwearAndApparel/);
  assert.doesNotMatch(products, /MotionMediaCarousel/);
  // Celtic Mist shoe render stays uncovered — no overlay plate on the photo.
  assert.doesNotMatch(products, /absolute bottom-0 left-0 right-0[\s\S]*Explore Celtic Mist/);

  const blockStart = products.lastIndexOf("{isHomeFootwearTeaser && (");
  assert.ok(blockStart >= 0, "expected homepage teaser block");
  const block = products.slice(blockStart, blockStart + 1600);
  assert.doesNotMatch(block, /TakeTheQuizPromo/);
  assert.match(block, /HomeSecondaryLinks/);
  assert.match(block, /afterAboutBlock/);
  // Advanced Footwear grid is gated behind omitAdvancedFootwear (homepage omits it).
  assert.match(block, /!omitAdvancedFootwear/);
});
