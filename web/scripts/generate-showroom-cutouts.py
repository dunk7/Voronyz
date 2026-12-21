#!/usr/bin/env python3
"""Generate transparent PNG cutouts for the Voronyz Showroom shelves."""

from __future__ import annotations

import io
from pathlib import Path

from PIL import Image, ImageFilter
from rembg import new_session, remove

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
OUT = PUBLIC / "images" / "showroom"

SESSION = new_session("u2net")


def trim_alpha(im: Image.Image, pad: int = 12) -> Image.Image:
    if im.mode != "RGBA":
        im = im.convert("RGBA")
    bbox = im.getchannel("A").getbbox()
    if not bbox:
        return im
    left, top, right, bottom = bbox
    left = max(0, left - pad)
    top = max(0, top - pad)
    right = min(im.width, right + pad)
    bottom = min(im.height, bottom + pad)
    return im.crop((left, top, right, bottom))


def square_pad(im: Image.Image, size: int = 1200) -> Image.Image:
    im = trim_alpha(im)
    # Fit into square canvas preserving aspect
    ratio = min(size / im.width, size / im.height)
    nw = max(1, int(im.width * ratio))
    nh = max(1, int(im.height * ratio))
    resized = im.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(resized, ((size - nw) // 2, (size - nh) // 2), resized)
    return canvas


def cutout(src: Path | Image.Image) -> Image.Image:
    if isinstance(src, Path):
        img = Image.open(src).convert("RGB")
    else:
        img = src.convert("RGB")
    # Cap very large inputs for speed
    max_edge = 1600
    if max(img.size) > max_edge:
        img.thumbnail((max_edge, max_edge), Image.Resampling.LANCZOS)
    out = remove(img, session=SESSION)
    return square_pad(out)


def save(im: Image.Image, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "PNG", optimize=True)
    print(f"wrote {dest.relative_to(PUBLIC)} ({dest.stat().st_size // 1024}KB)")


def crop_alien_outer() -> Image.Image:
    sheet = Image.open(PUBLIC / "products/stl-files/alien-runners/ak40_views_R.png")
    w, h = sheet.size
    header = 110
    usable = h - header
    cell_h = usable // 3
    cell_w = w // 2
    # Outer side = row 1, col 0
    r, c = 1, 0
    left = c * cell_w + 24
    top = header + r * cell_h + 48  # skip panel label
    right = (c + 1) * cell_w - 24
    bottom = header + (r + 1) * cell_h - 12
    return sheet.crop((left, top, right, bottom))


JOBS: list[tuple[str, Path | Image.Image]] = [
    # Recovery Air Slides
    ("slides/hero.png", PUBLIC / "products/v3-slides/studio-hero.jpg"),
    ("slides/side.png", PUBLIC / "products/v3-slides/studio-side.jpg"),
    ("slides/front.png", PUBLIC / "products/v3-slides/studio-front.jpg"),
    ("slides/back.png", PUBLIC / "products/v3-slides/studio-back.jpg"),
    ("slides/top.png", PUBLIC / "products/v3-slides/studio-top.jpg"),
    ("slides/sole.png", PUBLIC / "products/v3-slides/studio-sole.jpg"),
    ("slides/rear-threequarter.png", PUBLIC / "products/v3-slides/studio-rear-threequarter.jpg"),
    ("slides/top-threequarter.png", PUBLIC / "products/v3-slides/studio-top-threequarter.jpg"),
    # Slip-Ons (physical lattice photos)
    ("slip-ons/hero.png", PUBLIC / "products/slip-ons/InShot_20260405_203151152.jpg"),
    ("slip-ons/angle-01.png", PUBLIC / "products/slip-ons/InShot_20260405_203425292.jpg"),
    ("slip-ons/angle-02.png", PUBLIC / "products/slip-ons/InShot_20260405_203601045.jpg"),
    ("slip-ons/angle-03.png", PUBLIC / "products/slip-ons/InShot_20260405_203736918.jpg"),
    ("slip-ons/angle-04.png", PUBLIC / "products/slip-ons/InShot_20260405_203930832.jpg"),
    ("slip-ons/angle-05.png", PUBLIC / "products/slip-ons/InShot_20260405_204113872.jpg"),
    # Dragonflies — real-lattice showroom renders (never the retired InShot jpgs)
    ("dragonflies/hero.png", PUBLIC / "images/showroom/dragonflies/black/hero.webp"),
    ("dragonflies/angle-01.png", PUBLIC / "images/showroom/dragonflies/black/angle-01.webp"),
    ("dragonflies/angle-02.png", PUBLIC / "images/showroom/dragonflies/black/angle-02.webp"),
    ("dragonflies/angle-03.png", PUBLIC / "images/showroom/dragonflies/black/angle-03.webp"),
    ("dragonflies/angle-04.png", PUBLIC / "images/showroom/dragonflies/black/angle-04.webp"),
    ("dragonflies/angle-05.png", PUBLIC / "images/showroom/dragonflies/black/angle-05.webp"),
    # Apocalypse Boots
    ("apocalypse-boots/hero.png", PUBLIC / "products/stl-files/apocalypse-boots/02_side_lateral.png"),
    ("apocalypse-boots/angle-01.png", PUBLIC / "products/stl-files/apocalypse-boots/01_hero.png"),
    ("apocalypse-boots/angle-02.png", PUBLIC / "products/stl-files/apocalypse-boots/03_side_medial.png"),
    ("apocalypse-boots/angle-03.png", PUBLIC / "products/stl-files/apocalypse-boots/06_rear_threequarter.png"),
    # Apparel
    ("apparel/tee-black.png", PUBLIC / "products/apparel/shirt-front-v3.jpg"),
    ("apparel/tee-white.png", PUBLIC / "products/apparel/shirt-front-white-v3.jpg"),
    ("apparel/tee-grey.png", PUBLIC / "products/apparel/shirt-front-grey-v4.jpg"),
    ("apparel/hoodie-black.png", PUBLIC / "products/apparel/hoodie-atelier-black-front-logo.jpg"),
    ("apparel/hoodie-grey.png", PUBLIC / "products/apparel/hoodie-atelier-grey-front-logo.jpg"),
    ("apparel/hoodie-white.png", PUBLIC / "products/apparel/hoodie-atelier-white-front-logo.jpg"),
]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    # Alien Runners — outer side only (never bottom / never 6-view sheet)
    alien_src = crop_alien_outer()
    alien_src.save("/tmp/alien-outer-src.png")
    save(cutout(alien_src), OUT / "alien-runners/side.png")

    for rel, src in JOBS:
        path = OUT / rel
        if isinstance(src, Path) and not src.exists():
            print(f"SKIP missing {src}")
            continue
        print(f"cutout {rel}…")
        save(cutout(src), path)

    print("done")


if __name__ == "__main__":
    main()
