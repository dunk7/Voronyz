# Voronyz STL paid downloads

## Catalog

Five $1 shoe files on `/products/super-high-tech-stl` (Gators removed):

| Flavor label (cart `variantName`) | Shoe id | Zip (private) |
| --- | --- | --- |
| Slides | `v3-slides` | `private/stl/slides/voronyz-slides.zip` (~36 MB) |
| Slip-Ons | `slip-ons` | `private/stl/slip-on/voronyz-slip-ons.zip` (~7.6 MB) |
| Dragonflies | `dragonfly` | `private/stl/dragonfly/voronyz-dragonflies.zip` (~12 MB) |
| Apocalypse Boots | `apocalypse-boots` | `private/stl/apocalypse-boots/voronyz-apocalypse-boots.zip` (~77 MB) |
| Alien Runners | `alien-runners` | `private/stl/alien-runners/voronyz-alien-runners.zip` (~45 MB) |

Visible names are Nike-style (no “Voronyz” prefix). SEO still uses Voronyz in titles, meta, JSON-LD, and alts.

## Security

`GET /api/stl/download?session_id=…&shoe=…` only serves a shoe that appears on the paid Checkout session (cart metadata / line items). Changing `shoe=` to another id returns **403**. Invalid `session_id` returns **404** JSON (not 500).

## Netlify delivery (>6 MB)

Netlify buffered function responses are capped around **6 MB**. These packages are larger, so the route **streams** the zip (`fs.createReadStream` → Web `ReadableStream`) instead of `readFileSync` + full buffer.

### What works today

1. **Streaming from disk** when `private/stl/**` is present in the deploy (`next.config.ts` `outputFileTracingIncludes` for `/api/stl/download`). Suitable for local/dev and deploys that ship the private tree.
2. **Streaming from Netlify Blobs** store `stl-packages` (keys `packages/<filename>.zip`) when disk is missing — uses existing `NETLIFY_SITE_ID` + `NETLIFY_AUTH_TOKEN` / `NETLIFY_BLOBS_TOKEN`.

### Production recommendation

1. `netlify.toml` sets `GIT_LFS_ENABLED=true` so deploys pull real zip blobs (not pointer files).
2. Optionally upload packages to Blobs after deploy (or in CI) so large files are not only inside the function bundle:

```bash
cd web
NETLIFY_SITE_ID=… NETLIFY_AUTH_TOKEN=… node scripts/sync-stl-packages-to-blobs.mjs
```

Keep paid zips **out of** `web/public/`. Free/demo STLs under `public/downloads` / `public/tinkercad` are unrelated.

### If Blobs credentials are missing

Disk streaming still works when LFS zips are traced into the function bundle. Watch Netlify’s unzipped function size limit (~250 MB) if all five packages ship inside the bundle (~177 MB of zips alone); prefer Blobs for the 45–77 MB packages if the deploy/function size gets tight.
