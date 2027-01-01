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
  3) Writes cache-busted *-v5.webp rack assets + a matching PDP JPEG for white
     hoodie; white tee rack is tee-white-v6.webp (white RGB + grey alpha).
  4) Chokes the matte 1–2px and refeathers, recoloring the edge band to the
     interior garment color so black-source retints never leave a dark fringe.
  5) White tee PDP JPEGs are enhanced from the existing white studio shots
     (folds + soft contact shadow) — never rematted from black/grey.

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
# White tee is baked separately (see bake_white_tee_rack) — black→white retint
# blew folds flat and ate the chest logo (live tee-white-v5.webp).
RACK_JOBS: list[tuple[str, Path, str]] = [
    # (out_name, source_path, kind)
    # kind: tee | hoodie | hoodie-white
    ("tee-black-v5.webp", RACK / "tee-black.webp", "tee"),
    ("tee-grey-v5.webp", RACK / "tee-grey-v2.webp", "tee"),
    ("hoodie-black-v5.webp", RACK / "hoodie-black-v2.webp", "hoodie"),
    ("hoodie-grey-v5.webp", RACK / "hoodie-grey.webp", "hoodie"),
    ("hoodie-white-v5.webp", RACK / "hoodie-black-v2.webp", "hoodie-white"),
]

PDP_WHITE_OUT = PDP / "hoodie-atelier-white-front-logo-v5.jpg"
PDP_BLACK_SRC = PDP / "hoodie-atelier-black-front-logo.jpg"
PDP_TEE_WHITE_FRONT = PDP / "shirt-front-white-v5.jpg"
PDP_TEE_WHITE_BACK = PDP / "shirt-back-white-voronyz-v3.jpg"
PDP_TEE_WHITE_FRONT_SRC = PDP / "shirt-front-white-v4.jpg"
PDP_TEE_WHITE_BACK_SRC = PDP / "shirt-back-white-voronyz-v2.jpg"
RACK_TEE_WHITE_RGB = RACK / "tee-white.webp"
RACK_TEE_GREY_ALPHA = RACK / "tee-grey-v5.webp"
RACK_TEE_WHITE_OUT = RACK / "tee-white-v6.webp"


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
        # Front dots + back VORONYZ wordmark both sit in the upper torso.
        chest[int(h * 0.18) : int(h * 0.55), int(w * 0.18) : int(w * 0.82)] = True
        # Keep enough fold contrast so white tees read on white/light stages
        # (v5 fold_keep=0.55 + lift=14 blew fabric to ~253 and erased the logo).
        fold_keep = 0.78
        lift = 4.0
    else:
        chest[int(h * 0.28) : int(h * 0.48), int(w * 0.35) : int(w * 0.65)] = True
        fold_keep = 0.72
        lift = 8.0
    # Bright low-sat print on the black source (chest dots or back wordmark).
    logo = mask & chest & (lum >= 185) & (sat <= 48)
    # Expand logo slightly so fringe inverts cleanly into the print, not fabric.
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

    # Charcoal print — match current white garment branding weight.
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
    # Scrub dark fringe ONLY in the edge band — never the full cover mask.
    # Full-cover dirty scrub wiped charcoal Voronyz logos on white retints
    # (white tee v5 ended with ~23 dark pixels and a paper-flat silhouette).
    lum = out.mean(2)
    fill_lum = fill.mean(2)
    dirty = edge & (lum < fill_lum - dark_delta)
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


