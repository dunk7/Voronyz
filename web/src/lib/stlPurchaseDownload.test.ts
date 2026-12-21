import assert from "node:assert/strict";
import { test } from "node:test";
import {
  STL_FILES_SLUG,
  STL_SHOE_FILES,
  orderIncludesStlDownload,
} from "./stlFiles";
import { getStlZipPath } from "./stlPurchaseDownload";

test("detects an STL purchase from slug or name", () => {
  assert.equal(orderIncludesStlDownload([{ productSlug: STL_FILES_SLUG }]), true);
  assert.equal(
    orderIncludesStlDownload([{ name: "Voronyz Slip On STL - file size Download" }]),
    true
  );
  assert.equal(orderIncludesStlDownload([{ productSlug: "tpu-90a-filament" }]), false);
  assert.equal(orderIncludesStlDownload([{ name: "Sport Clogs" }]), false);
  assert.equal(orderIncludesStlDownload([{ name: "Slip Ons" }]), false);
});

test("finds every packaged shoe zip on disk", () => {
  for (const shoe of STL_SHOE_FILES) {
    const zip = getStlZipPath(shoe.id);
    assert.ok(zip?.filePath, `expected zip on disk for ${shoe.id}`);
    assert.ok(zip!.fileName.endsWith(".zip"));
    assert.equal(zip!.shoeId, shoe.id);
  }
  const slipOns = getStlZipPath("slip-ons");
  assert.equal(slipOns!.fileName, "voronyz-slip-ons.zip");
});
