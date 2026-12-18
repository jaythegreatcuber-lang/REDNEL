import * as THREE from 'three';
import type { ProceduralTextureType } from '../types/blender';

function hash2D(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2D(xi, yi);
  const b = hash2D(xi + 1, yi);
  const c = hash2D(xi, yi + 1);
  const d = hash2D(xi + 1, yi + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

export function generateProceduralTextures(
  type: ProceduralTextureType,
  primaryHex: string,
  secondaryHex: string,
  scale: number,
  maxAnisotropy: number
): { map: THREE.CanvasTexture | null; bumpMap: THREE.CanvasTexture | null } {
  if (type === 'NONE') {
    return { map: null, bumpMap: null };
  }

  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const c1 = new THREE.Color(primaryHex);
  const c2 = new THREE.Color(secondaryHex);

  const colorImg = cCtx.createImageData(size, size);
  const bumpImg = bCtx.createImageData(size, size);

  const freq = Math.max(1, scale);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      let t = 0;

      if (type === 'CHECKER') {
        const cx = Math.floor(u * freq * 2) % 2;
        const cy = Math.floor(v * freq * 2) % 2;
        t = cx === cy ? 0 : 1;
      } else if (type === 'NOISE') {
        t =
          valueNoise(u * freq * 4, v * freq * 4) * 0.65 +
          valueNoise(u * freq * 8, v * freq * 8) * 0.35;
      } else if (type === 'VORONOI') {
        const gx = u * freq * 3;
        const gy = v * freq * 3;
        const ix = Math.floor(gx);
        const iy = Math.floor(gy);
        let minDist = 9;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const px = ix + dx + hash2D(ix + dx, iy + dy);
            const py = iy + dy + hash2D(ix + dx + 31, iy + dy + 17);
            const dist = Math.hypot(gx - px, gy - py);
            if (dist < minDist) minDist = dist;
          }
        }
        t = Math.min(1, minDist * 1.15);
      } else if (type === 'WAVE') {
        const wave = Math.sin((u + v * 0.5) * Math.PI * 2 * freq + valueNoise(u * 4, v * 4) * 2.5);
        t = wave * 0.5 + 0.5;
      } else if (type === 'BRICK') {
        const rows = Math.max(2, Math.round(freq * 2));
        const row = Math.floor(v * rows);
        const offset = row % 2 === 0 ? 0 : 0.5;
        const bx = (u * rows * 0.5 + offset) % 1;
        const by = (v * rows) % 1;
        const mortar = bx < 0.06 || by < 0.09;
        t = mortar ? 1 : 0.15 + hash2D(Math.floor(u * rows * 0.5 + offset), row) * 0.25;
      }

      const idx = (y * size + x) * 4;
      const r = THREE.MathUtils.lerp(c1.r, c2.r, t);
      const g = THREE.MathUtils.lerp(c1.g, c2.g, t);
      const b = THREE.MathUtils.lerp(c1.b, c2.b, t);

      colorImg.data[idx] = Math.round(r * 255);
      colorImg.data[idx + 1] = Math.round(g * 255);
      colorImg.data[idx + 2] = Math.round(b * 255);
      colorImg.data[idx + 3] = 255;

      const bumpVal = Math.round(t * 255);
      bumpImg.data[idx] = bumpVal;
      bumpImg.data[idx + 1] = bumpVal;
      bumpImg.data[idx + 2] = bumpVal;
      bumpImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(colorImg, 0, 0);
  bCtx.putImageData(bumpImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}
