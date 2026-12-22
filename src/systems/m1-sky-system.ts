import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  ShaderMaterial,
  createSystem,
} from '@iwsdk/core';
import {
  bvToRgb,
  horizontalToDirection,
  propagateStar,
  type CatalogStar,
} from '../science/m1-sky.js';

interface CatalogFile {
  stars: CatalogStar[];
}

const VERT = `
attribute float size;
attribute vec3 color;
varying vec3 vColor;
void main() {
  vColor = color;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * (96.0 / -mvPosition.z);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const FRAG = `
varying vec3 vColor;
void main() {
  vec2 p = gl_PointCoord - vec2(0.5);
  float d = length(p);
  if (d > 0.5) discard;
  float alpha = smoothstep(0.5, 0.12, d);
  gl_FragColor = vec4(vColor, alpha);
}
`;

export class M1SkySystem extends createSystem({}) {
  private points: Points | null = null;
  public stars: ReturnType<typeof propagateStar>[] = [];

  public override init(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    const url = `${import.meta.env.BASE_URL}data/m1_bright_stars.json`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Star catalog failed to load: ${response.status}`);
    }
    const catalog = (await response.json()) as CatalogFile;
    this.stars = catalog.stars
      .map((star) => propagateStar(star))
      .filter((star) => star.altDeg > -2);
    const count = this.stars.length;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const star = this.stars[i];
      if (star == null) {
        continue;
      }
      const [x, y, z] = horizontalToDirection(star.azDeg, star.altDeg, 70);
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      const rgb = bvToRgb(star.catalog.colorIndexBV);
      colors[i * 3] = rgb[0];
      colors[i * 3 + 1] = rgb[1];
      colors[i * 3 + 2] = rgb[2];
      sizes[i] = Math.max(0.55, 2.15 - star.catalog.mag * 0.22);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    geometry.setAttribute('size', new BufferAttribute(sizes, 1));
    const material = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
    });
    this.points = new Points(geometry, material);
    this.points.name = 'm1-star-field';
    this.points.frustumCulled = true;
    this.world.createTransformEntity(this.points);
  }

  public override destroy(): void {
    if (this.points != null) {
      this.points.geometry.dispose();
      (this.points.material as ShaderMaterial).dispose();
    }
  }
}

export function findNearestStar(
  stars: ReturnType<typeof propagateStar>[],
  azDeg: number,
  altDeg: number,
): ReturnType<typeof propagateStar> | null {
  let best: ReturnType<typeof propagateStar> | null = null;
  let bestSep = 2.4;
  for (const star of stars) {
    const dAz = Math.abs(star.azDeg - azDeg);
    const sep = Math.hypot(Math.min(dAz, 360 - dAz), star.altDeg - altDeg);
    if (sep < bestSep) {
      bestSep = sep;
      best = star;
    }
  }
  return best;
}

export const SKY_CLEAR = new Color(0x091321);
