import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
const globals = readFileSync(join(webRoot, "src/app/globals.css"), "utf8");
const layout = readFileSync(join(webRoot, "src/app/layout.tsx"), "utf8");
const header = readFileSync(join(webRoot, "src/components/Header.tsx"), "utf8");

test("sitewide type is Space Grotesk (3D-PRINTED FOOTWEAR face) with logo exception", () => {
  assert.match(layout, /--font-space/);
  assert.match(layout, /space-grotesk/);
  assert.match(globals, /--font-sans:\s*var\(--font-space\)/);
  assert.match(globals, /--font-mono:\s*var\(--font-space\)/);
  assert.match(globals, /--font-display:\s*var\(--font-space\)/);
  assert.match(globals, /\*,\s*\*::before,\s*\*::after/);
  assert.match(globals, /\.font-logo\s*\{[\s\S]*?var\(--font-logo\)/);
  assert.match(header, /font-logo[\s\S]*VORONYZ/);
  assert.doesNotMatch(globals, /font-family:\s*Inter|font-family:\s*["']Inter/);
  assert.doesNotMatch(globals, /font-family:\s*["']Geist/);
  assert.match(globals, /h1,\s*h2,\s*h3[\s\S]*font-weight:\s*700/);
  assert.match(globals, /\.font-logo\s*\{[\s\S]*?var\(--font-logo\)/);
});
