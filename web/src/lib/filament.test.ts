import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogUnitPriceCents } from "./apparel";
import {
  assertNoSoldOutFilamentInCart,
  FILAMENT_BULK_PRICE_CENTS,
  FILAMENT_BULK_QTY_THRESHOLD,
  FILAMENT_DEFAULT_COLOR,
  FILAMENT_DESCRIPTION,
  FILAMENT_DESCRIPTION_SHORT,
  FILAMENT_MATERIAL_90A,
  FILAMENT_MATERIAL_AIR,
  FILAMENT_MATERIAL_PLA,
  FILAMENT_MATERIALS,
  FILAMENT_NAME,
  FILAMENT_PINK_PRICE_CENTS,
  FILAMENT_PRICE_CENTS,
  FILAMENT_SLUG,
  FILAMENT_VARIANTS,
  filamentMaterialSoldOut,
  filamentSoldOut,
  filamentUnitPriceCents,
  filamentVariantColor,
  isFilamentProductSlug,
} from "./filament";

test("tan and pink list at $45; pink matches the shared filament price", () => {
  assert.equal(FILAMENT_PRICE_CENTS, 4500);
  assert.equal(FILAMENT_PINK_PRICE_CENTS, FILAMENT_PRICE_CENTS);
  assert.equal(FILAMENT_BULK_PRICE_CENTS, 3000);
  assert.equal(FILAMENT_BULK_QTY_THRESHOLD, 10);
});

test("every sellable filament SKU is sold out", () => {
  assert.ok(FILAMENT_VARIANTS.length > 0);
  for (const variant of FILAMENT_VARIANTS) {
    assert.equal(variant.stock, 0, `${variant.sku} should be sold out`);
  }
  assert.equal(filamentSoldOut(), true);
  assert.equal(filamentMaterialSoldOut(FILAMENT_MATERIAL_90A), true);
  assert.equal(filamentMaterialSoldOut(FILAMENT_MATERIAL_AIR), true);
  assert.equal(filamentMaterialSoldOut(FILAMENT_MATERIAL_PLA), true);
  assert.equal(FILAMENT_DEFAULT_COLOR, filamentVariantColor(FILAMENT_MATERIAL_90A, "tan"));
});

test("checkout rejects filament while the catalog is sold out", () => {
  const blocked = assertNoSoldOutFilamentInCart([
    { productSlug: FILAMENT_SLUG },
    { productSlug: "v3-slides" },
  ]);
  assert.equal(blocked.ok, false);
  if (!blocked.ok) {
    assert.match(blocked.message, new RegExp(FILAMENT_NAME, "i"));
  }

  const allowed = assertNoSoldOutFilamentInCart([{ productSlug: "v3-slides" }]);
  assert.equal(allowed.ok, true);
});

test("TPU 90A tan id is customer-facing Bisque with Skin swatch and listing photos", () => {
  const tpu90a = FILAMENT_MATERIALS.find((m) => m.id === FILAMENT_MATERIAL_90A);
  assert.ok(tpu90a);
  const bisque = tpu90a.colors.find((c) => c.id === "tan");
  assert.ok(bisque);
  assert.equal(bisque.label, "Bisque");
  assert.equal(bisque.swatch, "#d6b698");
  assert.deepEqual([...bisque.images], [
    "/products/tpu-90a-filament/tpu-90a-tan-spool.jpg",
    "/products/tpu-90a-filament/tpu-90a-tan-spool-angle.jpg",
  ]);
  assert.match(FILAMENT_DESCRIPTION_SHORT, /sold out/i);
  assert.doesNotMatch(FILAMENT_DESCRIPTION_SHORT, /Bisque and pink in stock/i);
  assert.match(FILAMENT_DESCRIPTION, /sold out/i);
  assert.match(tpu90a.description, /sold out/i);
  assert.match(tpu90a.summary, /sold out/i);
});

test("filament unit price is $45, or $30 when quantity is more than 10", () => {
  assert.equal(filamentUnitPriceCents(1), 4500);
  assert.equal(filamentUnitPriceCents(10), 4500);
  assert.equal(filamentUnitPriceCents(11), 3000);
  assert.equal(filamentUnitPriceCents(25), 3000);
  assert.equal(
    catalogUnitPriceCents({
      productSlug: FILAMENT_SLUG,
      quantity: 3,
      fallbackCents: 9999,
    }),
    4500,
  );
  assert.equal(
    catalogUnitPriceCents({
      productSlug: FILAMENT_SLUG,
      quantity: 12,
      fallbackCents: 9999,
    }),
    3000,
  );
  assert.equal(isFilamentProductSlug(FILAMENT_SLUG), true);
  assert.equal(isFilamentProductSlug("v3-slides"), false);
});
