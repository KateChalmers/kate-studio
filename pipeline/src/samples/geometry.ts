// Simple parametric garment shapes. These are stand-ins for Kate's CLO exports, not real patterns.

export interface Ring {
  /** Height in metres. */
  y: number;
  /** Half-width (x) and half-depth (z) of the cross-section ellipse, in metres. */
  rx: number;
  rz: number;
  /** Centre offset. */
  cx?: number;
  cz?: number;
  /** Fold depth as a fraction of the radius, and number of folds around. */
  fold?: number;
  folds?: number;
}

export interface MeshData {
  positions: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
}

/** Size of one repeat of the fabric texture, in metres. */
export const TEXTURE_REPEAT_M = 0.016;

/**
 * An open tube through a list of rings (top to bottom), with optional folds that grow toward the hem.
 * UVs are in fabric repeats, so the weave has the same scale on every garment.
 */
export function tube(rings: Ring[], segments = 128, rowsPerSpan = 12): MeshData {
  // Interpolate extra rows with a Catmull-Rom curve through all the rings, so the silhouette is smooth
  // across ring joins (a per-span ease flattens at every ring, which shows up as bands of light).
  const rows: Ring[] = [];
  const at = (i: number) => rings[Math.min(Math.max(i, 0), rings.length - 1)];
  const cr = (p0: number, p1: number, p2: number, p3: number, u: number) =>
    0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  for (let i = 0; i < rings.length - 1; i++) {
    const [r0, r1, r2, r3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < rowsPerSpan; s++) {
      const u = s / rowsPerSpan;
      const curve = (get: (r: Ring) => number) => cr(get(r0), get(r1), get(r2), get(r3), u);
      rows.push({
        y: r1.y + (r2.y - r1.y) * u,
        rx: curve((r) => r.rx),
        rz: curve((r) => r.rz),
        cx: curve((r) => r.cx ?? 0),
        cz: curve((r) => r.cz ?? 0),
        fold: Math.max(0, curve((r) => r.fold ?? 0)),
        folds: r2.folds ?? r1.folds ?? 0,
      });
    }
  }
  rows.push({ cx: 0, cz: 0, fold: 0, folds: 0, ...rings[rings.length - 1] });

  const cols = segments + 1;
  const positions = new Float32Array(rows.length * cols * 3);
  const uvs = new Float32Array(rows.length * cols * 2);
  let vAccum = 0;
  let prevY = rows[0].y;

  rows.forEach((r, j) => {
    vAccum += Math.abs(prevY - r.y);
    prevY = r.y;
    const circumference = Math.PI * (3 * (r.rx + r.rz) - Math.sqrt((3 * r.rx + r.rz) * (r.rx + 3 * r.rz)));
    for (let i = 0; i < cols; i++) {
      const theta = (i / segments) * Math.PI * 2;
      const wave = 1 + (r.fold ?? 0) * Math.sin(theta * (r.folds ?? 0) + j * 0.015);
      const k = (j * cols + i) * 3;
      positions[k] = (r.cx ?? 0) + Math.cos(theta) * r.rx * wave;
      positions[k + 1] = r.y;
      positions[k + 2] = (r.cz ?? 0) + Math.sin(theta) * r.rz * wave;
      uvs[(j * cols + i) * 2] = ((i / segments) * circumference) / TEXTURE_REPEAT_M;
      uvs[(j * cols + i) * 2 + 1] = vAccum / TEXTURE_REPEAT_M;
    }
  });

  const indices = new Uint32Array((rows.length - 1) * segments * 6);
  let n = 0;
  for (let j = 0; j < rows.length - 1; j++) {
    for (let i = 0; i < segments; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      // Counter-clockwise seen from outside, so computed normals face outward.
      indices.set([a, b, c, b, d, c], n);
      n += 6;
    }
  }
  return { positions, uvs, indices };
}

/** A flat strap swept along a polyline (for shoulder straps and ties). */
export function strap(path: [number, number, number][], width = 0.018, steps = 24): MeshData {
  const pts: [number, number, number][] = [];
  for (let s = 0; s <= steps; s++) {
    // Catmull-Rom through the control points.
    const t = (s / steps) * (path.length - 1);
    const i = Math.min(Math.floor(t), path.length - 2);
    const u = t - i;
    const p0 = path[Math.max(i - 1, 0)];
    const p1 = path[i];
    const p2 = path[i + 1];
    const p3 = path[Math.min(i + 2, path.length - 1)];
    const cr = (k: 0 | 1 | 2) =>
      0.5 *
      (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u);
    pts.push([cr(0), cr(1), cr(2)]);
  }
  const positions = new Float32Array(pts.length * 2 * 3);
  const uvs = new Float32Array(pts.length * 2 * 2);
  let len = 0;
  pts.forEach((p, s) => {
    if (s > 0) len += Math.hypot(p[0] - pts[s - 1][0], p[1] - pts[s - 1][1], p[2] - pts[s - 1][2]);
    // Width runs along x (straps sit on the shoulders, left to right).
    positions.set([p[0] - width / 2, p[1], p[2], p[0] + width / 2, p[1], p[2]], s * 6);
    uvs.set([0, len / TEXTURE_REPEAT_M, width / TEXTURE_REPEAT_M, len / TEXTURE_REPEAT_M], s * 4);
  });
  const indices = new Uint32Array((pts.length - 1) * 6);
  for (let s = 0; s < pts.length - 1; s++) {
    const a = s * 2;
    indices.set([a, a + 2, a + 1, a + 1, a + 2, a + 3], s * 6);
  }
  return { positions, uvs, indices };
}
