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
  3) Writes cache-busted *-v5.webp rack assets + a matching PDP JPEG for white.
  4) Chokes the matte 1–2px and refeathers, recoloring the edge band to the
     interior garment color so black-source retints never leave a dark fringe.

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
    # (out_name, source_path, kind)
    # kind: tee | hoodie | tee-white | hoodie-white
    # White garments are retinted from the matching black source so the matte
    # never luminance-keys near-white fabric (that left only a 3% collar outline).
    ("tee-black-v5.webp", RACK / "tee-black.webp", "tee"),
    ("tee-white-v5.webp", RACK / "tee-black.webp", "tee-white"),
    ("tee-grey-v5.webp", RACK / "tee-grey-v2.webp", "tee"),
    ("hoodie-black-v5.webp", RACK / "hoodie-black-v2.webp", "hoodie"),
    ("hoodie-grey-v5.webp", RACK / "hoodie-grey.webp", "hoodie"),
    ("hoodie-white-v5.webp", RACK / "hoodie-black-v2.webp", "hoodie-white"),
]

PDP_WHITE_OUT = PDP / "hoodie-atelier-white-front-logo-v5.jpg"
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


def retint_black_to_white(
    rgb: np.ndarray,
    alpha: np.ndarray,
    *,
    garment: str = "hoodie",
) -> np.ndarray:
    """Same silhouette as black; white fabric + charcoal Voronyz dots."""
    out = rgb.astype(np.float32).copy()
    mask = alpha > 0.04
    lum = rgb.mean(2)
    sat = rgb.max(2) - rgb.min(2)
    # White chest logo on the black source (bright, low-sat) — restrict to the
    # upper-chest band so anti-aliased silhouette edges are never treated as logo
    # (that painted a charcoal outline around the whole garment).
    h, w = rgb.shape[:2]
    chest = np.zeros_like(mask)
    if garment == "tee":
        chest[int(h * 0.30) : int(h * 0.48), int(w * 0.36) : int(w * 0.64)] = True
        fold_keep = 0.55  # tees are flatter — whiter fill, softer fold
        lift = 14.0
    else:
        chest[int(h * 0.28) : int(h * 0.48), int(w * 0.35) : int(w * 0.65)] = True
        fold_keep = 0.72
        lift = 8.0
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
    fabric_rgb = 255.0 - (255.0 - inv) * fold_keep
    fabric_rgb = np.clip(fabric_rgb + lift, 0, 255)
    # Slightly cool-neutral white (avoid yellow cast).
    fabric_rgb[..., 0] = np.clip(fabric_rgb[..., 0] * 0.995, 0, 255)
    fabric_rgb[..., 2] = np.clip(fabric_rgb[..., 2] * 1.005, 0, 255)
    out[fabric] = fabric_rgb[fabric]
    # Leaked exterior stays soft white, never inverted to black.
    out[leaked_bg] = (248.0, 248.0, 248.0)

    # Charcoal logo dots — match current white garment branding weight.
    out[logo] = (22.0, 22.0, 22.0)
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


