# Voronyz STL paid downloads

## Catalog

Five $1 shoe files on `/products/super-high-tech-stl` (Gators removed):

| Flavor label (cart `variantName`) | Shoe id | Zip (private) |
| --- | --- | --- |
| Slides | `v3-slides` | `private/stl/slides/voronyz-slides.zip` (~36 MB) |
| Sport Clogs | `slip-ons` | `private/stl/slip-on/voronyz-slip-ons.zip` (~7.6 MB) |
| Dragonflies | `dragonfly` | `private/stl/dragonfly/voronyz-dragonflies.zip` (~12 MB) |
| Apocalypse Boots | `apocalypse-boots` | `private/stl/apocalypse-boots/voronyz-apocalypse-boots.zip` (~77 MB) |
| Alien Runners | `alien-runners` | `private/stl/alien-runners/voronyz-alien-runners.zip` (~45 MB) |

Visible names are Nike-style (no “Voronyz” prefix). SEO still uses Voronyz in titles, meta, JSON-LD, and alts. Legacy cart labels `Slip-Ons` and `Slip Ons` still resolve to the Sport Clogs file; the shoe id and zip path stay `slip-ons`.

## Security

`GET /api/stl/download?session_id=…&shoe=…` only serves a shoe that appears on the paid Checkout session (cart metadata / line items). Changing `shoe=` to another id returns **403**. Invalid `session_id` returns **404** JSON (not 500).

## Netlify delivery (>6 MB)

Netlify buffered function responses are capped around **6 MB**. These packages are larger, so the route **streams** the zip (`fs.createReadStream` → Web `ReadableStream`) instead of `readFileSync` + full buffer.

### What works today

1. **Streaming from disk** in local/dev when real zip bytes are present under `private/stl/**` (not Git LFS pointer stubs).
2. **Streaming from Netlify Blobs** store `stl-packages` (keys `packages/<filename>.zip`) in production — uses existing `NETLIFY_SITE_ID` + `NETLIFY_AUTH_TOKEN` / `NETLIFY_BLOBS_TOKEN`.

### Production recommendation

1. Do **not** enable `GIT_LFS_ENABLED` on Netlify and do **not** trace `private/stl` into the function bundle — ~177 MB of zips OOMs deploy previews.
2. After merge (or in CI), sync packages to Blobs:

```bash
cd web
NETLIFY_SITE_ID=… NETLIFY_AUTH_TOKEN=… node scripts/sync-stl-packages-to-blobs.mjs
```

Keep paid zips **out of** `web/public/`. Free/demo STLs under `public/downloads` / `public/tinkercad` are unrelated.

### If Blobs credentials are missing

Local/dev still streams from disk when LFS is smudged. Production downloads need the Blobs sync above.
