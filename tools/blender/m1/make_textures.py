"""Generate M1 PBR texture sets with documented procedural provenance."""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "public" / "textures" / "m1"
RNG = np.random.default_rng(1437)


def fbm(h: int, w: int, octaves: int = 5, scale: float = 8.0) -> np.ndarray:
    acc = np.zeros((h, w), dtype=np.float32)
    amp = 1.0
    total = 0.0
    for i in range(octaves):
        gh = max(2, int(scale * (2**i)))
        gw = max(2, int(scale * (2**i)))
        grid = RNG.random((gh, gw), dtype=np.float32)
        ys = np.linspace(0, gh - 1, h)
        xs = np.linspace(0, gw - 1, w)
        y0 = np.floor(ys).astype(int)
        x0 = np.floor(xs).astype(int)
        y1 = np.clip(y0 + 1, 0, gh - 1)
        x1 = np.clip(x0 + 1, 0, gw - 1)
        fy = (ys - y0)[:, None]
        fx = (xs - x0)[None, :]
        n00 = grid[y0[:, None], x0[None, :]]
        n10 = grid[y1[:, None], x0[None, :]]
        n01 = grid[y0[:, None], x1[None, :]]
        n11 = grid[y1[:, None], x1[None, :]]
        n0 = n00 * (1 - fx) + n01 * fx
        n1 = n10 * (1 - fx) + n11 * fx
        acc += (n0 * (1 - fy) + n1 * fy) * amp
        total += amp
        amp *= 0.5
    return acc / total


def save_rgb(path: Path, rgb: np.ndarray) -> None:
    Image.fromarray(np.clip(rgb * 255.0, 0, 255).astype(np.uint8), mode="RGB").save(path)


def save_gray(path: Path, gray: np.ndarray) -> None:
    Image.fromarray(np.clip(gray * 255.0, 0, 255).astype(np.uint8), mode="L").save(path)


def normal_from_height(height: np.ndarray, strength: float = 4.0) -> np.ndarray:
    dy, dx = np.gradient(height)
    nx = -dx * strength
    ny = -dy * strength
    nz = np.ones_like(height)
    norm = np.sqrt(nx * nx + ny * ny + nz * nz)
    n = np.stack((nx / norm, ny / norm, nz / norm), axis=-1)
    return n * 0.5 + 0.5


def limestone(size: int = 1024) -> None:
    grain = fbm(size, size, 6, 10)
    blotch = fbm(size, size, 4, 2.4)
    veins = np.abs(fbm(size, size, 4, 7) - 0.5)
    pits = fbm(size, size, 3, 22)
    height = np.clip(0.48 + 0.28 * grain + 0.16 * blotch - 0.08 * (veins < 0.04) - 0.05 * (pits > 0.82), 0, 1)
    warm = np.array([0.76, 0.66, 0.50], dtype=np.float32)
    cool = np.array([0.64, 0.58, 0.47], dtype=np.float32)
    albedo = warm * (0.86 + 0.16 * height[..., None])
    albedo = albedo * (1.0 - 0.18 * blotch[..., None]) + cool * (0.18 * blotch[..., None])
    albedo[veins < 0.035] *= 0.88
    save_rgb(OUT / "limestone_albedo.png", np.clip(albedo, 0, 1))
    save_gray(OUT / "limestone_roughness.png", 0.68 + 0.22 * (1.0 - height))
    save_rgb(OUT / "limestone_normal.png", normal_from_height(height, 7.5))
    save_gray(OUT / "limestone_ao.png", 0.48 + 0.52 * height)


def marble(size: int = 1024) -> None:
    warp = fbm(size, size, 5, 3)
    veins = np.abs(np.sin((np.linspace(0, 7, size)[None, :] + warp * 3.2) * np.pi))
    height = 0.62 + 0.12 * warp + 0.04 * veins
    albedo = np.stack(
        [
            0.84 + 0.06 * height,
            0.82 + 0.05 * height,
            0.78 + 0.05 * height,
        ],
        axis=-1,
    )
    albedo -= (veins ** 14)[..., None] * np.array([0.10, 0.09, 0.07])
    save_rgb(OUT / "marble_albedo.png", albedo)
    save_gray(OUT / "marble_roughness.png", 0.28 + 0.18 * (1.0 - height))
    save_rgb(OUT / "marble_normal.png", normal_from_height(height, 3.0))
    save_gray(OUT / "marble_ao.png", 0.7 + 0.3 * height)