def decontaminate_edges(
    rgb: np.ndarray,
    alpha: np.ndarray,
    *,
    choke_px: int = 2,
    feather: float = 0.9,
    shrink_alpha: bool = False,
    dark_delta: float = 18.0,
) -> tuple[np.ndarray, np.ndarray]:
    """Recolor contaminated edge pixels to interior fabric; optionally choke alpha.

    Removes dark/light fringes left by anti-aliased source edges or black→white
    retints (e.g. charcoal outline on the white hoodie shoulder).

    When shrink_alpha is False (default for tees), RGB is cleaned but the matte
    extent is preserved — choking a white tee eats the sparse soft-alpha fabric.
    """
    hard = alpha >= 0.45
    if not hard.any():
        # Very sparse mattes (white tee): still scrub dark fringe vs local mean
        # of all covered pixels.
        cover = alpha > 0.04
        if not cover.any():
            return rgb, alpha
        rgb_f = rgb.astype(np.float32)
        mean = rgb_f[cover].mean(axis=0)
        lum = rgb_f.mean(2)
        dirty = cover & (lum < float(mean.mean()) - dark_delta)
        out = rgb_f.copy()
        out[dirty] = mean
        return np.clip(out, 0, 255), alpha

    # Interior sample: choke the hard matte so edge contamination is excluded.
    interior = erode(hard, max(1, choke_px))
    if not interior.any():
        interior = erode(hard, 1)
    if not interior.any():
        interior = hard

    cover = alpha > 0.04
    edge = cover & ~interior
    edge = dilate(edge, 1) & cover & ~interior

    rgb_f = rgb.astype(np.float32)
    a_int = interior.astype(np.float32)

    def local_mean(ch: np.ndarray) -> np.ndarray:
        weighted = ch * a_int
        num = blur_channel(weighted, 3.5)
        den = blur_channel(a_int * 255.0, 3.5) / 255.0
        den = np.maximum(den, 1e-4)
        return num / den

    local = np.stack([local_mean(rgb_f[:, :, c]) for c in range(3)], axis=2)
    local = np.clip(local, 0, 255)
    global_mean = rgb_f[interior].mean(axis=0)
    den = blur_channel(a_int * 255.0, 3.5) / 255.0
    use_local = den >= 0.05
    fill = np.where(use_local[..., None], local, global_mean)

    out = rgb_f.copy()
    # Always replace the edge band with clean interior fabric color.
    out[edge] = fill[edge]
    # Also scrub any remaining covered pixels that are much darker than local fill
    # (catches thin dark outlines that sat just inside the hard matte).
    lum = out.mean(2)
    fill_lum = fill.mean(2)
    dirty = cover & (lum < fill_lum - dark_delta)
    out[dirty] = fill[dirty]

    if not shrink_alpha:
        return np.clip(out, 0, 255), alpha

    # Choke + refeather alpha (white hoodie retint — kill residual dark fringe).
    choked = interior.astype(np.float32)
    soft = blur_channel(choked * 255.0, feather) / 255.0
    soft = np.maximum(soft, choked)
    soft = np.minimum(soft, np.maximum(alpha, choked))
    soft[soft < 0.02] = 0.0
    soft = np.where(cover | interior, soft, 0.0)
    return np.clip(out, 0, 255), soft


def cutout_from_rgb(rgb: np.ndarray, *, kind: str = "tee") -> np.ndarray:
    is_white_retint = kind in ("hoodie-white", "tee-white")
    alpha = soft_alpha(rgb, tol=12 if is_white_retint else 10)
    if is_white_retint:
        garment = "tee" if kind == "tee-white" else "hoodie"
        rgb = retint_black_to_white(rgb, alpha, garment=garment)
    else:
        rgb = rgb.astype(np.float32)
    # Black→white retints need an alpha choke to kill residual dark fringe.
    # Grey/black cutouts keep matte extent and only scrub fringe RGB.
    shrink = is_white_retint
    rgb, alpha = decontaminate_edges(
        rgb,
        alpha,
        choke_px=2 if kind == "hoodie-white" else 1,
        feather=0.85,
        shrink_alpha=shrink,
        dark_delta=14.0 if is_white_retint else 22.0,
    )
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
    white = retint_black_to_white(rgb, alpha, garment="hoodie")
    white, alpha = decontaminate_edges(
        white, alpha, choke_px=2, feather=0.85, shrink_alpha=True, dark_delta=14.0
    )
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
        rgba = cutout_from_rgb(rgb, kind=kind)
        save_rgba_webp(rgba, RACK / out_name)

    print("=== matching white hoodie PDP front ===")
    if PDP_BLACK_SRC.exists():
        bake_pdp_white_from_black()
    else:
        print(f"skip missing {PDP_BLACK_SRC}")
    print("done")


if __name__ == "__main__":
    main()
