import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

test("contact / careers / affiliates heroes and CTAs are pure white studio", () => {
  for (const rel of [
    "app/contact/page.tsx",
    "app/careers/page.tsx",
    "app/affiliates/page.tsx",
  ]) {
    const src = read(rel);
    assert.match(src, /studio-white-page/);
    assert.match(src, /bg-\[#FFFFFF\]/);
    assert.doesNotMatch(src, /hero-bg\.jpg/, rel);
    // No dark bottom CTA / hero bands (buttons may still use bg-black text-white).
    assert.doesNotMatch(src, /bg-black text-white py-(1[6-9]|2\d)/, rel);
    assert.match(src, /text-\[#111111\]/);
    assert.match(src, /text-\[#374151\]/);
  }
  const contact = read("app/contact/page.tsx");
  assert.doesNotMatch(contact, /📧|📞/);
  assert.doesNotMatch(contact, /rounded-full/);
  assert.match(contact, /rounded-\[2px\]/);
  assert.match(contact, /Ready to Get Started\?/);

  const careers = read("app/careers/page.tsx");
  assert.match(careers, /Ready to Make an Impact\?/);
  assert.match(careers, /Apply Now/);
  assert.doesNotMatch(careers, /rounded-2xl/);
  assert.doesNotMatch(careers, /rounded-full/);

  const affiliates = read("app/affiliates/page.tsx");
  assert.match(affiliates, /Apply now/);
  assert.match(affiliates, /Become a Voronyz/);
});

test("blocking #voronyz-splash overlay is fully removed", () => {
  const layout = read("app/layout.tsx");
  assert.doesNotMatch(layout, /InitialSplash/);
  assert.doesNotMatch(layout, /#voronyz-splash\{/);
  assert.match(layout, /themeColor:\s*"#ffffff"/);
  assert.match(layout, /background:\s*"#ffffff"/);
  assert.equal(existsSync(join(root, "components/ui/InitialSplash.tsx")), false);

  const globals = read("app/globals.css");
  assert.match(globals, /--background:\s*#ffffff/);
  assert.match(globals, /html \{\s*background:\s*#ffffff/s);
});

test("apparel rack restores horizontal browse without sticky scroll-hijack", () => {
  const rack = read("components/showroom/ApparelRack.tsx");
  const experience = read("components/showroom/ShowroomExperience.tsx");
  assert.match(experience, /ApparelRack/);
  assert.doesNotMatch(experience, /ApparelStudioGrid/);
  assert.match(rack, /prefetch/);
  assert.doesNotMatch(rack, /BoutiqueHanger|StraightRail|handrail-hanger/);
  assert.match(rack, /LOOP_COPIES|teleportToMiddle/);
  assert.doesNotMatch(rack, /SCRUB_PX_PER_STEP|thrifting-scroll-track|progressFromScroll/);
  assert.doesNotMatch(rack, /onWheel|addEventListener\("wheel"/);
});

test("products Suspense fallback reserves shelf-wall height (CLS)", () => {
  const page = read("app/products/page.tsx");
  assert.match(page, /ProductsShelfFallback/);
  assert.match(page, /clamp\(16\.5rem,\s*42vh,\s*26rem\)/);
  // Desktop must not reserve a full-viewport stub (Pass #8 CLS).
  assert.doesNotMatch(page, /min\(100svh,\s*52rem\)/);
  // All Footwear is footwear-only — no Engineering studio reserve under the shelf.
  assert.doesNotMatch(page, /aspect-\[4\/3\]/);
  assert.doesNotMatch(page, /fallback=\{\s*<div className="bg-texture-white min-h-\[80vh\]"/);
  const layout = read("app/layout.tsx");
  assert.match(layout, /\.fsw__mobile\{display:none/);
});

test("carousel arrows keep white fill on hover (no sticky black mismatch)", () => {
  const css = read("components/showroom/showroom.css");
  assert.match(
    css,
    /\.showroom-carousel__nav:hover:not\(:disabled\)\s*\{[^}]*background:\s*#ffffff/s,
  );
  assert.doesNotMatch(
    css,
    /\.showroom-carousel__nav:hover[^{]*\{[^}]*background:\s*#0b0b0d/s,
  );
});

test("mobile sticky ATC hides for footer; FAQ uses padding instead", () => {
  const atc = read("components/cart/AddToCart.tsx");
  assert.match(atc, /footerInView/);
  assert.match(atc, /shouldShowMobileStickyAtc/);
  assert.doesNotMatch(atc, /faqInStickyBand|faqInView|STICKY_BAND_PX/);
  const pdp = read("app/products/[slug]/page.tsx");
  assert.match(pdp, /data-pdp-faq/);
  assert.match(pdp, /max-md:pb-24/);
});

test("Celtic Mist partner card is white studio with square corners", () => {
  const pdp = read("app/products/[slug]/page.tsx");
  assert.match(pdp, /CELTIC_MIST_BRAND\}\s*—\s*Footwear disinfectant/);
  assert.match(pdp, /isCelticMist\s*\?\s*"bg-\[#FFFFFF\] text-\[#111111\]/);
  assert.match(pdp, /rounded-\[2px\].*ring-1 ring-black\/10 bg-\[#FFFFFF\]/s);
});

test("Trail Mix flavor sub-text uses ≥4.5:1 contrast tokens", () => {
  const atc = read("components/cart/AddToCart.tsx");
  assert.match(atc, /text-\[#111111\]/);
  assert.match(
    atc,
    /flavor\.description && \([\s\S]{0,360}text-\[#111111\]/,
  );
  assert.doesNotMatch(
    atc,
    /flavor\.description[\s\S]{0,120}text-white\/80/,
  );
  assert.doesNotMatch(
    atc,
    /flavor\.description[\s\S]{0,120}text-neutral-500/,
  );
});

test("square leftovers: homepage CTAs, empty cart, FAQ, reviews, privacy, terms", () => {
  const globals = read("app/globals.css");
  assert.match(globals, /\.shop-footwear-cta\s*\{[^}]*border-radius:\s*2px/s);
  assert.match(globals, /\.stl-portal__cta\s*\{[^}]*border-radius:\s*2px/s);
  assert.doesNotMatch(globals, /\.shop-footwear-cta\s*\{[^}]*border-radius:\s*999px/s);

  const cart = read("components/cart/CartClient.tsx");
  assert.match(cart, /Shop footwear[\s\S]{0,200}rounded-\[2px\]|rounded-\[2px\][\s\S]{0,200}Shop footwear/);

  const faq = read("components/FAQ.tsx");
  assert.match(faq, /rounded-\[2px\]/);
  assert.doesNotMatch(faq, /rounded-2xl|rounded-full/);

  const reviews = read("components/reviews/CustomerReviewsSection.tsx");
  assert.match(reviews, /rounded-\[2px\] border border-neutral-200/);
  assert.doesNotMatch(reviews, /rounded-2xl border border-neutral-200/);

  for (const rel of ["app/privacy/page.tsx", "app/terms/page.tsx"]) {
    const src = read(rel);
    assert.doesNotMatch(src, /rounded-lg/, rel);
    assert.match(src, /rounded-\[2px\]/, rel);
  }
});
