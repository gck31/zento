"""Slice and alpha-matte Personal & Work Zen the Panda poses and app icon foregrounds."""

from __future__ import annotations

from collections import deque
from dataclasses import dataclass
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
WEB_OUT_DIR = ROOT / "apps" / "web" / "public" / "mascot"
ANDROID_RES_DIR = ROOT / "apps" / "web" / "android" / "app" / "src" / "main" / "res" / "drawable-nodpi"


@dataclass(frozen=True)
class SheetSpec:
    profile: str
    src_path: Path
    web_prefix: str
    android_prefix: str
    icon_prefix: str
    pose_y0: int
    pose_y1: int
    floor_y: int
    pose_bands: tuple[tuple[str, int, int], ...]
    icon_box: tuple[int, int, int, int]
    icon_bg_mode: str  # "teal" | "purple"
    interior_bg_seeds: dict[str, list[tuple[int, int]]]


SHEETS: tuple[SheetSpec, ...] = (
    SheetSpec(
        profile="personal",
        src_path=ROOT / "assets-src" / "zen-panda-sheet.png",
        web_prefix="zen-",
        android_prefix="img_panda_",
        icon_prefix="img_icon_panda_",
        pose_y0=330,
        pose_y1=928,
        floor_y=850,
        pose_bands=(
            ("idle", 40, 498),
            ("celebratory", 498, 938),
            ("happy", 938, 1350),
            ("sad", 1350, 1788),
            ("scolding", 1788, 2240),
            ("angry", 2240, 2680),
        ),
        icon_box=(1203, 1152, 1518, 1483),
        icon_bg_mode="teal",
        interior_bg_seeds={"celebratory": [(178, 44), (180, 124)]},
    ),
    SheetSpec(
        profile="work",
        src_path=ROOT / "assets-src" / "zen-panda-work-sheet.png",
        web_prefix="zen-work-",
        android_prefix="img_panda_work_",
        icon_prefix="img_icon_panda_work_",
        pose_y0=330,
        pose_y1=918,
        floor_y=840,
        pose_bands=(
            ("idle", 40, 490),
            ("celebratory", 490, 927),
            ("happy", 927, 1344),
            ("sad", 1344, 1767),
            ("scolding", 1767, 2200),
            ("angry", 2200, 2648),
        ),
        icon_box=(1183, 1139, 1502, 1475),
        icon_bg_mode="purple",
        interior_bg_seeds={"celebratory": [(173, 45), (180, 124)]},
    ),
)


def estimate_studio_bg(rgb: np.ndarray) -> np.ndarray:
    """Fit a smooth bilinear studio background field from the 15px border strips."""
    h, w, _ = rgb.shape
    top_bg = np.median(rgb[:15, :, :], axis=0)
    bot_bg = np.median(rgb[-15:, :, :], axis=0)
    left_bg = np.median(rgb[:, :15, :], axis=1)
    right_bg = np.median(rgb[:, -15:, :], axis=1)

    u = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :, None]
    v = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None, None]
    bg_h = left_bg[:, None, :] * (1.0 - u) + right_bg[:, None, :] * u
    bg_v = top_bg[None, :, :] * (1.0 - v) + bot_bg[None, :, :] * v
    return 0.5 * (bg_h + bg_v)


def flood_fill_mask(passable: np.ndarray, seeds: list[tuple[int, int]]) -> np.ndarray:
    """4-connected BFS flood fill starting from valid seed coordinates."""
    h, w = passable.shape
    visited = np.zeros((h, w), dtype=bool)
    queue: deque[tuple[int, int]] = deque()

    for sy, sx in seeds:
        if 0 <= sy < h and 0 <= sx < w and passable[sy, sx] and not visited[sy, sx]:
            visited[sy, sx] = True
            queue.append((sy, sx))

    while queue:
        y, x = queue.popleft()
        if y > 0 and passable[y - 1, x] and not visited[y - 1, x]:
            visited[y - 1, x] = True
            queue.append((y - 1, x))
        if y + 1 < h and passable[y + 1, x] and not visited[y + 1, x]:
            visited[y + 1, x] = True
            queue.append((y + 1, x))
        if x > 0 and passable[y, x - 1] and not visited[y, x - 1]:
            visited[y, x - 1] = True
            queue.append((y, x - 1))
        if x + 1 < w and passable[y, x + 1] and not visited[y, x + 1]:
            visited[y, x + 1] = True
            queue.append((y, x + 1))

    return visited


