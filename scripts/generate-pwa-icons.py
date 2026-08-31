from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)


def icon(size: int, maskable: bool = False):
    scale = 4
    canvas = Image.new("RGB", (size * scale, size * scale), "#5050c5")
    draw = ImageDraw.Draw(canvas)
    pad = int(size * (0.25 if maskable else 0.20) * scale)
    radius = (size * scale - 2 * pad) // 2
    center = size * scale // 2
    width = max(8, int(size * 0.065 * scale))
    draw.ellipse(
        (center - radius, center - radius, center + radius, center + radius),
        outline="white",
        width=width,
    )
    points = [
        (int(size * 0.35 * scale), int(size * 0.51 * scale)),
        (int(size * 0.46 * scale), int(size * 0.62 * scale)),
        (int(size * 0.68 * scale), int(size * 0.39 * scale)),
    ]
    draw.line(points, fill="white", width=width, joint="curve")
    for point in (points[0], points[-1]):
        x, y = point
        r = width // 2
        draw.ellipse((x-r, y-r, x+r, y+r), fill="white")
    return canvas.resize((size, size), Image.Resampling.LANCZOS)


icon(192).save(OUT / "icon-192.png", optimize=True)
icon(512).save(OUT / "icon-512.png", optimize=True)
icon(512, maskable=True).save(OUT / "icon-maskable-512.png", optimize=True)
icon(180).save(OUT / "apple-touch-icon.png", optimize=True)
print("Generated PWA icons")
