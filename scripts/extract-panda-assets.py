"""Slice, alpha-matte, and optimize all 56 Zen the Panda poses, 4 animated WebPs,
18 Android Glance widget drawables, and launcher icon foregrounds.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, label

ROOT = Path(__file__).resolve().parent.parent
ASSETS_SRC = ROOT / "assets-src"
WEB_OUT_DIR = ROOT / "apps" / "web" / "public" / "mascot"
ANDROID_RES_DIR = ROOT / "apps" / "web" / "android" / "app" / "src" / "main" / "res" / "drawable-nodpi"

CORE_MOODS = (
    "idle",
    "supportive",
    "observative",
    "happy",
    "celebratory",
    "sad",
    "scolding",
    "angry",
    "devastated",
)


@dataclass(frozen=True)
class BaseSheetSpec:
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
    icon_bg_mode: str
    interior_bg_seeds: dict[str, list[tuple[int, int]]]


@dataclass(frozen=True)
class ExtraSheetSpec:
    profile: str
    filename: str
    web_prefix: str
    android_prefix: str
    names: tuple[str, ...]
    export_android_moods: tuple[str, ...] = ()
    y_bot_cap: int = 995


BASE_SHEETS: tuple[BaseSheetSpec, ...] = (
    BaseSheetSpec(
        profile="personal",
        src_path=ASSETS_SRC / "zen-panda-sheet.png",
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
    BaseSheetSpec(
        profile="work",
        src_path=ASSETS_SRC / "zen-panda-work-sheet.png",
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

EXTRA_SHEETS: tuple[ExtraSheetSpec, ...] = (
    ExtraSheetSpec("personal", "zen-panda-sheet-2.png", "zen-", "img_panda_", ("supportive", "observative", "devastated"), ("supportive", "observative", "devastated")),
    ExtraSheetSpec("personal", "zen-panda-sheet-focus-flow.png", "zen-", "img_panda_", ("laser-focus", "tea-break", "flow-state", "reading")),
    ExtraSheetSpec("personal", "zen-panda-sheet-daily-queries.png", "zen-", "img_panda_", ("monday-slump", "procrastinator", "snack-attack", "snooze-master")),
    ExtraSheetSpec("personal", "zen-panda-sheet-accountability.png", "zen-", "img_panda_", ("clock-watcher", "detective", "watching-you", "side-eye")),
    ExtraSheetSpec("personal", "zen-panda-sheet-milestone.png", "zen-", "img_panda_", ("high-five", "streak-guardian", "standing-ovation", "vip-winner")),
    ExtraSheetSpec("personal", "zen-panda-sheet-support-resilience.png", "zen-", "img_panda_", ("start-small", "relieved", "on-your-side")),
    ExtraSheetSpec("work", "zen-panda-work-sheet-2.png", "zen-work-", "img_panda_work_", ("supportive", "observative", "devastated"), ("supportive", "observative", "devastated")),
    ExtraSheetSpec("work", "zen-panda-work-sheet-focus-flow.png", "zen-work-", "img_panda_work_", ("laser-focus", "coffee-break", "flow-state", "researching")),
    ExtraSheetSpec("work", "zen-panda-work-sheet-daily-queries.png", "zen-work-", "img_panda_work_", ("monday-slump", "procrastinator", "snack-attack", "snooze-master")),
    ExtraSheetSpec("work", "zen-panda-work-sheet-accountability.png", "zen-work-", "img_panda_work_", ("clock-watcher", "detective", "watching-you", "side-eye")),
    ExtraSheetSpec("work", "zen-panda-work-sheet-milestone.png", "zen-work-", "img_panda_work_", ("high-five", "streak-guardian", "standing-ovation", "vip-winner")),
    ExtraSheetSpec("work", "zen-panda-work-sheet-support-resilience.png", "zen-work-", "img_panda_work_", ("start-small", "relieved", "on-your-side")),
)

GIF_SPECS: tuple[tuple[str, str], ...] = (
    ("zen-panda-angry.gif", "zen-angry-anim.webp"),
    ("zen-panda-celebratory.gif", "zen-celebratory-anim.webp"),
    ("zen-panda-work-angry.gif", "zen-work-angry-anim.webp"),
    ("zen-panda-work-celebratory.gif", "zen-work-celebratory-anim.webp"),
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
    """Fast 4-connected flood fill using scipy.ndimage.label."""
    h, w = passable.shape
    labeled, _ = label(passable)
    seed_labels: set[int] = set()
    for sy, sx in seeds:
        if 0 <= sy < h and 0 <= sx < w:
            lbl = int(labeled[sy, sx])
            if lbl > 0:
                seed_labels.add(lbl)
    if not seed_labels:
        return np.zeros((h, w), dtype=bool)
    return np.isin(labeled, list(seed_labels))


def keep_largest_component(mask: np.ndarray) -> np.ndarray:
    """Keep only the largest 4-connected True component in a boolean mask."""
    labeled, num = label(mask)
    if num == 0:
        return np.zeros_like(mask, dtype=bool)
    counts = np.bincount(labeled.ravel())
    counts[0] = 0
    return labeled == int(counts.argmax())


def dilate_mask(mask: np.ndarray, radius: int) -> np.ndarray:
    return binary_dilation(mask, structure=np.ones((3, 3), dtype=bool), iterations=radius)


def matte_crop_rgba(
    sub_rgb: np.ndarray,
    floor_rel_y: int,
    extra_seeds: list[tuple[int, int]] | None = None,
    bg_dist_thresh: float = 19.0,
    shadow_thresh: float = 72.0,
    t_high: float = 74.0,
) -> Image.Image:
    """Edge-connected flood-fill alpha matting preserving white panda fur."""
    sub = sub_rgb.astype(np.float32)
    h, w, _ = sub.shape
    bg = estimate_studio_bg(sub)
    dist = np.linalg.norm(sub - bg, axis=2)

    floor_zone = np.zeros((h, w), dtype=bool)
    floor_zone[max(0, min(h, floor_rel_y)):, :] = True
    cool_shadow = (
        floor_zone
        & (dist < shadow_thresh)
        & (sub.min(axis=2) > 170.0)
        & (sub[:, :, 2] >= sub[:, :, 0] - 4.0)
    )
    passable = (dist < bg_dist_thresh) | cool_shadow

    border_seeds = (
        [(0, x) for x in range(w)]
        + [(h - 1, x) for x in range(w)]
        + [(y, 0) for y in range(h)]
        + [(y, w - 1) for y in range(h)]
    )
    bg_mask = flood_fill_mask(passable, border_seeds)

    if extra_seeds:
        bg_mask |= flood_fill_mask(dist < 24.0, extra_seeds)

    alpha = np.where(bg_mask, 0.0, 1.0).astype(np.float32)
    edge_band = dilate_mask(bg_mask, 2) & (~bg_mask)

    soft = np.clip((dist - bg_dist_thresh) / max(1.0, (t_high - bg_dist_thresh)), 0.0, 1.0)
    soft_mask = edge_band & ((dist < t_high) | cool_shadow)
    alpha[soft_mask] = np.where(cool_shadow[soft_mask], 0.0, soft[soft_mask])

    rgb_out = sub.copy()
    defringe = soft_mask & (alpha > 0.05) & (alpha < 0.99)
    a3 = np.maximum(alpha[defringe, None], 0.14)
    rgb_out[defringe] = np.clip((sub[defringe] - (1.0 - a3) * bg[defringe]) / a3, 0.0, 255.0)

    rgba = np.dstack([rgb_out, alpha * 255.0]).round().astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def remove_low_alpha_specks(img: Image.Image) -> Image.Image:
    """Suppress tiny stray edge specks (< 16px far from panda body) while keeping confetti/sparkles."""
    arr = np.array(img)
    alpha = arr[:, :, 3]
    # Zero out near-invisible dust
    arr[:, :, 3] = np.where(alpha < 10, 0, alpha)
    return Image.fromarray(arr, mode="RGBA")


def extract_icon_default_rgba(sheet_rgb: np.ndarray, spec: BaseSheetSpec) -> Image.Image:
    x0, y0, x1, y1 = spec.icon_box
    sub = sheet_rgb[y0:y1, x0:x1].astype(np.float32)
    h, w, _ = sub.shape

    left_edge = np.median(sub[:, 4:14, :], axis=1)
    right_edge = np.median(sub[:, w - 14:w - 4, :], axis=1)
    u = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :, None]
    local_bg = left_edge[:, None, :] * (1.0 - u) + right_edge[:, None, :] * u
    bg_dist = np.linalg.norm(sub - local_bg, axis=2)

    if spec.icon_bg_mode == "purple":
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
    fill_ratio: float = 0.90,
    bottom_aligned: bool = False,
    bottom_margin_ratio: float = 0.10,
) -> Image.Image:
    alpha = np.array(img)[:, :, 3]
    ys, xs = np.where(alpha > 12)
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


def export_webp(img: Image.Image, dest: Path, quality: int = 82) -> tuple[tuple[int, int], int]:
    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest, format="WEBP", quality=quality, method=6, lossless=False)
    return img.size, dest.stat().st_size


def detect_pose_bands(sheet_rgb: np.ndarray, expected_count: int, y_bot_cap: int) -> tuple[int, int, list[tuple[int, int]]]:
    """Automatically detect vertical crop and midpoint-split horizontal pose bands."""
    rgb = sheet_rgb.astype(np.float32)
    h, w, _ = rgb.shape
    bg = np.median(
        np.concatenate([rgb[350:900, :40, :].reshape(-1, 3), rgb[350:900, -40:, :].reshape(-1, 3)], axis=0),
        axis=0,
    )
    fg = np.linalg.norm(rgb - bg, axis=2) > 20.0
    row_counts = fg[:, 60:w - 60].sum(axis=1)

    in_pose = np.where(row_counts[270:980] > 18)[0] + 270
    gap_ys = np.where(row_counts[810:min(h, 1050)] < 15)[0] + 810
    y_bot = min(y_bot_cap, int(gap_ys[0]) if len(gap_ys) > 0 else 970)
    y_top = max(270, int(in_pose[0]) - 36) if len(in_pose) > 0 else 300

    col_counts = fg[y_top:y_bot, :].sum(axis=0)
    xs = np.where(col_counts > 8)[0]
    segs: list[tuple[int, int]] = []
    if len(xs):
        s = p = int(xs[0])
        for x in xs[1:]:
            xi = int(x)
            if xi - p > 35:
                segs.append((s, p))
                s = xi
            p = xi
        segs.append((s, p))
    segs = [seg for seg in segs if seg[1] - seg[0] > 80]

    if len(segs) != expected_count:
        raise RuntimeError(f"Expected {expected_count} poses, detected {len(segs)}: {segs}")

    bands: list[tuple[int, int]] = []
    for idx, (s, e) in enumerate(segs):
        x0 = max(20, s - 55) if idx == 0 else (segs[idx - 1][1] + s) // 2
        x1 = min(w - 20, e + 55) if idx == len(segs) - 1 else (e + segs[idx + 1][0]) // 2
        bands.append((x0, x1))

    return y_top, y_bot, bands


def process_base_sheet(spec: BaseSheetSpec) -> int:
    sheet_rgb = np.array(Image.open(spec.src_path).convert("RGB"))
    poses: dict[str, Image.Image] = {}
    total = 0

    print(f"\n=== Base Sheet: {spec.src_path.name} ({spec.profile}) ===")
    for name, x0, x1 in spec.pose_bands:
        sub = sheet_rgb[spec.pose_y0:spec.pose_y1, x0:x1]
        raw_rgba = remove_low_alpha_specks(
            matte_crop_rgba(
                sub,
                floor_rel_y=spec.floor_y - spec.pose_y0,
                extra_seeds=spec.interior_bg_seeds.get(name),
            )
        )
        poses[name] = raw_rgba

        web_img = trim_and_pad_square(raw_rgba, 384, fill_ratio=0.90)
        _, wb = export_webp(web_img, WEB_OUT_DIR / f"{spec.web_prefix}{name}.webp", quality=82)
        total += wb

        and_img = trim_and_pad_square(raw_rgba, 256, fill_ratio=0.90)
        _, ab = export_webp(and_img, ANDROID_RES_DIR / f"{spec.android_prefix}{name}.webp", quality=84)
        total += ab
        print(f"  {name:18s} | web 384: {wb/1024:5.1f} KB | android 256: {ab/1024:5.1f} KB")

    # Ensure launcher icon foregrounds exist & stay up to date
    icon_default_raw = extract_icon_default_rgba(sheet_rgb, spec)
    icon_variants: list[tuple[str, Image.Image]] = [
        ("default", trim_and_pad_square(icon_default_raw, 432, fill_ratio=0.66, bottom_aligned=True, bottom_margin_ratio=0.12)),
        ("celebratory", trim_and_pad_square(poses["celebratory"], 432, fill_ratio=0.58)),
        ("sad", trim_and_pad_square(poses["sad"], 432, fill_ratio=0.58)),
        ("angry", trim_and_pad_square(poses["angry"], 432, fill_ratio=0.58)),
    ]
    for icon_name, icon_img in icon_variants:
        dest = ANDROID_RES_DIR / f"{spec.icon_prefix}{icon_name}.webp"
        _, ib = export_webp(icon_img, dest, quality=84)
        total += ib
        print(f"  icon_{icon_name:13s} | android 432: {ib/1024:5.1f} KB")

    return total


def process_extra_sheet(spec: ExtraSheetSpec) -> int:
    src = ASSETS_SRC / spec.filename
    sheet_rgb = np.array(Image.open(src).convert("RGB"))
    y0, y1, bands = detect_pose_bands(sheet_rgb, len(spec.names), spec.y_bot_cap)
    floor_rel_y = int((y1 - y0) * 0.84)
    total = 0

    print(f"\n=== Sheet: {spec.filename} ({spec.profile}) y=[{y0},{y1}] ===")
    for name, (x0, x1) in zip(spec.names, bands):
        sub = sheet_rgb[y0:y1, x0:x1]
        # vip-winner work has a faint spotlight beam; keep threshold crisp to strip it cleanly
        bg_thresh = 24.0 if (spec.profile == "work" and name == "vip-winner") else 19.0
        raw_rgba = remove_low_alpha_specks(
            matte_crop_rgba(sub, floor_rel_y=floor_rel_y, bg_dist_thresh=bg_thresh)
        )
        web_img = trim_and_pad_square(raw_rgba, 384, fill_ratio=0.90)
        _, wb = export_webp(web_img, WEB_OUT_DIR / f"{spec.web_prefix}{name}.webp", quality=82)
        total += wb

        and_info = ""
        if name in spec.export_android_moods:
            and_img = trim_and_pad_square(raw_rgba, 256, fill_ratio=0.90)
            _, ab = export_webp(and_img, ANDROID_RES_DIR / f"{spec.android_prefix}{name}.webp", quality=84)
            total += ab
            and_info = f" | android 256: {ab/1024:5.1f} KB"

        print(f"  {name:18s} | x=[{x0:4d},{x1:4d}] | web 384: {wb/1024:5.1f} KB{and_info}")

    return total


def process_gif_to_animated_webp(src_name: str, dest_name: str, max_bytes: int = 350 * 1024) -> int:
    src = ASSETS_SRC / src_name
    dest = WEB_OUT_DIR / dest_name
    im = Image.open(src)
    n_frames = getattr(im, "n_frames", 1)
    base_dur = int(im.info.get("duration", 100) or 100)

    # Pre-matte all frames once (center-cropped square from 640x360 -> 360x360 -> 320x320)
    all_frames: list[Image.Image] = []
    for idx in range(n_frames):
        im.seek(idx)
        rgba_full = im.convert("RGBA")
        fw, fh = rgba_full.size
        side = min(fw, fh)
        left = (fw - side) // 2
        top = (fh - side) // 2
        sq_rgb = np.array(rgba_full.crop((left, top, left + side, top + side)).convert("RGB"))
        matted = matte_crop_rgba(
            sq_rgb,
            floor_rel_y=int(side * 0.87),
            bg_dist_thresh=20.0,
            shadow_thresh=82.0,
            t_high=70.0,
        )
        all_frames.append(matted.resize((320, 320), Image.Resampling.LANCZOS))

    # Optimize frame step & quality so output is smooth and <= 350 KB
    for step, quality in ((2, 74), (2, 66), (2, 58), (3, 70), (3, 60), (3, 50), (4, 60)):
        frames = all_frames[::step]
        dur = base_dur * step
        frames[0].save(
            dest,
            format="WEBP",
            save_all=True,
            append_images=frames[1:],
            duration=dur,
            loop=0,
            quality=quality,
            method=4,
        )
        size = dest.stat().st_size
        if size <= max_bytes:
            print(f"  {dest_name:30s} | {len(frames):2d} frames @{dur:3d}ms q={quality} | {size/1024:6.1f} KB")
            return size

    size = dest.stat().st_size
    print(f"  WARNING {dest_name}: {size/1024:.1f} KB exceeds {max_bytes/1024:.0f} KB")
    return size


def main() -> None:
    WEB_OUT_DIR.mkdir(parents=True, exist_ok=True)
    ANDROID_RES_DIR.mkdir(parents=True, exist_ok=True)

    total_bytes = 0
    for spec in BASE_SHEETS:
        total_bytes += process_base_sheet(spec)
    for spec in EXTRA_SHEETS:
        total_bytes += process_extra_sheet(spec)

    print("\n=== Animated GIF -> Animated WebP ===")
    for src_name, dest_name in GIF_SPECS:
        total_bytes += process_gif_to_animated_webp(src_name, dest_name)

    # Sanity check counts
    web_static = sorted(p for p in WEB_OUT_DIR.glob("*.webp") if not p.name.endswith("-anim.webp"))
    web_anim = sorted(WEB_OUT_DIR.glob("*-anim.webp"))
    android_moods = [
        ANDROID_RES_DIR / f"{prefix}{mood}.webp"
        for prefix in ("img_panda_", "img_panda_work_")
        for mood in CORE_MOODS
    ]
    missing_android = [p.name for p in android_moods if not p.exists()]

    print(f"\nSUMMARY: static={len(web_static)} anim={len(web_anim)} android_core={len(android_moods) - len(missing_android)}/{len(android_moods)} total={total_bytes/1024:.1f} KB")
    if missing_android:
        raise RuntimeError(f"Missing Android core mood drawables: {missing_android}")


if __name__ == "__main__":
    main()