def keep_largest_component(mask: np.ndarray) -> np.ndarray:
    """Keep only the largest 4-connected True component in a boolean mask."""
    h, w = mask.shape
    visited = np.zeros((h, w), dtype=bool)
    best_comp: list[tuple[int, int]] = []
    ys, xs = np.where(mask)
    for y0, x0 in zip(ys, xs):
        y0_i, x0_i = int(y0), int(x0)
        if visited[y0_i, x0_i]:
            continue
        q: deque[tuple[int, int]] = deque([(y0_i, x0_i)])
        visited[y0_i, x0_i] = True
        comp: list[tuple[int, int]] = []
        while q:
            y, x = q.popleft()
            comp.append((y, x))
            if y > 0 and mask[y - 1, x] and not visited[y - 1, x]:
                visited[y - 1, x] = True
                q.append((y - 1, x))
            if y + 1 < h and mask[y + 1, x] and not visited[y + 1, x]:
                visited[y + 1, x] = True
                q.append((y + 1, x))
            if x > 0 and mask[y, x - 1] and not visited[y, x - 1]:
                visited[y, x - 1] = True
                q.append((y, x - 1))
            if x + 1 < w and mask[y, x + 1] and not visited[y, x + 1]:
                visited[y, x + 1] = True
                q.append((y, x + 1))
        if len(comp) > len(best_comp):
            best_comp = comp
    out = np.zeros((h, w), dtype=bool)
    if best_comp:
        cy, cx = zip(*best_comp)
        out[cy, cx] = True
    return out


def dilate_mask(mask: np.ndarray, radius: int) -> np.ndarray:
    """Dilate a boolean mask by Chebyshev radius pixels."""
    out = mask.copy()
    for _ in range(radius):
        padded = np.pad(out, 1, mode="constant", constant_values=False)
        out = (
            padded[:-2, :-2]
            | padded[:-2, 1:-1]
            | padded[:-2, 2:]
            | padded[1:-1, :-2]
            | padded[1:-1, 1:-1]
            | padded[1:-1, 2:]
            | padded[2:, :-2]
            | padded[2:, 1:-1]
            | padded[2:, 2:]
        )
    return out


def extract_pose_rgba(
    sheet_rgb: np.ndarray,
    spec: SheetSpec,
    name: str,
    x0: int,
    x1: int,
) -> Image.Image:
    """Extract a pose crop with transparent background and de-fringed anti-aliased edges."""
    sub = sheet_rgb[spec.pose_y0:spec.pose_y1, x0:x1].astype(np.float32)
    h, w, _ = sub.shape
    bg = estimate_studio_bg(sub)
    dist = np.linalg.norm(sub - bg, axis=2)

    floor_zone = np.zeros((h, w), dtype=bool)
    floor_zone[max(0, spec.floor_y - spec.pose_y0):, :] = True
    cool_shadow = floor_zone & (dist < 72.0) & (sub.min(axis=2) > 175.0) & (sub[:, :, 2] >= sub[:, :, 0] - 2.0)
    passable = (dist < 18.0) | cool_shadow

    border_seeds = (
        [(0, x) for x in range(w)]
        + [(h - 1, x) for x in range(w)]
        + [(y, 0) for y in range(h)]
        + [(y, w - 1) for y in range(h)]
    )
    bg_mask = flood_fill_mask(passable, border_seeds)

    extra_seeds = spec.interior_bg_seeds.get(name, [])
    if extra_seeds:
        bg_mask |= flood_fill_mask(dist < 24.0, extra_seeds)

    alpha = np.where(bg_mask, 0.0, 1.0).astype(np.float32)
    edge_band = dilate_mask(bg_mask, 2) & (~bg_mask)

    t_low, t_high = 18.0, 74.0
    soft = np.clip((dist - t_low) / (t_high - t_low), 0.0, 1.0)
    soft_mask = edge_band & ((dist < t_high) | cool_shadow)
    alpha[soft_mask] = np.where(cool_shadow[soft_mask], 0.0, soft[soft_mask])

    rgb_out = sub.copy()
    defringe = soft_mask & (alpha > 0.05) & (alpha < 0.99)
    a3 = np.maximum(alpha[defringe, None], 0.14)
    rgb_out[defringe] = np.clip((sub[defringe] - (1.0 - a3) * bg[defringe]) / a3, 0.0, 255.0)

    rgba = np.dstack([rgb_out, alpha * 255.0]).round().astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def extract_icon_default_rgba(sheet_rgb: np.ndarray, spec: SheetSpec) -> Image.Image:
    """Extract the Panda portrait bust from the bottom-center rounded square."""
    x0, y0, x1, y1 = spec.icon_box
    sub = sheet_rgb[y0:y1, x0:x1].astype(np.float32)
    h, w, _ = sub.shape

    left_edge = np.median(sub[:, 4:14, :], axis=1)
    right_edge = np.median(sub[:, w - 14:w - 4, :], axis=1)
    u = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :, None]
    local_bg = left_edge[:, None, :] * (1.0 - u) + right_edge[:, None, :] * u
    bg_dist = np.linalg.norm(sub - local_bg, axis=2)

    if spec.icon_bg_mode == "purple":
        # Guard against bleeding into the dark neutral suit/outline (B - G is strong on purple bg)
        is_bg_chroma = (sub[:, :, 2] - sub[:, :, 1]) > 24.0
        passable = (bg_dist < 42.0) & is_bg_chroma
    else:
        passable = bg_dist < 44.0

    seeds = (
        [(0, x) for x in range(w)]
        + [(y, 0) for y in range(h)]
        + [(y, w - 1) for y in range(h)]
    )
    bg_mask = flood_fill_mask(passable, seeds)
    fg_main = keep_largest_component(~bg_mask)
    bg_mask = ~fg_main

    alpha = np.where(bg_mask, 0.0, 1.0).astype(np.float32)
    edge_band = dilate_mask(bg_mask, 2) & (~bg_mask)

    soft = np.clip((bg_dist - 20.0) / 52.0, 0.0, 1.0)
    soft_mask = edge_band & (bg_dist < 72.0)
    alpha[soft_mask] = soft[soft_mask]

    rgb_out = sub.copy()
    defringe = soft_mask & (alpha > 0.05) & (alpha < 0.99)
    a3 = np.maximum(alpha[defringe, None], 0.14)
    rgb_out[defringe] = np.clip((sub[defringe] - (1.0 - a3) * local_bg[defringe]) / a3, 0.0, 255.0)

    rgba = np.dstack([rgb_out, alpha * 255.0]).round().astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def trim_and_pad_square(
    img: Image.Image,
    canvas_size: int,
    fill_ratio: float = 0.88,
    bottom_aligned: bool = False,
    bottom_margin_ratio: float = 0.10,
) -> Image.Image:
    """Trim transparent padding, scale cleanly into a square canvas, and center."""
    alpha = np.array(img)[:, :, 3]
    ys, xs = np.where(alpha > 8)
    if len(ys) == 0:
        return Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))

    cropped = img.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    cw, ch = cropped.size
    target_inner = int(round(canvas_size * fill_ratio))
    scale = min(target_inner / cw, target_inner / ch)
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))

    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    ox = (canvas_size - nw) // 2
    if bottom_aligned:
        oy = canvas_size - int(round(canvas_size * bottom_margin_ratio)) - nh
    else:
        oy = (canvas_size - nh) // 2
    canvas.paste(resized, (ox, oy), resized)
    return canvas