def scrub_outer_dark_fringe(
    rgb: np.ndarray,
    alpha: np.ndarray,
    *,
    ring_px: int = 4,
    dark_delta: float = 10.0,
) -> np.ndarray:
    """Force the outer alpha ring to interior fabric color (kills black→white fringe)."""
    cover = alpha > 0.04
    if not cover.any():
        return rgb
    hard = alpha >= 0.45
    interior = erode(hard, max(2, ring_px)) if hard.any() else erode(cover, ring_px)
    if not interior.any():
        interior = erode(cover, 1)
    if not interior.any():
        return rgb
    ring = cover & ~interior
    if not ring.any():
        return rgb
    rgb_f = rgb.astype(np.float32)
    mean = rgb_f[interior].mean(axis=0)
    lum = rgb_f.mean(2)
    dirty = ring & (lum < float(mean.mean()) - dark_delta)
    # Always recolor the whole outer ring toward interior — fringe is never wanted.
    out = rgb_f.copy()
    out[ring] = mean
    out[dirty] = mean
    return np.clip(out, 0, 255)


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
        choke_px=3 if kind == "tee-white" else (2 if kind == "hoodie-white" else 1),
        feather=0.85,
        shrink_alpha=shrink,
        dark_delta=10.0 if is_white_retint else 22.0,
    )
    if is_white_retint:
        rgb = scrub_outer_dark_fringe(
            rgb,
            alpha,
            ring_px=5 if kind == "tee-white" else 3,
            dark_delta=8.0,
        )
    rgb = np.clip(rgb, 0, 255)
    rgb[alpha < 0.02] = 0
    rgba = np.dstack(
        [rgb.astype(np.uint8), np.clip(alpha * 255, 0, 255).astype(np.uint8)]
    )
    return rgba


def bake_pdp_white_from_black(
    src_path: Path,
    out_path: Path,
    *,
    garment: str,
) -> None:
    """PDP shot on studio white — same silhouette as black, white fabric + dark print."""
    src = Image.open(src_path).convert("RGB")
    rgb = np.array(src, dtype=np.float32)
    alpha = soft_alpha(rgb, tol=10)
    white = retint_black_to_white(rgb, alpha, garment=garment)
    white, alpha = decontaminate_edges(
        white,
        alpha,
        choke_px=3 if garment == "tee" else 2,
        feather=0.85,
        shrink_alpha=True,
        dark_delta=10.0,
    )
    white = scrub_outer_dark_fringe(
        white,
        alpha,
        ring_px=6 if garment == "tee" else 3,
        dark_delta=8.0,
    )
    # Composite onto pure studio white for PDP JPEG.
    a = alpha[..., None]
    baked = white * a + 255.0 * (1.0 - a)
    out = Image.fromarray(np.clip(baked, 0, 255).astype(np.uint8), "RGB")
    out.save(out_path, "JPEG", quality=92, optimize=True)
    print(f"  {out_path.name}: {out_path.stat().st_size / 1024:.1f}KB")


def _bbox(mask: np.ndarray) -> tuple[int, int, int, int]:
    ys, xs = np.where(mask)
    return int(ys.min()), int(ys.max()), int(xs.min()), int(xs.max())


def bake_white_tee_rack() -> None:
    """Transparent rack cutout: historical white RGB plate + grey tee alpha.

    Live tee-white-v5.webp was a black→white retint that paper-flatted the fabric
    and erased 2 of 3 chest logo dots. The original tee-white.webp keeps the solid
    charcoal mark and collar shading; we just steal the grey tee's clean alpha so
    the homepage no longer shows a white rectangle plate.
    """
    if not RACK_TEE_WHITE_RGB.exists() or not RACK_TEE_GREY_ALPHA.exists():
        print("skip white tee rack — missing source")
        return
    src = np.array(Image.open(RACK_TEE_WHITE_RGB).convert("RGB"), dtype=np.float32)
    grey = np.array(Image.open(RACK_TEE_GREY_ALPHA).convert("RGBA"))
    alpha = grey[:, :, 3].astype(np.float32) / 255.0
    h, w = alpha.shape

    lum = src.mean(2)
    sat = src.max(2) - src.min(2)
    is_w = (lum >= 254) & (sat <= 4)
    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for y, x in [(0, 0), (0, w - 1), (h - 1, 0), (h - 1, w - 1)]:
        if is_w[y, x]:
            visited[y, x] = True
            q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_w[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))
    garment = ~visited
    gy0, gy1, gx0, gx1 = _bbox(alpha > 0.05)
    wy0, wy1, wx0, wx1 = _bbox(garment)
    crop = Image.fromarray(src.astype(np.uint8)).crop((wx0, wy0, wx1 + 1, wy1 + 1))
    crop = crop.resize((gx1 - gx0 + 1, gy1 - gy0 + 1), Image.Resampling.LANCZOS)
    canvas = np.full((h, w, 3), 255.0, dtype=np.float32)
    canvas[gy0 : gy1 + 1, gx0 : gx1 + 1] = np.array(crop, dtype=np.float32)

    cover = alpha > 0.04
    logo = cover & (canvas.mean(2) < 80)
    fabric = cover & ~logo
    x = np.clip(canvas.mean(2) / 255.0, 0, 1)
    y = np.clip(x - 0.06 * np.sin(np.pi * x) * (1 - x), 0, 1)
    target = y * 255.0
    out = canvas.copy()
    for c in range(3):
        out[:, :, c] = np.where(fabric, out[:, :, c] * 0.55 + target * 0.45, out[:, :, c])
    out[logo] = canvas[logo]

    hard = alpha >= 0.45
    interior = erode(hard, 4)
    ring = cover & ~interior & ~logo
    sample = interior & ~logo & (out.mean(2) > 180)
    mean = out[sample].mean(0) if sample.any() else np.array([242.0, 242.0, 242.0])
    out[ring] = mean
    out[alpha < 0.02] = 0
    rgba = np.dstack(
        [np.clip(out, 0, 255).astype(np.uint8), np.clip(alpha * 255, 0, 255).astype(np.uint8)]
    )
    save_rgba_webp(rgba, RACK_TEE_WHITE_OUT)


