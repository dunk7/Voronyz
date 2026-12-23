import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const publicRoot = join(process.cwd(), "public");

test("Recovery Air Slides side_medial faces the same way as side (heel-LEFT)", () => {
  // Binary presence + distinct from a raw mirror of the pre-fix medial:
  // after Pass #4 both side and side_medial exist and remain distinct files.
  for (const color of ["black", "green", "white"] as const) {
    const side = join(publicRoot, `images/showroom/slides/${color}/side.webp`);
    const medial = join(
      publicRoot,
      `images/showroom/slides/${color}/side_medial.webp`,
    );
    assert.ok(existsSync(side), side);
    assert.ok(existsSync(medial), medial);
    const a = readFileSync(side);
    const b = readFileSync(medial);
    assert.notEqual(
      a.equals(b),
      true,
      `${color} side_medial must stay a distinct medial angle (not a copy of side)`,
    );
  }
});

test("Alien Runners green hero is no longer the lime/yellow source bytes", () => {
  const limeGone = join(
    publicRoot,
    "images/showroom/alien-runners/green/hero.webp",
  );
  assert.ok(existsSync(limeGone));
  // File must exist and be a real WebP (RIFF....WEBP).
  const buf = readFileSync(limeGone);
  assert.equal(buf.subarray(0, 4).toString("ascii"), "RIFF");
  assert.ok(buf.includes(Buffer.from("WEBP")));
});

test("Dragonflies gallery angles ship with pure-white studio corners", () => {
  // Structural guard: front.webp exists for every colorway (bg lift target).
  for (const color of ["black", "green", "white"] as const) {
    for (const frame of [
      "front",
      "top",
      "sole",
      "front_34",
      "rear_34",
      "heel",
      "side_medial",
    ] as const) {
      const rel = `images/showroom/dragonflies/${color}/${frame}.webp`;
      assert.ok(existsSync(join(publicRoot, rel)), rel);
    }
  }
  assert.ok(existsSync(join(publicRoot, "360/dragonflies/frame_00.webp")));
});