def export_webp(img: Image.Image, dest: Path, quality: int = 88) -> tuple[tuple[int, int], int]:
    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest, format="WEBP", quality=quality, method=6, lossless=False)
    return img.size, dest.stat().st_size


def process_sheet(spec: SheetSpec) -> int:
    sheet_rgb = np.array(Image.open(spec.src_path).convert("RGB"))
    poses: dict[str, Image.Image] = {}
    sheet_bytes = 0

    print(f"=== Generated Zen Panda WebP Assets ({spec.profile}) ===")
    for name, x0, x1 in spec.pose_bands:
        raw_rgba = extract_pose_rgba(sheet_rgb, spec, name, x0, x1)
        poses[name] = raw_rgba

        web_img = trim_and_pad_square(raw_rgba, 512, fill_ratio=0.90)
        w_dim, w_bytes = export_webp(web_img, WEB_OUT_DIR / f"{spec.web_prefix}{name}.webp", quality=88)
        sheet_bytes += w_bytes

        and_img = trim_and_pad_square(raw_rgba, 256, fill_ratio=0.90)
        a_dim, a_bytes = export_webp(and_img, ANDROID_RES_DIR / f"{spec.android_prefix}{name}.webp", quality=88)
        sheet_bytes += a_bytes

        print(f"  {name:12s} | web: {w_dim[0]}x{w_dim[1]} ({w_bytes/1024:5.1f} KB) | android: {a_dim[0]}x{a_dim[1]} ({a_bytes/1024:5.1f} KB)")

    icon_default_raw = extract_icon_default_rgba(sheet_rgb, spec)
    icon_variants: list[tuple[str, Image.Image]] = [
        ("default", trim_and_pad_square(icon_default_raw, 432, fill_ratio=0.66, bottom_aligned=True, bottom_margin_ratio=0.12)),
        ("celebratory", trim_and_pad_square(poses["celebratory"], 432, fill_ratio=0.58)),
        ("sad", trim_and_pad_square(poses["sad"], 432, fill_ratio=0.58)),
        ("angry", trim_and_pad_square(poses["angry"], 432, fill_ratio=0.58)),
    ]

    for icon_name, icon_img in icon_variants:
        i_dim, i_bytes = export_webp(icon_img, ANDROID_RES_DIR / f"{spec.icon_prefix}{icon_name}.webp", quality=88)
        sheet_bytes += i_bytes
        print(f"  icon_{icon_name:11s} | android: {i_dim[0]}x{i_dim[1]} ({i_bytes/1024:5.1f} KB)")

    print(f"Subtotal ({spec.profile}): {sheet_bytes / 1024:.1f} KB ({sheet_bytes} bytes)")
    return sheet_bytes


def main() -> None:
    WEB_OUT_DIR.mkdir(parents=True, exist_ok=True)
    ANDROID_RES_DIR.mkdir(parents=True, exist_ok=True)
    total_bytes = sum(process_sheet(spec) for spec in SHEETS)
    print(f"Total generated WebP size (all profiles): {total_bytes / 1024:.1f} KB ({total_bytes} bytes)")


if __name__ == "__main__":
    main()
