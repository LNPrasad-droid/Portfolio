/**
 * Point-cloud builders for the hero head.
 *
 * - `proceduralHead()` samples the surface of a stylised head made from
 *   smoothly blended ellipsoids. No assets, used until a portrait exists.
 * A portrait, when set, is shown as an animated photo instead (NeuralHead).
 */

export interface PointCloud {
  positions: Float32Array; // xyz, head roughly fits in y ∈ [-1.25, 1.1]
  colors: Float32Array; // rgb 0..1
  count: number;
}

// ---------------------------------------------------------------------------
// Procedural placeholder
// ---------------------------------------------------------------------------

type V3 = [number, number, number];

function ellipsoid(p: V3, c: V3, r: V3) {
  // Approximate signed distance to an ellipsoid (good enough for sampling)
  const x = (p[0] - c[0]) / r[0];
  const y = (p[1] - c[1]) / r[1];
  const z = (p[2] - c[2]) / r[2];
  const k = Math.sqrt(x * x + y * y + z * z);
  return (k - 1) * Math.min(r[0], r[1], r[2]);
}

function smin(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function headSdf(p: V3) {
  let d = ellipsoid(p, [0, 0.28, -0.06], [0.7, 0.82, 0.86]); // cranium
  d = smin(d, ellipsoid(p, [0, -0.25, 0.14], [0.55, 0.62, 0.6]), 0.3); // face
  d = smin(d, ellipsoid(p, [0, -0.66, 0.2], [0.33, 0.26, 0.36]), 0.3); // chin, tapers the jaw
  d = smin(d, ellipsoid(p, [0, -0.06, 0.7], [0.09, 0.2, 0.13]), 0.1); // nose
  d = smin(d, ellipsoid(p, [-0.64, -0.04, -0.02], [0.08, 0.18, 0.08]), 0.06); // ears
  d = smin(d, ellipsoid(p, [0.64, -0.04, -0.02], [0.08, 0.18, 0.08]), 0.06);
  // neck
  const nx = p[0] / 0.3;
  const nz = (p[2] + 0.04) / 0.3;
  const neck = Math.max(Math.sqrt(nx * nx + nz * nz) * 0.3 - 0.3, Math.abs(p[1] + 1.05) - 0.36);
  d = smin(d, neck, 0.18);
  // shoulders, so it reads as a bust
  d = smin(d, ellipsoid(p, [0, -1.62, -0.05], [1.18, 0.36, 0.52]), 0.32);
  // eye sockets and mouth line carve a little relief
  d = Math.max(d, -ellipsoid(p, [-0.23, 0.02, 0.66], [0.14, 0.07, 0.1]));
  d = Math.max(d, -ellipsoid(p, [0.23, 0.02, 0.66], [0.14, 0.07, 0.1]));
  d = Math.max(d, -ellipsoid(p, [0, -0.42, 0.72], [0.17, 0.025, 0.06]));
  return d;
}

export function proceduralHead(target = 16000): PointCloud {
  const pos: number[] = [];
  const col: number[] = [];
  // monochrome: warm white at the crown fading to grey at the chin
  const signal = [0.55, 0.55, 0.54];
  const violet = [0.96, 0.95, 0.93];
  let guard = 0;
  while (pos.length / 3 < target && guard < target * 400) {
    guard++;
    const p: V3 = [(Math.random() * 2 - 1) * 1.24, Math.random() * 3.1 - 2.0, (Math.random() * 2 - 1) * 0.92];
    if (Math.abs(headSdf(p)) > 0.012) continue;
    pos.push(...p);
    // brighter toward the crown and on the front of the face
    const t = Math.min(1, Math.max(0, (p[1] + 1.9) / 3.0));
    const front = 0.75 + 0.25 * Math.max(0, p[2]);
    col.push(
      (signal[0] * (1 - t) + violet[0] * t) * front,
      (signal[1] * (1 - t) + violet[1] * t) * front,
      (signal[2] * (1 - t) + violet[2] * t) * front,
    );
  }
  return { positions: new Float32Array(pos), colors: new Float32Array(col), count: pos.length / 3 };
}
