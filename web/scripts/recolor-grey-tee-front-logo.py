#!/usr/bin/env python3
"""Recolor the grey Heavyweight Tee front chest mark from white ink to black.

Matches the black ink sampled from shirt-back-grey-voronyz.jpg. Only the
four-dot geometric chest logo is touched; shirt fabric and background stay
unchanged. Writes shirt-front-grey-v5.jpg and optionally rebuilds the rack
WebP cutout.

Usage (from web/):
  python3 scripts/recolor-grey-tee-front-logo.py
"""

from __future__ import annotations

from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
PDP = PUBLIC / "products" / "apparel"
RACK = PUBLIC / "images" / "showroom" / "apparel"

SRC = PDP / "shirt-front-grey-v4.jpg"
BACK = PDP / "shirt-back-grey-voronyz.jpg"
OUT_PDP = PDP / "shirt-front-grey-v5.jpg"
OUT_RACK = RACK / "tee-grey-v2.webp"


def blur2d(arr: np.ndarray, radius: float) -> np.ndarray:
    return np.array(
        Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "L").filter(
            ImageFilter.GaussianBlur(radius)
        ),
        dtype=np.float32,
    )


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


def flood_white(rgb: np.ndarray, tol: int = 8) -> np.ndarray:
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


def sample_back_ink(back: np.ndarray) -> np.ndarray:
    h, w = back.shape[:2]
    region = back[int(h * 0.18) : int(h * 0.32), int(w * 0.15) : int(w * 0.85)]
    ink = region[region.mean(2) < 35]
    return np.median(ink, axis=0).astype(np.float32)


def recolor_front(front: np.ndarray, target_ink: np.ndarray) -> np.ndarray:
    fh, fw = front.shape[:2]
    fy0, fy1 = int(fh * 0.20), int(fh * 0.45)
    fx0, fx1 = int(fw * 0.35), int(fw * 0.65)

    out = front.copy()
    crop = front[fy0:fy1, fx0:fx1]
    lum = crop.mean(2)

    hard = lum > 185
    soft = lum > 155
    hard_l = Image.fromarray((hard.astype(np.uint8) * 255), "L")
    core = np.array(hard_l.filter(ImageFilter.MaxFilter(3)), dtype=np.float32) / 255.0
    soft_l = Image.fromarray((soft.astype(np.uint8) * 255), "L")
    _ = soft_l  # soft threshold retained for coverage via excess luminance
    roi = (
        np.array(
            hard_l.filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(1.2)),
            dtype=np.float32,
        )
        / 255.0
    )

    hard_dil = np.array(hard_l.filter(ImageFilter.MaxFilter(9))) > 127
    weight = (~hard_dil).astype(np.float32)
    wblur = np.maximum(blur2d(weight * 255.0, 10) / 255.0, 1e-3)
    fabric_rgb = np.zeros_like(crop)
    for c in range(3):
        fabric_rgb[:, :, c] = blur2d(crop[:, :, c] * weight, 10) / wblur
    fabric_lum = fabric_rgb.mean(2)

    excess = (lum - fabric_lum) / 100.0
    coverage = np.clip(excess * 1.15, 0, 1)
    alpha = np.clip(coverage * roi, 0, 1)
    alpha = np.maximum(alpha, core * 0.98 * roi)

    shading = fabric_lum / (np.median(fabric_lum[~hard_dil]) + 1e-3)
    shading = np.clip(0.92 + 0.08 * shading, 0.90, 1.08)
    ink_rgb = target_ink.reshape(1, 1, 3) * shading[:, :, None]
    ink_rgb = np.clip(ink_rgb + (crop - fabric_rgb) * 0.08, 0, 80)

    a = alpha[:, :, None]
    out[fy0:fy1, fx0:fx1] = crop * (1.0 - a) + ink_rgb * a
    return out


def bake_rack(pdp_path: Path, out_path: Path, max_kb: int = 58) -> None:
    im = Image.open(pdp_path).convert("RGB").resize((800, 800), Image.Resampling.LANCZOS)
    rgb = np.array(im, dtype=np.float32)
    garment = ~flood_white(rgb, tol=8)
    closed = erode(dilate(garment, 2), 2) | garment
    soft = blur2d(closed.astype(np.float32) * 255, 0.7)
    soft[soft < 5] = 0
    alpha = soft / 255.0
    baked = rgb * alpha[:, :, None] + 255.0 * (1.0 - alpha[:, :, None])
    baked[soft < 5] = 255
    out = Image.fromarray(np.clip(baked, 0, 255).astype(np.uint8), "RGB")
    for q in (90, 85, 80, 75, 70, 65, 60, 55, 50):
        out.save(out_path, "WEBP", quality=q, method=6)
        if out_path.stat().st_size <= max_kb * 1024:
            print(f"rack {out_path.name}: q={q} {out_path.stat().st_size / 1024:.1f}KB")
            return
    print(f"rack {out_path.name}: {out_path.stat().st_size / 1024:.1f}KB (best effort)")


def main() -> None:
    if not SRC.exists() or not BACK.exists():
        raise SystemExit(f"missing source assets: {SRC.name} / {BACK.name}")

    front = np.array(Image.open(SRC).convert("RGB"), dtype=np.float32)
    back = np.array(Image.open(BACK).convert("RGB"), dtype=np.float32)
    target = sample_back_ink(back)
    print(f"target back ink RGB: {target}")

    recolored = recolor_front(front, target)
    diff = np.abs(recolored - front).sum(2)
    changed = int((diff > 2).sum())
    print(f"recolored pixels: {changed}")

    Image.fromarray(np.clip(recolored, 0, 255).astype(np.uint8), "RGB").save(
        OUT_PDP, quality=93, optimize=True
    )
    print(f"wrote {OUT_PDP.relative_to(ROOT)} ({OUT_PDP.stat().st_size / 1024:.1f}KB)")

    bake_rack(OUT_PDP, OUT_RACK)
    print("done")


if __name__ == "__main__":
    main()
