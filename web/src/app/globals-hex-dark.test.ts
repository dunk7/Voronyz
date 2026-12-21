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
  assert.match(home, /HomeEngineeringBand/);
  assert.match(home, /HomeStlPromoStrip/);
  assert.match(home, /sections="footwear"/);
  assert.match(home, /sections="apparel"/);
  assert.doesNotMatch(home, /FootGlowSection/);
  assert.doesNotMatch(home, /hero-paper/);
  assert.doesNotMatch(home, /crinkled-poster/);
  assert.doesNotMatch(css, /\.hero-paper/);
  assert.match(css, /\.home-editorial-hero/);
  assert.match(css, /--tech-orange:\s*#ff7a33/i);
  assert.match(css, /--tech-obsidian:\s*#0a0a0b/i);
  assert.match(css, /--tech-lab:\s*#f6f5f1/i);
  assert.match(css, /\.tech-grid/);
  assert.match(css, /\.tech-grid--lab/);
  assert.match(css, /\.tech-lab/);
  assert.match(css, /\.home-eng-band/);
  assert.match(css, /\.home-stl-strip/);
  assert.match(css, /\.home-lab-section/);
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
  assert.match(home, /bg-\[#0A0A0B\]|bg-black/);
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

test("homepage V3 Slides clip is not a sticky scroll trap", () => {
  assert.doesNotMatch(home, /data-hero-scrub/);
  assert.doesNotMatch(home, /220vh/);
  assert.doesNotMatch(home, /sticky top-0/);
  assert.match(home, /afterAboutBlock=\{<HomeSlide \/>\}/);
});

test("homepage sliding clips sit below About links and the blocks under them", () => {
  const products = readFileSync(join(dir, "products/ProductsContent.tsx"), "utf8");
  const blockStart = products.lastIndexOf("{isHomeFootwearTeaser && (");
  assert.ok(blockStart >= 0, "expected homepage teaser block");
  const block = products.slice(blockStart, blockStart + 1600);
  const order = [
    "TakeTheQuizPromo",
    "HomeSecondaryLinks",
    "afterAboutBlock",
    "FootwearBrowse",
  ].map((name) => {
    const at = block.indexOf(name);
    assert.ok(at >= 0, `expected ${name} in homepage bottom stack`);
    return at;
  });
  for (let i = 1; i < order.length; i++) {
    assert.ok(
      order[i] > order[i - 1],
      "V3 clip must come after About links, before Advanced Footwear",
    );
  }
  assert.match(block, /heading="Advanced Footwear"/);
  assert.doesNotMatch(products, /betweenFootwearAndApparel/);
  assert.doesNotMatch(products, /MotionMediaCarousel/);
  assert.doesNotMatch(products, /advancedFootwear/);
});
