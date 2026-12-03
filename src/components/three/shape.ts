/**
 * Pure shape maths for the VOID mannequin (no three.js import so it can be unit-checked).
 * Coordinates: standing pose, feet at y=0, +z is the front of the figure, total height ≈ 3.4.
 */
export type P2 = [number, number]; // [radius, y]

export const HIP_Y = 1.55;
export const TORSO_Z = 0.68; // torso is an ellipse: x = r, z = r * TORSO_Z

/** Uniform Catmull-Rom through 2D points, `per` samples per segment. */
export function spline(pts: P2[], per = 8): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    for (let s = 0; s < per; s++) {
      const t = s / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([Math.max(0, f(p0[0], p1[0], p2[0], p3[0])), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Torso silhouette, bottom → top (required order for outward lathe normals). */
export const TORSO_KEYS: P2[] = [
  [0, 1.44], [0.14, 1.46], [0.23, 1.54], [0.275, 1.68], [0.27, 1.82], [0.215, 2.0],
  [0.188, 2.14], [0.212, 2.3], [0.246, 2.44], [0.238, 2.56], [0.19, 2.68], [0.105, 2.78],
  [0.07, 2.86], [0, 2.9],
];
export const TORSO_PROFILE = spline(TORSO_KEYS, 7);

export function torsoR(y: number): number {
  const p = TORSO_PROFILE;
  if (y <= p[0][1]) return p[0][0];
  for (let i = 1; i < p.length; i++) {
    if (y <= p[i][1]) {
      const a = p[i - 1];
      const b = p[i];
      const t = (y - a[1]) / Math.max(1e-6, b[1] - a[1]);
      return a[0] + (b[0] - a[0]) * t;
    }
  }
  return p[p.length - 1][0];
}

/** Sculptural mantle that drapes over the shoulders. */
export const MANTLE_KEYS: P2[] = [
  [0.12, 2.95], [0.15, 2.85], [0.23, 2.76], [0.34, 2.69], [0.43, 2.62], [0.47, 2.55], [0.46, 2.5],
];
export const MANTLE_PROFILE = spline(MANTLE_KEYS, 8);

export const GOWN_TOP = 2.56;
const SKIRT_START = 1.62;

export function hemY(theta: number): number {
  // short at the front-right, long sweeping train behind
  return 0.12 + 0.5 * (0.5 + 0.5 * Math.cos(theta)) + 0.12 * Math.sin(theta);
}

/** Gown vertex for column angle theta and row v∈[0,1]. */
export function gownPoint(theta: number, v: number): [number, number, number] {
  const y = GOWN_TOP + (hemY(theta) - GOWN_TOP) * v;
  let rx: number;
  let rz: number;
  if (y >= SKIRT_START) {
    const r = torsoR(y);
    rx = r + 0.03;
    rz = r * TORSO_Z + 0.03;
  } else {
    const rHip = torsoR(SKIRT_START);
    const s = (SKIRT_START - y) / 1.27;
    const flare = Math.pow(Math.max(s, 0), 2.2);
    const flute = (Math.sin(theta * 10 + s * 4) * 0.04 + Math.sin(theta * 17 - s * 3) * 0.012) * flare;
    const R = rHip + (0.72 - rHip) * flare + flute;
    const zs = TORSO_Z + (1 - TORSO_Z) * Math.min(1, s * 1.2);
    rx = R + 0.03;
    rz = R * zs + 0.03;
  }
  return [Math.sin(theta) * rx, y, Math.cos(theta) * rz];
}

/** Tapered limb silhouette hanging from y=0 to y=-len. bottom → top. */
export function limbProfile(len: number, rTop: number, rBot: number, bulge = 0.012, bulgeAt = 0.3): P2[] {
  const pts: P2[] = [];
  pts.push([0, -len - rBot * 0.7]);
  pts.push([rBot * 0.55, -len - rBot * 0.5]);
  pts.push([rBot * 0.92, -len - rBot * 0.2]);
  const n = 12;
  for (let i = 0; i <= n; i++) {
    const t = i / n; // 0 bottom → 1 top
    const b = Math.exp(-Math.pow((t - (1 - bulgeAt)) / 0.28, 2)) * bulge;
    pts.push([rBot + (rTop - rBot) * t + b, -len + len * t]);
  }
  pts.push([rTop * 0.92, rTop * 0.2]);
  pts.push([rTop * 0.55, rTop * 0.5]);
  pts.push([0, rTop * 0.7]);
  return pts;
}

export const LIMBS = {
  upperArm: { len: 0.5, top: 0.075, bot: 0.056 },
  foreArm: { len: 0.46, top: 0.056, bot: 0.04 },
  thigh: { len: 0.74, top: 0.125, bot: 0.078 },
  shin: { len: 0.7, top: 0.078, bot: 0.042 },
};
