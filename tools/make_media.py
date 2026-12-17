"""Turns capture.cjs output into the portfolio's media.

    python app_portfolio/tools/make_media.py <capture-dir> [<flight-report.pdf pages dir>]

Screens become WebP stills; frame folders become GIFs. The hero GIF is cropped to the
3D view (the Simulate tab's log column is left out). Needs Pillow.
"""
import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "media"
STILLS = ("model", "world", "mission", "pid")
# name: (crop box in the 1600x960 capture or None, output width, first frame, last frame)
# The hero's first frames are the 3D tiles still loading. GIFs stay small enough to
# load on a phone: satellite imagery compresses poorly, so they are narrow.
GIFS = {"hero": ((416, 116, 1582, 944), 640, 7, 52), "live": (None, 800, 0, 45)}
FRAME_MS = 333
# A still cut from a frame run: the drone over the exclusion fence's red wall.
FRAME_STILLS = {"simulate": ("hero/0025.png", (416, 116, 1582, 944))}


def still(src: Path, name: str) -> None:
    img = Image.open(src).convert("RGB")
    img.save(OUT / f"{name}.webp", quality=86, method=6)
    print(f"{name}.webp {img.size}")


def gif(frames_dir: Path, name: str, crop, width: int, first: int, last: int) -> None:
    paths = sorted(frames_dir.glob("*.png"))[first:last]
    frames = []
    for p in paths:
        img = Image.open(p).convert("RGB")
        if crop:
            img = img.crop(crop)
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
        frames.append(img)
    # One shared palette from a few frames keeps colours steady from frame to frame.
    sample = Image.new("RGB", (frames[0].width, frames[0].height * 3))
    for i, f in enumerate(frames[:: max(1, len(frames) // 3)][:3]):
        sample.paste(f, (0, i * f.height))
    palette = sample.quantize(colors=96, method=Image.Quantize.MEDIANCUT)
    quantized = [f.quantize(palette=palette, dither=Image.Dither.NONE) for f in frames]
    quantized[0].save(OUT / f"{name}.gif", save_all=True, append_images=quantized[1:],
                      duration=FRAME_MS, loop=0, optimize=True, disposal=1)
    # The first frame as a still: the page shows it when motion is reduced.
    frames[0].save(OUT / f"{name}-poster.webp", quality=86)
    print(f"{name}.gif {len(frames)} frames {(OUT / f'{name}.gif').stat().st_size // 1024} KiB")


def main() -> None:
    cap = Path(sys.argv[1])
    OUT.mkdir(exist_ok=True)
    for name in STILLS:
        still(cap / f"{name}.png", name)
    for name, (src, crop) in FRAME_STILLS.items():
        Image.open(cap / src).convert("RGB").crop(crop).save(OUT / f"{name}.webp", quality=86, method=6)
        print(f"{name}.webp")
    for name, (crop, width, first, last) in GIFS.items():
        gif(cap / name, name, crop, width, first, last)
    if len(sys.argv) > 2:
        pages = Path(sys.argv[2])
        for n, name in ((1, "report-track"), (2, "report-charts"), (5, "report-3d")):
            still(pages / f"report-{n}.png", name)


if __name__ == "__main__":
    main()