def brick(size: int = 1024) -> None:
    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.zeros((size, size), dtype=np.float32)
    rows, cols = 16, 8
    bh, bw = size // rows, size // cols
    noise = fbm(size, size, 4, 10)
    for r in range(rows):
        offset = (bw // 2) if r % 2 else 0
        for c in range(-1, cols + 1):
            y0, y1 = r * bh, min(size, (r + 1) * bh)
            x0 = (c * bw + offset) % size
            mortar = 3
            for y in range(y0, y1):
                xs = [(x0 + dx) % size for dx in range(bw)]
                albedo[y, xs] = (0.45, 0.28, 0.20)
                height[y, xs] = 0.7
            albedo[y0 : y0 + mortar, :] *= 0.55
            height[y0 : y0 + mortar, :] = 0.2
            for dx in range(mortar):
                albedo[:, (x0 + dx) % size] *= 0.55
                height[:, (x0 + dx) % size] = 0.2
    albedo *= 0.85 + 0.2 * noise[..., None]
    save_rgb(OUT / "brick_albedo.png", albedo)
    save_gray(OUT / "brick_roughness.png", 0.78 + 0.1 * noise)
    save_rgb(OUT / "brick_normal.png", normal_from_height(height, 6.0))
    save_gray(OUT / "brick_ao.png", 0.45 + 0.55 * height)


def ceramic(size: int = 2048) -> None:
    """Interpretive girih-like tessellation: 8-point stars, strapwork, and octagons."""
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    tile = 256.0
    u = np.mod(xx, tile) / tile - 0.5
    v = np.mod(yy, tile) / tile - 0.5
    # Neighbour-aware coordinates so strapwork continues across tile edges.
    u2 = np.mod(xx + tile * 0.5, tile) / tile - 0.5
    v2 = np.mod(yy + tile * 0.5, tile) / tile - 0.5
    octagon = np.maximum(np.abs(u), np.abs(v))
    diamond = np.abs(u) + np.abs(v)
    square = np.maximum(np.abs(u), np.abs(v))
    rot_square = np.maximum(np.abs(u + v), np.abs(u - v)) / np.sqrt(2.0)
    star = np.minimum(square, rot_square)
    strap = np.abs(star - 0.27)
    inner_star = star < 0.20
    oct_field = (octagon < 0.46) & (star >= 0.20)
    cobalt_field = diamond > 0.58
    corner = np.minimum(np.abs(u2), np.abs(v2))
    cross_star = np.minimum(
        np.maximum(np.abs(u2), np.abs(v2)),
        np.maximum(np.abs(u2 + v2), np.abs(u2 - v2)) / np.sqrt(2.0),
    ) < 0.12
    grout = (np.abs(u) > 0.485) | (np.abs(v) > 0.485)
    outline = (strap < 0.018) | (np.abs(octagon - 0.46) < 0.012) | (np.abs(diamond - 0.58) < 0.012)
    turquoise = np.array([0.090, 0.420, 0.471], dtype=np.float32)
    cobalt = np.array([0.078, 0.145, 0.365], dtype=np.float32)
    ivory = np.array([0.86, 0.80, 0.68], dtype=np.float32)
    brass = np.array([0.55, 0.42, 0.24], dtype=np.float32)
    grout_c = np.array([0.42, 0.38, 0.32], dtype=np.float32)
    albedo = np.broadcast_to(turquoise, (size, size, 3)).copy()
    albedo[oct_field] = turquoise
    albedo[cobalt_field] = cobalt
    albedo[inner_star] = ivory
    albedo[cross_star] = cobalt * 0.85 + ivory * 0.15
    albedo[corner < 0.04] = ivory
    albedo[outline] = brass
    albedo[grout] = grout_c
    n = fbm(size, size, 4, 24)[..., None]
    albedo = np.clip(albedo * (0.90 + 0.14 * n), 0, 1)
    height = np.where(grout, 0.22, 0.78) + np.where(outline, 0.06, 0.0) + 0.03 * n[..., 0]
    rough = np.where(grout, 0.72, 0.14) + 0.05 * n[..., 0]
    save_rgb(OUT / "ceramic_albedo.png", albedo)
    save_gray(OUT / "ceramic_roughness.png", rough)
    save_rgb(OUT / "ceramic_normal.png", normal_from_height(height, 5.0))
    save_gray(OUT / "ceramic_ao.png", np.where(grout, 0.42, 0.92))
    save_gray(OUT / "ceramic_metalness.png", np.zeros((size, size), dtype=np.float32))


def wood(size: int = 1024) -> None:
    grain = fbm(size, size, 6, 3)
    rings = np.sin((np.linspace(0, 40, size)[:, None] + grain * 8.0) * np.pi)
    height = 0.5 + 0.25 * grain + 0.08 * rings
    albedo = np.stack(
        [
            0.28 + 0.16 * height,
            0.16 + 0.10 * height,
            0.09 + 0.06 * height,
        ],
        axis=-1,
    )
    save_rgb(OUT / "wood_albedo.png", albedo)
    save_gray(OUT / "wood_roughness.png", 0.48 + 0.22 * (1.0 - height))
    save_rgb(OUT / "wood_normal.png", normal_from_height(height, 3.5))
    save_gray(OUT / "wood_ao.png", 0.6 + 0.4 * height)


def brass(size: int = 1024) -> None:
    n = fbm(size, size, 6, 18)
    patina = fbm(size, size, 4, 5)
    scratches = np.abs(np.sin(np.linspace(0, 80, size)[None, :] * 18 + n * 6))
    height = 0.55 + 0.18 * n - 0.1 * scratches - 0.08 * patina
    albedo = np.stack(
        [
            0.62 + 0.08 * n - 0.10 * patina,
            0.46 + 0.07 * n - 0.05 * patina,
            0.22 + 0.05 * n + 0.03 * patina,
        ],
        axis=-1,
    )
    albedo *= 0.90 + 0.10 * scratches[..., None]
    save_rgb(OUT / "brass_albedo.png", albedo)
    save_gray(OUT / "brass_roughness.png", 0.22 + 0.16 * n + 0.10 * scratches + 0.08 * patina)
    save_gray(OUT / "brass_metalness.png", np.clip(0.96 - 0.18 * patina, 0.7, 1.0))
    save_rgb(OUT / "brass_normal.png", normal_from_height(height, 2.4))
    save_gray(OUT / "brass_ao.png", 0.7 + 0.3 * height)


def parchment(size: int = 1024) -> None:
    n = fbm(size, size, 5, 7)
    albedo = np.stack(
        [0.78 + 0.1 * n, 0.70 + 0.08 * n, 0.52 + 0.08 * n],
        axis=-1,
    )
    # Interpretive ruled manuscript lines, not a transcription of a historical text.
    rows = np.linspace(0.12, 0.88, 14)
    for row in rows:
        y = int(row * (size - 1))
        albedo[max(0, y - 1) : y + 2, int(0.12 * size) : int(0.88 * size)] *= 0.72
    save_rgb(OUT / "parchment_albedo.png", albedo)
    save_gray(OUT / "parchment_roughness.png", 0.82 + 0.1 * n)
    save_rgb(OUT / "parchment_normal.png", normal_from_height(n, 2.0))
    save_gray(OUT / "parchment_ao.png", 0.75 + 0.25 * n)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    limestone()
    marble()
    brick()
    ceramic()
    wood()
    brass()
    parchment()
    files = sorted(p.name for p in OUT.glob("*.png"))
    meta = {
        "generator": "tools/blender/m1/make_textures.py",
        "license": "original-project-generated",
        "provenance": "Procedural PBR maps authored for UlugBeyVR M1. Not photographs of historical monuments.",
        "files": files,
        "resolutions": {"ceramic": 2048, "default": 1024},
    }
    (OUT / "textures.provenance.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(json.dumps({"count": len(files), "out": str(OUT)}, indent=2))


if __name__ == "__main__":
    main()
