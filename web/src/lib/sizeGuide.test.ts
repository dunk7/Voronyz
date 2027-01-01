import assert from "node:assert/strict";
import { test } from "node:test";
import {
  SIZE_GUIDE_COLUMNS,
  SIZE_GUIDE_FOOTER,
  SIZE_GUIDE_ROWS,
  SPORT_CLOGS_SIZE_NOTE,
} from "./sizeGuide";

test("size guide is one filled row per size with Max's columns", () => {
  assert.deepEqual([...SIZE_GUIDE_COLUMNS], [
    "US Men",
    "US Women",
    "UK",
    "EU",
    "Foot length (cm)",
  ]);
  assert.equal(SIZE_GUIDE_ROWS.length, 12);
  for (const row of SIZE_GUIDE_ROWS) {
    assert.ok(row.usMen.trim());
    assert.ok(row.usWomen.trim());
    assert.ok(row.uk.trim());
    assert.ok(row.eu.trim());
    assert.ok(row.footLengthCm.trim());
  }
  assert.equal(SIZE_GUIDE_ROWS[0]?.usMen, "Kids 1");
  assert.equal(SIZE_GUIDE_ROWS[2]?.usMen, "Kids 3");
  assert.equal(SIZE_GUIDE_ROWS[3]?.usMen, "4");
  assert.equal(SIZE_GUIDE_ROWS[3]?.usWomen, "5.5");
  assert.equal(SIZE_GUIDE_ROWS[11]?.usMen, "12");
  assert.equal(SIZE_GUIDE_ROWS[11]?.footLengthCm, "30");
});

test("size guide footer and Sport Clogs note stay clear", () => {
  assert.match(SIZE_GUIDE_FOOTER, /heel to toe/i);
  assert.match(SIZE_GUIDE_FOOTER, /Send us a message/i);
  assert.equal(
    SPORT_CLOGS_SIZE_NOTE,
    "With all that cushioning, if you're a half size, we recommend sizing up.",
  );
  assert.doesNotMatch(SPORT_CLOGS_SIZE_NOTE, /tight/i);
});
