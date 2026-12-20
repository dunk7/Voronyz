#!/usr/bin/env node
/**
 * Upload paid STL zips from web/private/stl into the Netlify Blobs store
 * `stl-packages` so production downloads can stream packages larger than the
 * ~6 MB buffered Netlify function response limit.
 *
 * Requires:
 *   NETLIFY_SITE_ID
 *   NETLIFY_AUTH_TOKEN  (or NETLIFY_BLOBS_TOKEN)
 *
 * Usage (from web/):
 *   node scripts/sync-stl-packages-to-blobs.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getStore } from "@netlify/blobs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const privateRoot = path.join(root, "private", "stl");

const PACKAGES = [
  "slides/voronyz-slides.zip",
  "slip-on/voronyz-slip-ons.zip",
  "dragonfly/voronyz-dragonflies.zip",
  "apocalypse-boots/voronyz-apocalypse-boots.zip",
  "alien-runners/voronyz-alien-runners.zip",
];

async function main() {
  const siteID = process.env.NETLIFY_SITE_ID?.trim();
  const token =
    process.env.NETLIFY_AUTH_TOKEN?.trim() ??
    process.env.NETLIFY_BLOBS_TOKEN?.trim();
  if (!siteID || !token) {
    console.error(
      "Missing NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN/NETLIFY_BLOBS_TOKEN."
    );
    process.exit(1);
  }

  const store = getStore({
    name: "stl-packages",
    siteID,
    token,
    consistency: "strong",
  });

  for (const rel of PACKAGES) {
    const filePath = path.join(privateRoot, rel);
    if (!fs.existsSync(filePath)) {
      console.warn("skip missing", rel);
      continue;
    }
    const buf = fs.readFileSync(filePath);
    const key = `packages/${path.basename(rel)}`;
    await store.set(key, buf, {
      metadata: { contentType: "application/zip", bytes: String(buf.byteLength) },
    });
    console.log(`uploaded ${key} (${buf.byteLength} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
