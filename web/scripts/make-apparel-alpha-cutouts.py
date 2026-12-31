#!/usr/bin/env python3
"""Build transparent apparel rack WebPs + a shape-matched white hoodie.

Homepage apparel sits on the architectural grid; opaque #FFFFFF RGB WebPs plus
.handrail-garment--light drop-shadows render as visible white rectangles around
grey/white garments. This script:

  1) Flood-fill mattes each rack source so exterior white becomes alpha
     (never luminance-keys interior fabric — white tees/hoodies stay intact).
  2) Retints the black hoodie cutout into a realistic white heavyweight fleece
     with the same silhouette / pose / framing / crop, flipping the white chest
     logo to charcoal so it matches the live white hoodie branding.
  3) Writes cache-busted *-v3.webp rack assets + a matching PDP JPEG for white.

Usage (from web/):
  python3 scripts/make-apparel-alpha-cutouts.py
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

# Existing intact sources → new cache-busted transparent rack names.
RACK_JOBS: list[tuple[str, Path, str]] = [
    # (out_name, source_path, kind)  kind: tee|hoodie|hoodie-white
    ("tee-black-v4.webp", RACK / "tee-black.webp", "tee"),
    ("tee-white-v4.webp", RACK / "tee-white-v2.webp", "tee"),
    ("tee-grey-v4.webp", RACK / "tee-grey-v2.webp", "tee"),
    ("hoodie-black-v4.webp", RACK / "hoodie-black-v2.webp", "hoodie"),
    ("hoodie-grey-v4.webp", RACK / "hoodie-grey.webp", "hoodie"),
    # White hoodie is derived from the black cutout (exact same shape).
    ("hoodie-white-v4.webp", RACK / "hoodie-black-v2.webp", "hoodie-white"),
]

PDP_WHITE_OUT = PDP / "hoodie-atelier-white-front-logo-v4.jpg"
PDP_BLACK_SRC = PDP / "hoodie-atelier-black-front-logo.jpg"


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


def flood_white(rgb: np.ndarray, tol: int = 10) -> np.ndarray:
    """Exterior-only white background. Never keys interior light fabric."""
    h, w = rgb.shape[:2]
    lum = rgb.mean(2)
    sat = rgb.max(2) - rgb.min(2)
    is_w = (lum >= 255 - tol) & (sat <= 14)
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


def soft_alpha(rgb: np.ndarray, tol: int = 10) -> np.ndarray:
    bg = flood_white(rgb, tol=tol)
    garment = ~bg
    closed = erode(dilate(garment, 2), 2) | garment
    soft = blur_channel(closed.astype(np.float32) * 255, 0.75)
    soft[soft < 4] = 0
    return soft / 255.0


def retint_black_hoodie_to_white(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Same silhouette as black; realistic white fleece + charcoal Voronyz dots."""
    out = rgb.astype(np.float32).copy()
    mask = alpha > 0.04
    lum = rgb.mean(2)
    sat = rgb.max(2) - rgb.min(2)
    # White chest logo on the black hoodie (bright, low-sat) — restrict to the
    # upper-chest band so anti-aliased silhouette edges are never treated as logo
    # (that painted a charcoal outline around the whole garment).
    h, w = rgb.shape[:2]
    chest = np.zeros_like(mask)
    chest[int(h * 0.28) : int(h * 0.48), int(w * 0.35) : int(w * 0.65)] = True
    logo = mask & chest & (lum >= 200) & (sat <= 40)
    # Expand logo slightly so fringe inverts cleanly into the dot, not fabric.
    logo = dilate(logo, 1) & mask & chest
    # Morphological close can leak a few exterior white pixels into the mask.
    # Inverting those would paint a black outline — only retint true dark fabric.
    originally_dark = lum < 210
    fabric = mask & ~logo & originally_dark
    leaked_bg = mask & ~logo & ~originally_dark

    # Invert fabric shading: deep black → soft white, folds stay grey.
    inv = 255.0 - rgb.astype(np.float32)
    # Keep stronger fold contrast so the white hoodie still reads as heavyweight
    # fleece (over-whitening made it look like a flat 2D fill on the white stage).
    fabric_rgb = 255.0 - (255.0 - inv) * 0.72
    # Bias midtones up slightly without erasing sleeve/pocket shading.
    fabric_rgb = np.clip(fabric_rgb + 8.0, 0, 255)
    # Slightly cool-neutral white (avoid yellow cast).
    fabric_rgb[..., 0] = np.clip(fabric_rgb[..., 0] * 0.995, 0, 255)
    fabric_rgb[..., 2] = np.clip(fabric_rgb[..., 2] * 1.005, 0, 255)
    out[fabric] = fabric_rgb[fabric]
    # Leaked exterior stays soft white fleece, never inverted to black.
    out[leaked_bg] = (248.0, 248.0, 248.0)

    # Charcoal logo dots — match current white hoodie branding weight.
    out[logo] = (22.0, 22.0, 22.0)
    # Soft logo edge: blend 1px fringe toward fabric using alpha of logo dilate.
    fringe = dilate(logo, 1) & ~logo & fabric
    if fringe.any():
        out[fringe] = out[fringe] * 0.55 + np.array([22.0, 22.0, 22.0]) * 0.45
    return np.clip(out, 0, 255)


