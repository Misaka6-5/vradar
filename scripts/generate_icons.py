#!/usr/bin/env python3
"""生成 V圈雷达 的 PWA 图标。"""
from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

S = 2048  # 先画 2 倍尺寸，再缩小，获得平滑边缘。
BG = (8, 10, 15, 255)
LIME = (215, 255, 98, 255)
WHITE = (245, 247, 251, 255)
PINK = (255, 111, 183, 255)


def radial_background() -> Image.Image:
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    # 左上角黄绿、右下角青色的微弱光晕。
    dist1 = np.sqrt((xx - S * 0.25) ** 2 + (yy - S * 0.18) ** 2) / S
    dist2 = np.sqrt((xx - S * 0.86) ** 2 + (yy - S * 0.82) ** 2) / S
    glow1 = np.clip(1 - dist1 * 2.4, 0, 1) ** 2
    glow2 = np.clip(1 - dist2 * 2.2, 0, 1) ** 2
    arr = np.zeros((S, S, 4), dtype=np.float32)
    arr[..., 0] = BG[0] + glow1 * 74 + glow2 * 5
    arr[..., 1] = BG[1] + glow1 * 82 + glow2 * 23
    arr[..., 2] = BG[2] + glow1 * 20 + glow2 * 25
    arr[..., 3] = 255
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")


def make_icon() -> Image.Image:
    img = radial_background()
    overlay = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    cx = cy = S // 2

    # 雷达同心圆。
    for radius, alpha, width in [(360, 30, 6), (560, 23, 6), (760, 16, 5)]:
        draw.ellipse(
            (cx - radius, cy - radius, cx + radius, cy + radius),
            outline=(215, 255, 98, alpha),
            width=width,
        )

    # 扫描扇区：用多个小扇形叠出渐变。
    sweep_start = -72
    sweep_end = 10
    steps = 26
    for i in range(steps):
        a0 = sweep_start + (sweep_end - sweep_start) * i / steps
        a1 = sweep_start + (sweep_end - sweep_start) * (i + 1) / steps + 0.5
        alpha = int(4 + 45 * (i / steps) ** 2)
        draw.pieslice(
            (cx - 740, cy - 740, cx + 740, cy + 740),
            start=a0,
            end=a1,
            fill=(215, 255, 98, alpha),
        )
    # 扫描亮边。
    edge = math.radians(sweep_end)
    draw.line(
        (cx, cy, cx + 740 * math.cos(edge), cy + 740 * math.sin(edge)),
        fill=(215, 255, 98, 200),
        width=8,
    )

    # 两个信号点。
    for px, py, color, radius in [
        (cx - 350, cy - 280, LIME, 25),
        (cx + 390, cy - 110, PINK, 18),
    ]:
        draw.ellipse((px - radius, py - radius, px + radius, py + radius), fill=color)
        draw.ellipse(
            (px - radius * 2.3, py - radius * 2.3, px + radius * 2.3, py + radius * 2.3),
            fill=(color[0], color[1], color[2], 24),
        )

    # 中心 V 标：左腿黄绿、右腿白。
    left = [(cx - 250, cy - 265), (cx - 22, cy + 330)]
    right = [(cx + 250, cy - 265), (cx + 22, cy + 330)]
    draw.line(left, fill=LIME, width=132, joint="curve")
    draw.line(right, fill=WHITE, width=132, joint="curve")
    # 端点圆角。
    for px, py, color in [
        (left[0][0], left[0][1], LIME),
        (left[1][0], left[1][1], LIME),
        (right[0][0], right[0][1], WHITE),
        (right[1][0], right[1][1], WHITE),
    ]:
        r = 66
        draw.ellipse((px - r, py - r, px + r, py + r), fill=color)

    # 底部短横线，增加图标稳定性。
    draw.rounded_rectangle(
        (cx - 200, cy + 520, cx + 200, cy + 566),
        radius=23,
        fill=(245, 247, 251, 35),
    )

    # 轻微光晕。
    glow = overlay.filter(ImageFilter.GaussianBlur(28))
    img = Image.alpha_composite(img, glow)
    img = Image.alpha_composite(img, overlay)
    return img


def save_sizes(img: Image.Image) -> None:
    for size in (1024, 512, 192, 180):
        resized = img.resize((size, size), Image.Resampling.LANCZOS)
        resized.save(OUT / f"icon-{size}.png", optimize=True)
    # maskable 版本四周多留一点安全区。
    padded = Image.new("RGBA", (S, S), BG)
    inner = img.resize((int(S * 0.84), int(S * 0.84)), Image.Resampling.LANCZOS)
    padded.alpha_composite(inner, ((S - inner.width) // 2, (S - inner.height) // 2))
    padded.resize((512, 512), Image.Resampling.LANCZOS).save(OUT / "icon-maskable-512.png", optimize=True)


if __name__ == "__main__":
    icon = make_icon()
    save_sizes(icon)
    print(f"Icons written to {OUT}")
