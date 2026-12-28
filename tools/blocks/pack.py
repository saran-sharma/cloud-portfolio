"""Turn the images from render.py into the WebP files the site uses.

Usage: python pack.py <render.py output folder> <repo>/src/assets/blocks   (needs Pillow)
"""
import shutil, sys
from pathlib import Path

from PIL import Image, ImageChops

SOURCE, OUT = map(Path, sys.argv[1:])

for file in SOURCE.glob("*.png"):
    image = Image.open(file)
    if file.stem == "shadow":
        # Drop the faint haze that reaches the edges of the picture, keep the darkest parts soft, and fade out at the sides.
        alpha = image.getchannel("A").point(lambda a: min(120, round(max(0, a - 14) * .75)))
        w, h = alpha.size; edge = w * .08
        fade = Image.new("L", (w, h)); fade.putdata([round(255 * min(1, x / edge, (w - 1 - x) / edge, y / edge, (h - 1 - y) / edge)) for y in range(h) for x in range(w)])
        image = Image.new("RGBA", (w, h), (24, 28, 48, 0)); image.putalpha(ImageChops.multiply(alpha, fade))
    image.save(OUT / f"{file.stem}.webp", quality=86, method=6)
shutil.copy(SOURCE / "blocks.json", OUT)
