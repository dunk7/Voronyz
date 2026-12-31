#!/usr/bin/env python3
"""Clean apparel rack cutouts without destroying white garments.

Prefer scripts/make-apparel-alpha-cutouts.py for the live transparent
*-v3.webp rack set. This helper still remattes from PDP JPEGs when needed:

  - rebuild alpha via exterior flood-fill (not luminance-keying fabric)
  - morphological close so sleeves/collar stay attached
  - write true RGBA WebP (transparent exterior — never bake #FFFFFF plates)
  - ~800px, under ~58 KB each

Does NOT re-polish PDP JPEGs. The Dec 26 polish pass keyed out light
fabric on white tees/hoodies (detached collars/sleeves). Rematte white
colorways from grey-background sources instead of re-running this on PDPs.

Usage (from web/):
  python3 scripts/clean-apparel-cutouts.py
"""

from __future__ import annotations

from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
RACK = PUBLIC / "images" / "showroom" / "apparel"
PDP = PUBLIC / "products" / "apparel"

# Rack WebP ← intact PDP JPEG (already on white). Live site uses *-v4.webp.
RACK_FROM_PDP = {
    "tee-white-v4.webp": "shirt-front-white-v4.jpg",
    "tee-black-v4.webp": "shirt-front-v3.jpg",
    "tee-grey-v4.webp": "shirt-front-grey-v5.jpg",
    # White hoodie silhouette must match black — generate via make-apparel-alpha-cutouts.py
    "hoodie-white-v4.webp": "hoodie-atelier-white-front-logo-v4.jpg",
    "hoodie-black-v4.webp": "hoodie-atelier-black-front-logo.jpg",
    "hoodie-grey-v4.webp": "hoodie-atelier-grey-front-logo.jpg",
}


def erode(mask: np.ndarray, n: int = 1) -> np.ndarray:
    im = Image.fromarray((mask.astype(np.uint8) * 255), "L")
    for _ in range(n):
        im = im.filter(ImageFilter.MinFilter(3))
    return np.array(im) > 127


def dilate(mask: np.ndarray, n: int = 1) -> np.ndarray:
    im = Image.fromarray((mask.astype(np.uint8) * 255), "L")
    for _ in range(n):
        im = im.filter(ImageFilter.MaxFilter(3))
    return np.array(im) > 127


def blur_channel(ch: np.ndarray, radius: float) -> np.ndarray:
    return np.array(
        Image.fromarray(np.clip(ch, 0, 255).astype(np.uint8), "L").filter(
            ImageFilter.GaussianBlur(radius)
        ),
        dtype=np.float32,
    )


def flood_white(rgb: np.ndarray, tol: int = 8) -> np.ndarray:
    """Exterior-only white background. Never keys interior light fabric."""
    h, w = rgb.shape[:2]
    lum = rgb.mean(2)
    sat = rgb.max(2) - rgb.min(2)
    is_w = (lum >= 255 - tol) & (sat <= 10)
    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for y, x in [
        (0, 0),
        (0, w - 1),
        (h - 1, 0),
        (h - 1, w - 1),
        (0, w // 2),
        (h - 1, w // 2),
        (h // 2, 0),
        (h // 2, w - 1),
    ]:
        if is_w[y, x]:
            visited[y, x] = True
            q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_w[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))
    return visited


def bake_rack_from_pdp(pdp_path: Path, out_path: Path, max_kb: int = 58) -> None:
    im = Image.open(pdp_path).convert("RGB")
    im = im.resize((800, 800), Image.Resampling.LANCZOS)
    rgb = np.array(im, dtype=np.float32)
    bg = flood_white(rgb, tol=8)
    garment = ~bg
    # Close micro-gaps at seams; do not erode into the silhouette.
    closed = erode(dilate(garment, 2), 2) | garment
    soft = blur_channel(closed.astype(np.float32) * 255, 0.7)
    soft[soft < 5] = 0
    alpha = soft / 255.0
    # True transparent cutout — never bake a white rectangular plate.
    rgb_out = rgb * alpha[:, :, None]
    rgba = np.dstack(
        [
            np.clip(rgb_out, 0, 255).astype(np.uint8),
            np.clip(soft, 0, 255).astype(np.uint8),
        ]
    )
    out = Image.fromarray(rgba, "RGBA")
    for q in (90, 85, 80, 75, 70, 65, 60, 55, 50):
        out.save(out_path, "WEBP", quality=q, method=6)
        if out_path.stat().st_size <= max_kb * 1024:
            print(f"rack {out_path.name}: q={q} {out_path.stat().st_size / 1024:.1f}KB")
            return
    print(f"rack {out_path.name}: {out_path.stat().st_size / 1024:.1f}KB (best effort)")


def main() -> None:
    print("=== apparel rack cutouts (from intact PDP JPEGs) ===")
    for rack_name, pdp_name in RACK_FROM_PDP.items():
        pdp_path = PDP / pdp_name
        out_path = RACK / rack_name
        if not pdp_path.exists():
            print(f"skip missing {pdp_name}")
            continue
        bake_rack_from_pdp(pdp_path, out_path)
    print("done (PDP JPEGs left untouched)")


if __name__ == "__main__":
    main()
