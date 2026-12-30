import assert from "node:assert/strict";
import test from "node:test";
import { getProductThumbnail } from "./productImages";
import { T_REXES_SHOWROOM_IMAGES, studioRenderPath } from "./footwear";
import {
  SHOWROOM_FOOTWEAR,
  showroomColorImagesForProduct,
  showroomHeroForColor,
} from "./showroom";

test("T-Rexes thumbnails and PDP lead with medial holes side (toe-right)", () => {
  const medial = studioRenderPath("t-rexes", "black", "side_medial");
  assert.equal(T_REXES_SHOWROOM_IMAGES[0], medial);
  assert.equal(getProductThumbnail({ slug: "t-rexes" }), medial);
  assert.doesNotMatch(T_REXES_SHOWROOM_IMAGES[0], /side_lateral/);

  const mapped = showroomColorImagesForProduct("t-rexes");
  assert.ok(mapped);
  for (const color of ["black", "green", "white"] as const) {
    assert.equal(
      mapped![color]![0],
      studioRenderPath("t-rexes", color, "side_medial"),
    );
  }

  const item = SHOWROOM_FOOTWEAR.find((entry) => entry.id === "t-rexes");
  assert.ok(item);
  assert.match(showroomHeroForColor(item!, "black"), /side_medial-v730\.webp$/);
  assert.match(showroomHeroForColor(item!, "green"), /side_medial-v730\.webp$/);
  assert.match(showroomHeroForColor(item!, "white"), /side_medial-v730\.webp$/);
});
