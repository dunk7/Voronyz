#!/usr/bin/env python3
"""Generate White + Alien Green transparent PNG cutouts from black showroom masters.

Black masters already live under web/public/images/showroom/{slides,slip-ons,dragonflies}/.
This writes colorway folders:
  …/black/*.png  (canonical copies of the masters)
  …/white/*.png
  …/green/*.png  (Alien Green #C0EA57)

Never generates Pink or Tan.
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "public" / "images" / "showroom"

FOLDERS: dict[str, list[str]] = {
    "slides": [
        "hero.png",
        "side.png",
        "front.png",
        "back.png",
        "top.png",
        "rear-threequarter.png",
        "top-threequarter.png",
    ],
    "slip-ons": [
        "hero.png",
        "angle-01.png",
        "angle-02.png",
        "angle-03.png",
        "angle-04.png",
        "angle-05.png",
    ],
    "dragonflies": [
        "hero.png",
        "angle-01.png",
        "angle-02.png",
        "angle-03.png",
        "angle-04.png",
        "angle-05.png",
    ],
}

# Alien Green #C0EA57 and a darker cavity tone (same hue)
GREEN_TARGET = (192, 234, 87)
GREEN_DARK = (72, 98, 28)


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
                nr = int(nr + (245 - nr) * s * 0.55)
                ng = int(ng + (250 - ng) * s * 0.55)
                nb = int(nb + (200 - nb) * s * 0.35)
            px[x, y] = (max(0, min(255, nr)), max(0, min(255, ng)), max(0, min(255, nb)), a)
    return im


def main() -> None:
    for folder, files in FOLDERS.items():
        src_dir = ROOT / folder
        black_dir = src_dir / "black"
        black_dir.mkdir(parents=True, exist_ok=True)
        for fname in files:
            master_path = src_dir / fname
            if not master_path.exists():
                print(f"SKIP missing {master_path}")
                continue
            master = Image.open(master_path)
            black_out = black_dir / fname
            master.save(black_out, "PNG", optimize=True)
            print(f"black {folder}/{fname}")

            white_out = src_dir / "white" / fname
            white_out.parent.mkdir(parents=True, exist_ok=True)
            print(f"recolor {folder}/white/{fname}…")
            recolor_white(master.copy()).save(white_out, "PNG", optimize=True)

            green_out = src_dir / "green" / fname
            green_out.parent.mkdir(parents=True, exist_ok=True)
            print(f"recolor {folder}/green/{fname}…")
            recolor_green(master.copy()).save(green_out, "PNG", optimize=True)

    print("done")


if __name__ == "__main__":
    main()
