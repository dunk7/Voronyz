#!/usr/bin/env python3
"""Generate White + Alien Green transparent PNG cutouts from black showroom masters.

Black masters already live under web/public/images/showroom/{slides,slip-ons,dragonflies}/.
This writes colorway folders:
  …/black/*.png  (canonical copies of the masters)
  …/white/*.png
  …/green/*.png  (Alien Green #26a83e — true rich green, zero yellow tint)

Never generates Pink or Tan.

Output is WebP (alpha preserved) to keep Netlify CDN + cold-start bundles small.
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "public" / "images" / "showroom"
MAX_EDGE = 1200
WEBP_QUALITY = 82

FOLDERS: dict[str, list[str]] = {
    "slides": [
        "hero.webp",
        "side.webp",
        "front.webp",
        "back.webp",
        "top.webp",
        "rear-threequarter.webp",
        "top-threequarter.webp",
    ],
    "slip-ons": [
        "hero.webp",
        "angle-01.webp",
        "angle-02.webp",
        "angle-03.webp",
        "angle-04.webp",
        "angle-05.webp",
    ],
    "dragonflies": [
        "hero.webp",
        "angle-01.webp",
        "angle-02.webp",
        "angle-03.webp",
        "angle-04.webp",
        "angle-05.webp",
    ],
    "alien-runners": [
        "hero.webp",
        "side.webp",
    ],
}

# Alien Green #26a83e — true rich green (no yellow/lime tint)
GREEN_TARGET = (0x26, 0xA8, 0x3E)
GREEN_DARK = (0x0E, 0x3D, 0x18)


def srgb_to_lin(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lin_to_srgb(c: float) -> float:
    c = max(0.0, min(1.0, c))
    return 12.92 * c if c <= 0.0031308 else 1.055 * (c ** (1 / 2.4)) - 0.055


def recolor_white(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    px = im.load()
    assert px is not None
    w, h = im.size
    tr, tg, tb = 0.98, 0.975, 0.96
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 8:
                continue
            rl, gl, bl = srgb_to_lin(r / 255), srgb_to_lin(g / 255), srgb_to_lin(b / 255)
            lum = 0.2126 * rl + 0.7152 * gl + 0.0722 * bl
            lift = min(1.0, lum * 1.35 + 0.55)
            highlight = min(1.0, lum * 1.8 + 0.18)
            nr = tr * lift + (1 - lift) * lum * 0.15
            ng = tg * lift + (1 - lift) * lum * 0.15
            nb = tb * lift + (1 - lift) * lum * 0.15
            nr = min(1.0, nr + highlight * 0.08)
            ng = min(1.0, ng + highlight * 0.08)
            nb = min(1.0, nb + highlight * 0.07)
            px[x, y] = (
                int(lin_to_srgb(nr) * 255 + 0.5),
                int(lin_to_srgb(ng) * 255 + 0.5),
                int(lin_to_srgb(nb) * 255 + 0.5),
                a,
            )
    return im


def recolor_green(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    px = im.load()
    assert px is not None
    w, h = im.size
    tr, tg, tb = GREEN_TARGET
    dr, dg, db = GREEN_DARK
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 8:
                continue
            lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255.0
            t = min(1.0, (lum ** 0.5) * 1.15 + 0.42)
            if lum > 0.45:
                t = min(1.0, t + (lum - 0.45) * 0.9)
            nr = int(dr + (tr - dr) * t)
            ng = int(dg + (tg - dg) * t)
            nb = int(db + (tb - db) * t)
            if lum > 0.55:
                s = min(1.0, (lum - 0.55) / 0.45)
                # Soft specular toward green-white — never yellow.
                nr = int(nr + (220 - nr) * s * 0.35)
                ng = int(ng + (245 - ng) * s * 0.40)
                nb = int(nb + (210 - nb) * s * 0.28)
            px[x, y] = (max(0, min(255, nr)), max(0, min(255, ng)), max(0, min(255, nb)), a)
    return im


def save_webp(im: Image.Image, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    w, h = im.size
    if max(w, h) > MAX_EDGE:
        ratio = MAX_EDGE / max(w, h)
        im = im.resize(
            (max(1, int(w * ratio)), max(1, int(h * ratio))),
            Image.Resampling.LANCZOS,
        )
    im.save(dest, "WEBP", quality=WEBP_QUALITY, method=6)
    print(f"  wrote {dest.relative_to(ROOT)} ({dest.stat().st_size // 1024}KB)")


def main() -> None:
    for folder, files in FOLDERS.items():
        src_dir = ROOT / folder
        black_dir = src_dir / "black"
        for fname in files:
            # Prefer existing black master; fall back to legacy root PNG/WebP.
            stem = Path(fname).stem
            candidates = [
                black_dir / fname,
                black_dir / f"{stem}.png",
                src_dir / fname,
                src_dir / f"{stem}.png",
            ]
            master_path = next((p for p in candidates if p.exists()), None)
            if not master_path:
                print(f"SKIP missing master for {folder}/{fname}")
                continue
            master = Image.open(master_path).convert("RGBA")
            print(f"master {master_path.relative_to(ROOT)}")
            save_webp(master.copy(), black_dir / fname)
            save_webp(recolor_white(master.copy()), src_dir / "white" / fname)
            save_webp(recolor_green(master.copy()), src_dir / "green" / fname)

    print("done")


if __name__ == "__main__":
    main()
