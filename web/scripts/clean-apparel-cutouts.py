#!/usr/bin/env python3
"""Clean apparel rack cutouts + polish PDP white-studio edges.

Regenerates lightweight RGB WebPs for the Apparel handrail:
  - mild alpha choke + edge decontamination
  - bake onto pure #FFFFFF (kills fringe on the white stage)
  - ~800px, under ~58 KB each

Also polishes live PDP tee/hoodie JPEGs so near-white edge halos
collapse to pure #FFFFFF around collars and colorways.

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

PDP_LIVE = [
    "shirt-front-v3.jpg",
    "shirt-front-white-v3.jpg",
    "shirt-front-grey-v4.jpg",
    "shirt-back-black-voronyz.jpg",
    "shirt-back-white-voronyz.jpg",
    "shirt-back-grey-voronyz.jpg",
    "hoodie-atelier-black-front-logo.jpg",
    "hoodie-atelier-grey-front-logo.jpg",
    "hoodie-atelier-white-front-logo.jpg",
    "hoodie-atelier-black-back-voronyz.jpg",
    "hoodie-atelier-grey-back-voronyz.jpg",
    "hoodie-atelier-white-back-voronyz.jpg",
]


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


def clean_and_bake_rack(path: Path, max_kb: int = 58) -> None:
    im = Image.open(path).convert("RGBA")
    # If already baked RGB from a prior run, treat white as background and rebuild alpha.
    if im.mode != "RGBA" or np.asarray(im)[:, :, 3].min() >= 250:
        rgb0 = np.array(Image.open(path).convert("RGB"), dtype=np.float32)
        lum = rgb0.mean(2)
        alpha0 = np.where(lum >= 252, 0.0, 255.0)
        im = Image.fromarray(
            np.dstack([rgb0, alpha0]).astype(np.uint8), "RGBA"
        )

    a = np.array(im, dtype=np.float32)
    rgb, alpha = a[:, :, :3], a[:, :, 3]
    solid = alpha >= 235
    core = erode(solid, 1)
    soft = blur_channel(core.astype(np.float32) * 255, 0.45)
    soft[soft < 8] = 0

    weight = core.astype(np.float32)
    solid_rgb = rgb * weight[:, :, None]
    wb = np.maximum(blur_channel(weight * 255, 1.8) / 255.0, 1e-3)
    filled = np.stack(
        [blur_channel(solid_rgb[:, :, i], 1.8) / wb for i in range(3)], 2
    )
    edge = (soft > 0) & (soft < 250)
    band = dilate(core, 1) & ~erode(core, 1)
    mix = edge | band
    rgb2 = rgb.copy()
    rgb2[mix] = 0.7 * filled[mix] + 0.3 * rgb[mix]
    lum = rgb2.mean(2)
    fl = filled.mean(2)
    dark = mix & (lum + 20 < fl) & (fl > 160)
    light = mix & (lum > fl + 20) & (fl < 100)
    rgb2[dark] = filled[dark]
    rgb2[light] = filled[light]

    cleaned = np.dstack(
        [np.clip(rgb2, 0, 255), np.clip(soft, 0, 255)]
    ).astype(np.uint8)
    cut = Image.fromarray(cleaned, "RGBA")
    baked = Image.alpha_composite(
        Image.new("RGBA", cut.size, (255, 255, 255, 255)), cut
    ).convert("RGB")

    # Final edge polish on baked RGB
    arr = np.array(baked, dtype=np.float32)
    lum = arr.mean(2)
    bg = dilate(lum >= 252, 1)
    garment = ~bg
    edge_band = garment & dilate(bg, 2)
    interior = erode(garment, 3)
    if not interior.any():
        interior = erode(garment, 1)
    mean_c = arr[interior].mean(0) if interior.any() else arr[garment].mean(0)
    mean_lum = float(mean_c.mean())
    if mean_lum < 90:
        halo = edge_band & (lum > mean_lum + 25)
        for c in range(3):
            arr[:, :, c] = np.where(
                halo, 0.25 * arr[:, :, c] + 0.75 * mean_c[c], arr[:, :, c]
            )
    elif mean_lum > 170:
        fringe = edge_band & (lum + 18 < mean_lum)
        for c in range(3):
            arr[:, :, c] = np.where(
                fringe, np.minimum(255, 0.35 * arr[:, :, c] + 0.65 * 255), arr[:, :, c]
            )
    arr[bg] = 255
    out = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")
    if max(out.size) > 800:
        out = out.resize((800, 800), Image.Resampling.LANCZOS)

    for q in (85, 80, 75, 70, 65, 60, 55, 50):
        out.save(path, "WEBP", quality=q, method=6)
        if path.stat().st_size <= max_kb * 1024:
            print(f"rack {path.name}: q={q} {path.stat().st_size / 1024:.1f}KB")
            return
    print(f"rack {path.name}: {path.stat().st_size / 1024:.1f}KB (best effort)")


def flood_white(rgb: np.ndarray, tol: int = 12) -> np.ndarray:
    h, w = rgb.shape[:2]
    lum = rgb.mean(2)
    is_w = (lum >= 255 - tol) & ((rgb.max(2) - rgb.min(2)) <= 12)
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


def polish_pdp(path: Path) -> None:
    im = Image.open(path).convert("RGB")
    rgb = np.array(im, dtype=np.float32)
    lum = rgb.mean(2)
    bg = flood_white(rgb, tol=12)
    fringe = dilate(bg, 2) & (lum >= 225) & (lum < 254)
    rgb[fringe] = 255
    rgb[bg] = 255
    local_max = blur_channel(lum, 0)  # placeholder replaced below
    local_max = np.array(
        Image.fromarray(np.clip(lum, 0, 255).astype(np.uint8), "L").filter(
            ImageFilter.MaxFilter(5)
        ),
        dtype=np.float32,
    )
    ring = dilate(bg, 2) & ~bg & (lum < 220) & (local_max > 210)
    for c in range(3):
        rgb[:, :, c] = np.where(
            ring, np.minimum(255, rgb[:, :, c] * 0.4 + 255 * 0.6), rgb[:, :, c]
        )
    out = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB")
    out.save(path, "JPEG", quality=90, optimize=True, progressive=True)
    print(f"pdp {path.name}: {path.stat().st_size / 1024:.0f}KB")


def main() -> None:
    print("=== apparel rack cutouts ===")
    for path in sorted(RACK.glob("*.webp")):
        clean_and_bake_rack(path)
    print("=== apparel PDP polish ===")
    for name in PDP_LIVE:
        polish_pdp(PDP / name)
    print("done")


if __name__ == "__main__":
    main()
