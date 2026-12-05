import { encodePngRgb } from './png.ts';

/**
 * A tiling plain-weave normal map with slubs (thicker, irregular threads, as in linen and hemp).
 * Deterministic: the same seed always gives the same image.
 */
export function weaveNormalMap(size = 256, threads = 16, seed = 7): Uint8Array {
  let s = seed;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  // Slub thickness varies per crossing, not per whole thread, so repeats don't line up into visible stripes.
  const warpSlub = Array.from({ length: threads * threads }, () => 0.85 + rand() * 0.3);
  const weftSlub = Array.from({ length: threads * threads }, () => 0.85 + rand() * 0.3);

  const cell = size / threads;
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tx = Math.floor(x / cell);
      const ty = Math.floor(y / cell);
      const fx = (x % cell) / cell;
      const fy = (y % cell) / cell;
      const warpOnTop = (tx + ty) % 2 === 0;
      // Each thread is a rounded ridge; the one on top at this crossing sits higher.
      const warp = Math.sin(fx * Math.PI) * warpSlub[ty * threads + tx] * (warpOnTop ? 1 : 0.55);
      const weft = Math.sin(fy * Math.PI) * weftSlub[ty * threads + tx] * (warpOnTop ? 0.55 : 1);
      height[y * size + x] = Math.max(warp, weft);
    }
  }

  const rgb = new Uint8Array(size * size * 3);
  const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)];
  const strength = 2.2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const k = (y * size + x) * 3;
      rgb[k] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      rgb[k + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      rgb[k + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
    }
  }
  return encodePngRgb(size, size, rgb);
}
