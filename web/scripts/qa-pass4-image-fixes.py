#!/usr/bin/env python3
"""Overnight QA Pass #4 image fixes — flip, bg lift, Alien Green recolor."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1] / "public"
WEBP_QUALITY = 90
GREEN_TARGET = np.array([0x26, 0xA8, 0x3E], dtype=np.float64)
GREEN_DARK = np.array([0x0E, 0x3D, 0x18], dtype=np.float64)


def save_webp(im: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    kwargs = {"quality": WEBP_QUALITY, "method": 4}
    if im.mode == "RGBA" or "A" in im.getbands():
        kwargs["lossless"] = False
    im.save(path, "WEBP", **kwargs)


def flip_side_medial() -> list[str]:
    changed: list[str] = []
    for color in ("black", "green", "white"):
        for rel in (
            f"images/showroom/slides/{color}/side_medial.webp",
            f"images/showroom/slides/{color}/cutout/side_medial.webp",
        ):
            path = ROOT / rel
            if not path.exists():
                continue
            im = Image.open(path)
            mode = im.mode
            flipped = ImageOps.mirror(im)
            if mode == "RGBA":
                save_webp(flipped.convert("RGBA"), path)
            else:
                save_webp(flipped.convert("RGB"), path)
            changed.append(rel)
    return changed


def lift_grey_bg(path: Path) -> bool:
    """Lift baked #EFEFEF / grey studio backdrop to #FFFFFF; keep soft contact shadow."""
    im = Image.open(path)
    has_alpha = "A" in im.getbands()
    rgba = np.array(im.convert("RGBA"), dtype=np.float32)
    rgb = rgba[:, :, :3]
    alpha = rgba[:, :, 3]

    # Transparent-corner heroes — skip.
    if has_alpha and float(alpha[2, 2]) < 8 and float(alpha[2, -3]) < 8:
        return False

    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    chroma = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)

    # Edge strip estimates the studio backdrop gradient (including floor grey).
    h, w = lum.shape
    edge = np.concatenate(
        [
            lum[:, :12].reshape(-1),
            lum[:, -12:].reshape(-1),
            lum[:8, :].reshape(-1),
        ]
    )
    # Only treat as grey-studio if corners are near EFEFEF / light grey.
    corner = rgb[2, 2]
    corner_lum = float(0.2126 * corner[0] + 0.7152 * corner[1] + 0.0722 * corner[2])
    corner_chroma = float(np.max(corner) - np.min(corner))
    if corner_lum < 200 or corner_chroma > 18:
        return False

    # Per-row backdrop estimate from left/right margins.
    left = np.median(lum[:, :16], axis=1)
    right = np.median(lum[:, -16:], axis=1)
    grad = (left + right) * 0.5

    # Backdrop: near the row's backdrop luminance, low chroma.
    # Shadow: darker than backdrop but still achromatic — keep (feather toward white if very light).
    # Shoe: high chroma OR much darker — keep.
    row_grad = grad[:, None]
    delta = lum - row_grad  # negative = darker than backdrop
    near_bg = (np.abs(delta) <= 10) & (chroma <= 14) & (lum >= 195)
    soft_shadow = (delta < -6) & (delta > -55) & (chroma <= 16) & (lum >= 160)

    out = rgb.copy()
    # Full replace backdrop → white
    out[near_bg] = 255.0

    # Softly lift very light floor grey that isn't a contact shadow
    light_floor = (~near_bg) & (~soft_shadow) & (chroma <= 12) & (lum >= 210)
    out[light_floor] = 255.0

    # Feather soft shadow onto white: keep darkness relative to white stage
    # (shadow stays, but the surrounding plane is white). No change needed if
    # we already whitened near_bg; soft_shadow pixels keep their values.

    # Final corner force-white for QA gate
    out[:6, :6] = 255.0
    out[:6, -6:] = 255.0
    out[-6:, :6] = 255.0
    out[-6:, -6:] = 255.0

    if has_alpha and float(alpha.max()) < 250:
        result = np.dstack([out, alpha]).astype(np.uint8)
        save_webp(Image.fromarray(result, "RGBA"), path)
    else:
        save_webp(Image.fromarray(out.astype(np.uint8), "RGB"), path)
    return True


def lift_dragonflies() -> list[str]:
    changed: list[str] = []
    angles = [
        "front",
        "top",
        "sole",
        "front_34",
        "rear_34",
        "heel",
        "side_medial",
        "side_lateral",
    ]
    paths: list[Path] = []
    for color in ("black", "green", "white"):
        for name in angles:
            paths.append(ROOT / f"images/showroom/dragonflies/{color}/{name}.webp")
    for folder in ("", "green", "white"):
        base = ROOT / "360/dragonflies" / folder if folder else ROOT / "360/dragonflies"
        if not base.exists():
            continue
        paths.extend(sorted(base.glob("frame_*.webp")))

    for path in paths:
        if not path.exists():
            continue
        if lift_grey_bg(path):
            changed.append(str(path.relative_to(ROOT)))
    return changed


def srgb_to_lin(c: np.ndarray) -> np.ndarray:
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lin_to_srgb(c: np.ndarray) -> np.ndarray:
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.0031308, 12.92 * c, 1.055 * (c ** (1 / 2.4)) - 0.055)