def save_rgba_webp(rgba: np.ndarray, path: Path, max_kb: int = 58) -> None:
    im = Image.fromarray(rgba, "RGBA")
    for q in (90, 85, 80, 75, 70, 65, 60, 55, 50, 45):
        im.save(path, "WEBP", quality=q, method=6)
        kb = path.stat().st_size / 1024
        if path.stat().st_size <= max_kb * 1024:
            print(f"  {path.name}: q={q} {kb:.1f}KB")
            return
    print(f"  {path.name}: {path.stat().st_size / 1024:.1f}KB (best effort)")


def cutout_from_rgb(rgb: np.ndarray, *, white_hoodie: bool = False) -> np.ndarray:
    alpha = soft_alpha(rgb, tol=12 if white_hoodie else 10)
    if white_hoodie:
        rgb = retint_black_hoodie_to_white(rgb, alpha)
    else:
        rgb = rgb.astype(np.float32)
    # Keep fabric RGB in the soft fringe — zeroing toward black created a dark
    # halo around white garments when composited on the white studio.
    rgb = np.clip(rgb, 0, 255)
    rgb[alpha < 0.02] = 0
    rgba = np.dstack(
        [rgb.astype(np.uint8), np.clip(alpha * 255, 0, 255).astype(np.uint8)]
    )
    return rgba


def bake_pdp_white_from_black() -> None:
    """PDP front on studio white — same silhouette as black, white fleece + dark logo."""
    src = Image.open(PDP_BLACK_SRC).convert("RGB")
    rgb = np.array(src, dtype=np.float32)
    alpha = soft_alpha(rgb, tol=10)
    white = retint_black_hoodie_to_white(rgb, alpha)
    # Composite onto pure studio white for PDP JPEG.
    a = alpha[..., None]
    baked = white * a + 255.0 * (1.0 - a)
    out = Image.fromarray(np.clip(baked, 0, 255).astype(np.uint8), "RGB")
    out.save(PDP_WHITE_OUT, "JPEG", quality=92, optimize=True)
    print(f"  {PDP_WHITE_OUT.name}: {PDP_WHITE_OUT.stat().st_size / 1024:.1f}KB")


def main() -> None:
    RACK.mkdir(parents=True, exist_ok=True)
    print("=== transparent apparel rack cutouts ===")
    for out_name, src, kind in RACK_JOBS:
        if not src.exists():
            print(f"skip missing {src}")
            continue
        rgb = np.array(Image.open(src).convert("RGB"), dtype=np.float32)
        rgba = cutout_from_rgb(rgb, white_hoodie=(kind == "hoodie-white"))
        save_rgba_webp(rgba, RACK / out_name)

    print("=== matching white hoodie PDP front ===")
    if PDP_BLACK_SRC.exists():
        bake_pdp_white_from_black()
    else:
        print(f"skip missing {PDP_BLACK_SRC}")
    print("done")


if __name__ == "__main__":
    main()
