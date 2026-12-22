"""Build M1 asset contact sheets from Blender previews and runtime captures."""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
VISUALS = ROOT / "reports" / "m1" / "visuals"
RUNTIME = ROOT / "reports" / "m1" / "runtime"


def load_font(size: int):
    try:
        return ImageFont.truetype("C:/Windows/Fonts/georgia.ttf", size)
    except OSError:
        return ImageFont.load_default()


def sheet(paths: list[Path], labels: list[str], out: Path, cols: int = 4) -> None:
    thumbs = []
    for path in paths:
        image = Image.open(path).convert("RGB")
        image.thumbnail((320, 200))
        thumbs.append(image)
    if not thumbs:
        return
    cell_w, cell_h = 336, 236
    rows = (len(thumbs) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * cell_w, rows * cell_h), (9, 19, 33))
    draw = ImageDraw.Draw(canvas)
    font = load_font(16)
    for i, thumb in enumerate(thumbs):
        r, c = divmod(i, cols)
        x = c * cell_w + (cell_w - thumb.width) // 2
        y = r * cell_h + 8
        canvas.paste(thumb, (x, y))
        draw.text((c * cell_w + 10, r * cell_h + 210), labels[i], fill=(243, 200, 137), font=font)
    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out)


def main() -> None:
    asset_paths = [VISUALS / f"A{str(i).zfill(2)}_blender.png" for i in range(1, 12)]
    asset_paths = [p for p in asset_paths if p.exists()]
    sheet(asset_paths, [p.stem for p in asset_paths], VISUALS / "m1_asset_contact_sheet.png", cols=4)
    runtime_paths = [
        RUNTIME / name
        for name in (
            "01-entrance.png",
            "02-panorama.png",
            "03-observation.png",
            "04-architecture.png",
            "05-astrolabe.png",
            "06-worktable.png",
            "07-sky.png",
            "08-ui.png",
            "09-diagnostics.png",
        )
        if (RUNTIME / name).exists()
    ]
    if runtime_paths:
        sheet(runtime_paths, [p.stem for p in runtime_paths], RUNTIME / "m1_runtime_contact_sheet.png", cols=4)


if __name__ == "__main__":
    main()