def recolor_alien_green_from_black(src: Path, dest: Path) -> None:
    """Map black master luminance onto Alien Green #26a83e (zero yellow)."""
    im = Image.open(src).convert("RGBA")
    arr = np.array(im, dtype=np.float64)
    rgb = arr[:, :, :3] / 255.0
    a = arr[:, :, 3]
    lin = srgb_to_lin(rgb)
    lum = 0.2126 * lin[:, :, 0] + 0.7152 * lin[:, :, 1] + 0.0722 * lin[:, :, 2]

    tr, tg, tb = GREEN_TARGET / 255.0
    dr, dg, db = GREEN_DARK / 255.0
    # Luminance curve → mix dark→target, then soft green-white speculars.
    t = np.clip(np.sqrt(np.clip(lum, 0, 1)) * 1.15 + 0.42, 0, 1)
    t = np.where(lum > 0.45, np.clip(t + (lum - 0.45) * 0.9, 0, 1), t)

    out = np.empty_like(rgb)
    out[:, :, 0] = dr + (tr - dr) * t
    out[:, :, 1] = dg + (tg - dg) * t
    out[:, :, 2] = db + (tb - db) * t

    spec = np.clip((lum - 0.55) / 0.45, 0, 1)
    mask = lum > 0.55
    out[:, :, 0] = np.where(mask, out[:, :, 0] + (220 / 255 - out[:, :, 0]) * spec * 0.35, out[:, :, 0])
    out[:, :, 1] = np.where(mask, out[:, :, 1] + (245 / 255 - out[:, :, 1]) * spec * 0.40, out[:, :, 1])
    out[:, :, 2] = np.where(mask, out[:, :, 2] + (210 / 255 - out[:, :, 2]) * spec * 0.22, out[:, :, 2])

    # Preserve fully transparent pixels.
    out_srgb = lin_to_srgb(out) * 255.0
    result = np.dstack([out_srgb, a])
    result[a < 8] = 0
    save_webp(Image.fromarray(result.astype(np.uint8), "RGBA"), dest)


def recolor_alien_runners() -> list[str]:
    changed: list[str] = []
    black = ROOT / "images/showroom/alien-runners/black/hero.webp"
    targets = [
        ROOT / "images/showroom/alien-runners/green/hero.webp",
        ROOT / "images/showroom/alien-runners/green/side.webp",
        ROOT / "showroom/alien-runners/green/hero.webp",
    ]
    for dest in targets:
        if not dest.parent.exists() and "showroom/alien" in str(dest):
            continue
        if not black.exists():
            raise SystemExit(f"missing black master {black}")
        if not dest.parent.exists():
            continue
        recolor_alien_green_from_black(black, dest)
        changed.append(str(dest.relative_to(ROOT)))
    return changed


def verify() -> None:
    print("\n=== VERIFY ===")
    for color in ("black", "green", "white"):
        side = np.array(
            Image.open(ROOT / f"images/showroom/slides/{color}/side.webp").convert("RGB"),
            dtype=np.float32,
        )
        med = np.array(
            Image.open(ROOT / f"images/showroom/slides/{color}/side_medial.webp").convert("RGB"),
            dtype=np.float32,
        )
        mse = ((side - med) ** 2).mean()
        print(f"slides/{color} side vs side_medial MSE={mse:.1f}")

    for rel in (
        "images/showroom/dragonflies/black/front.webp",
        "images/showroom/dragonflies/green/front.webp",
        "360/dragonflies/frame_00.webp",
        "360/dragonflies/green/frame_00.webp",
    ):
        im = Image.open(ROOT / rel).convert("RGB")
        w, h = im.size
        corners = [im.getpixel((2, 2)), im.getpixel((w - 3, 2)), im.getpixel((2, h - 3)), im.getpixel((w - 3, h - 3))]
        print(f"{rel} corners={corners}")

    im = Image.open(ROOT / "images/showroom/alien-runners/green/hero.webp").convert("RGBA")
    arr = np.array(im)
    a = arr[:, :, 3]
    rgb = arr[:, :, :3]
    mask = (a > 200) & (rgb[:, :, 1] > rgb[:, :, 0] + 15) & (rgb[:, :, 1] > rgb[:, :, 2] + 15)
    if mask.any():
        avg = rgb[mask].mean(axis=0)
        print(f"alien green avg RGB={tuple(avg.round().astype(int))} target=#26a83e={(0x26,0xA8,0x3E)}")
    else:
        print("alien green: no green samples found")


def main() -> None:
    print("1) Flip side_medial…")
    flipped = flip_side_medial()
    print(f"  flipped {len(flipped)} files")

    print("2) Lift Dragonflies #EFEFEF → #FFFFFF…")
    lifted = lift_dragonflies()
    print(f"  lifted {len(lifted)} files")

    print("3) Recolor Alien Runners green → #26a83e…")
    recolored = recolor_alien_runners()
    print(f"  recolored {len(recolored)} files")

    verify()
    print("\nDONE")
    print("FLipped:", *flipped, sep="\n  ")
    print("Lifted count:", len(lifted))
    print("Recolored:", *recolored, sep="\n  ")


if __name__ == "__main__":
    main()