def bake_white_tee_pdp(src_path: Path, out_path: Path) -> None:
    """Enhance existing white PDP JPEGs — deepen folds + soft contact shadow.

    Do not rematte/retint from black or grey: those paths either ate the logo or
    introduced heather noise. Source photos already have the correct mark.
    """
    if not src_path.exists():
        print(f"skip missing {src_path}")
        return
    im = Image.open(src_path).convert("RGB")
    rgb = np.array(im, dtype=np.float32)
    h, w = rgb.shape[:2]
    lum = rgb.mean(2)
    sat = rgb.max(2) - rgb.min(2)
    is_w = (lum >= 253) & (sat <= 6)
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
    garment = dilate(~visited, 1)
    logo = garment & (lum < 80)
    fabric = garment & ~logo
    x = np.clip(lum / 255.0, 0, 1)
    y = np.clip(x - 0.05 * np.sin(np.pi * x) * (1 - x), 0, 1)
    target = y * 255.0
    out = rgb.copy()
    for c in range(3):
        out[:, :, c] = np.where(fabric, out[:, :, c] * 0.65 + target * 0.35, out[:, :, c])

    hard = erode(garment, 2).astype(np.float32)
    sh = Image.fromarray((hard * 255).astype(np.uint8), "L").filter(
        ImageFilter.GaussianBlur(14)
    )
    sh_arr = np.array(sh, dtype=np.float32) / 255.0
    shifted = np.zeros_like(sh_arr)
    shifted[5:, :] = sh_arr[:-5, :]
    bg = ~garment
    shadow = np.clip(shifted * bg.astype(np.float32), 0, 1) * 0.14
    edge_soft = blur_channel(garment.astype(np.float32) * 255, 2.5) / 255.0
    edge_hard = blur_channel(garment.astype(np.float32) * 255, 0.6) / 255.0
    ring = np.clip(edge_soft - edge_hard, 0, 1) * bg.astype(np.float32)
    shadow = np.maximum(shadow, ring * 0.11)
    out = out * (1.0 - shadow[..., None])
    out[bg & (shadow < 0.008)] = 255.0
    result = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")
    result.save(out_path, "JPEG", quality=93, optimize=True)
    print(f"  {out_path.name}: {out_path.stat().st_size / 1024:.1f}KB")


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

    print("=== white tee rack (white RGB + grey alpha) ===")
    bake_white_tee_rack()

    print("=== matching white hoodie PDP front ===")
    if PDP_BLACK_SRC.exists():
        bake_pdp_white_from_black(PDP_BLACK_SRC, PDP_WHITE_OUT, garment="hoodie")
    else:
        print(f"skip missing {PDP_BLACK_SRC}")

    print("=== white tee PDP front + back (enhance existing) ===")
    bake_white_tee_pdp(PDP_TEE_WHITE_FRONT_SRC, PDP_TEE_WHITE_FRONT)
    bake_white_tee_pdp(PDP_TEE_WHITE_BACK_SRC, PDP_TEE_WHITE_BACK)
    print("done")


if __name__ == "__main__":
    main()
