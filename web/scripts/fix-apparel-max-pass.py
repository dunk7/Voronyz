#!/usr/bin/env python3
"""Max Apparel pass — pad hoodie tops + upgrade white tee cutouts.

1) Pad hoodie PDP fronts so hood peaks have ~9% breathing room (no top clip).
2) Rematte white tee PDP: remove grey halo, strengthen subtle fabric contour
   so white-on-white reads cleanly, keep natural curved collar.
3) Rebuild lightweight rack WebPs from the fixed PDPs (consistent framing).

Usage (from web/):
  python3 scripts/fix-apparel-max-pass.py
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

HOODIE_FRONTS = [
    "hoodie-atelier-black-front-logo.jpg",
    "hoodie-atelier-grey-front-logo.jpg",
    "hoodie-atelier-white-front-logo.jpg",
]

RACK_FROM_PDP = {
    "tee-white-v2.webp": "shirt-front-white-v4.jpg",
    "tee-black.webp": "shirt-front-v3.jpg",
    "tee-grey-v2.webp": "shirt-front-grey-v5.jpg",
    "hoodie-white.webp": "hoodie-atelier-white-front-logo.jpg",
    "hoodie-black-v2.webp": "hoodie-atelier-black-front-logo.jpg",
    "hoodie-grey.webp": "hoodie-atelier-grey-front-logo.jpg",
}

TARGET_TOP_FRAC = 0.09  # ~9% breathing room above hood/collar
TARGET_SIDE_FRAC = 0.10
TARGET_BOT_FRAC = 0.07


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
    is_w = (lum >= 255 - tol) & (sat <= 12)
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


def garment_bbox(rgb: np.ndarray, white_tol: int = 8) -> tuple[int, int, int, int]:
    bg = flood_white(rgb, tol=white_tol)
    garment = ~bg
    ys, xs = np.where(garment)
    if len(ys) == 0:
        h, w = rgb.shape[:2]
        return 0, 0, w - 1, h - 1
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def reframed_canvas(
    rgb: np.ndarray,
    *,
    top_frac: float = TARGET_TOP_FRAC,
    side_frac: float = TARGET_SIDE_FRAC,
    bot_frac: float = TARGET_BOT_FRAC,
    size: int | None = None,
) -> np.ndarray:
    """Place garment on a white square with consistent breathing room."""
    h, w = rgb.shape[:2]
    out_size = size or max(h, w)
    x0, y0, x1, y1 = garment_bbox(rgb)
    crop = rgb[y0 : y1 + 1, x0 : x1 + 1].copy()
    gh, gw = crop.shape[:2]

    # Fit garment into the inner box leaving requested margins.
    inner_w = out_size * (1.0 - 2.0 * side_frac)
    inner_h = out_size * (1.0 - top_frac - bot_frac)
    scale = min(inner_w / gw, inner_h / gh)
    nw = max(1, int(round(gw * scale)))
    nh = max(1, int(round(gh * scale)))
    resized = np.array(
        Image.fromarray(np.clip(crop, 0, 255).astype(np.uint8), "RGB").resize(
            (nw, nh), Image.Resampling.LANCZOS
        ),
        dtype=np.float32,
    )

    canvas = np.full((out_size, out_size, 3), 255.0, dtype=np.float32)
    left = int(round((out_size - nw) / 2))
    top = int(round(out_size * top_frac))
    # If garment is shorter than inner box, keep top margin exact (hoods need it).
    canvas[top : top + nh, left : left + nw] = resized
    return canvas


def pad_hoodie_pdp(path: Path) -> None:
    im = Image.open(path).convert("RGB")
    rgb = np.array(im, dtype=np.float32)
    x0, y0, x1, y1 = garment_bbox(rgb)
    h = rgb.shape[0]
    top_frac = y0 / h
    if top_frac >= TARGET_TOP_FRAC - 0.005:
        print(f"hoodie ok {path.name}: top={top_frac*100:.1f}%")
        # Still normalize framing for consistency across colorways.
    out = reframed_canvas(rgb, size=max(rgb.shape[0], rgb.shape[1], 1080))
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB").save(
        path, "JPEG", quality=92, optimize=True
    )
    _, y0n, _, _ = garment_bbox(out)
    print(
        f"hoodie padded {path.name}: top {top_frac*100:.1f}% → {100*y0n/out.shape[0]:.1f}%"
    )


def upgrade_white_tee(path: Path) -> None:
    """Clean halo + smooth contour so white tee reads on white studio.

    Uses blurred proximity fields (not hard edge masks) so folds stay smooth
    without posterized/speckle artifacts from over-amplified local contrast.
    """
    im = Image.open(path).convert("RGB")
    rgb = np.array(im, dtype=np.float32)
    bg = flood_white(rgb, tol=10)
    garment = ~bg
    closed = erode(dilate(garment, 2), 1) | garment

    soft = blur_channel(closed.astype(np.float32) * 255, 0.8)
    soft[soft < 3] = 0
    alpha = soft / 255.0

    mask_f = garment.astype(np.float32)
    edge_prox = (1.0 - blur_channel(mask_f * 255, 6.0) / 255.0) * mask_f
    lum = rgb.mean(2)
    fold = np.clip((245.0 - lum) / 40.0, 0, 1) * mask_f
    shade = blur_channel(edge_prox * 16.0 + fold * 10.0, 1.2)
    adjusted = rgb.copy()
    for c in range(3):
        adjusted[:, :, c] = np.clip(adjusted[:, :, c] - shade, 0, 255)

    baked = adjusted * alpha[:, :, None] + 255.0 * (1.0 - alpha[:, :, None])
    baked[soft < 3] = 255

    framed = reframed_canvas(
        baked,
        top_frac=0.095,
        side_frac=0.11,
        bot_frac=0.08,
        size=max(baked.shape[0], baked.shape[1]),
    )
    Image.fromarray(np.clip(framed, 0, 255).astype(np.uint8), "RGB").save(
        path, "JPEG", quality=95, optimize=True, subsampling=0
    )
    print(f"white tee upgraded {path.name}")


def bake_rack_from_pdp(pdp_path: Path, out_path: Path, max_kb: int = 58) -> None:
    im = Image.open(pdp_path).convert("RGB")
    rgb = np.array(im, dtype=np.float32)
    # Normalize framing before resize so hoodies/tees share scale on the rack.
    framed = reframed_canvas(
        rgb,
        top_frac=0.10 if "hoodie" in pdp_path.name else 0.095,
        side_frac=0.12 if "hoodie" in pdp_path.name else 0.11,
        bot_frac=0.08,
        size=800,
    )
    bg = flood_white(framed, tol=8)
    garment = ~bg
    closed = erode(dilate(garment, 2), 2) | garment
    soft = blur_channel(closed.astype(np.float32) * 255, 0.7)
    soft[soft < 5] = 0
    alpha = soft / 255.0
    baked = framed * alpha[:, :, None] + 255.0 * (1.0 - alpha[:, :, None])
    baked[soft < 5] = 255

    # White garments: tiny contour so they don't vanish on white stage.
    if "white" in out_path.name:
        lum = baked.mean(2)
        edge = dilate(closed, 2) & ~erode(closed, 1)
        edge_soft = blur_channel(edge.astype(np.float32) * 255, 0.9) / 255.0
        shade = edge_soft * 12.0
        for c in range(3):
            baked[:, :, c] = np.clip(baked[:, :, c] - shade, 0, 255)
        baked = baked * alpha[:, :, None] + 255.0 * (1.0 - alpha[:, :, None])
        baked[soft < 5] = 255
        _ = lum  # silence unused in some linters

    out = Image.fromarray(np.clip(baked, 0, 255).astype(np.uint8), "RGB")
    for q in (90, 85, 80, 75, 70, 65, 60, 55, 50):
        out.save(out_path, "WEBP", quality=q, method=6)
        if out_path.stat().st_size <= max_kb * 1024:
            print(f"rack {out_path.name}: q={q} {out_path.stat().st_size / 1024:.1f}KB")
            return
    print(f"rack {out_path.name}: {out_path.stat().st_size / 1024:.1f}KB (best effort)")


def main() -> None:
    print("=== pad hoodie PDP tops ===")
    for name in HOODIE_FRONTS:
        path = PDP / name
        if path.exists():
            pad_hoodie_pdp(path)
        else:
            print(f"skip missing {name}")

    print("=== upgrade white tee PDP ===")
    white = PDP / "shirt-front-white-v4.jpg"
    if white.exists():
        upgrade_white_tee(white)
    else:
        print("skip missing shirt-front-white-v4.jpg")

    # Also normalize black/grey tee framing so rack scale matches.
    print("=== normalize black/grey tee framing ===")
    for name in ("shirt-front-v3.jpg", "shirt-front-grey-v5.jpg"):
        path = PDP / name
        if not path.exists():
            continue
        rgb = np.array(Image.open(path).convert("RGB"), dtype=np.float32)
        framed = reframed_canvas(
            rgb, top_frac=0.095, side_frac=0.11, bot_frac=0.08, size=max(rgb.shape[:2])
        )
        Image.fromarray(np.clip(framed, 0, 255).astype(np.uint8), "RGB").save(
            path, "JPEG", quality=92, optimize=True
        )
        print(f"normalized {name}")

    print("=== rebuild rack WebPs ===")
    for rack_name, pdp_name in RACK_FROM_PDP.items():
        pdp_path = PDP / pdp_name
        out_path = RACK / rack_name
        if not pdp_path.exists():
            print(f"skip missing {pdp_name}")
            continue
        bake_rack_from_pdp(pdp_path, out_path)
    print("done")


if __name__ == "__main__":
    main()
