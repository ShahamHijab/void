/**
 * Pure shape maths for the VOID mannequin (no three.js import so it can be unit-checked).
 * Coordinates: standing pose, feet at y=0, +z is the front of the figure, total height ≈ 3.4.
 */
export type P2 = [number, number]; // [radius, y]

export const HIP_Y = 1.55;
export const TORSO_Z = 0.74; // torso is an ellipse: x = r, z = r * TORSO_Z (slim, but deep enough not to look flat from the side)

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
  [0, 1.44], [0.13, 1.46], [0.215, 1.54], [0.255, 1.68], [0.25, 1.82], [0.2, 2.0],
  [0.168, 2.14], [0.19, 2.3], [0.225, 2.44], [0.255, 2.54], [0.28, 2.62], [0.26, 2.7],
  [0.19, 2.77], [0.11, 2.82], [0.072, 2.87], [0, 2.9],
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
    rz = r * TORSO_Z + 0.06; // clears the bust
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
  upperArm: { len: 0.5, top: 0.06, bot: 0.042 },
  foreArm: { len: 0.46, top: 0.043, bot: 0.03 },
  thigh: { len: 0.74, top: 0.112, bot: 0.066 },
  shin: { len: 0.7, top: 0.066, bot: 0.035 },
};

/** head: a lathe egg with a defined jaw (not a sphere). Centre of the head sits at HEAD.cy. */
export const HEAD = { cy: 3.13, ry: 0.215, rx: 0.15, zScale: 1.15 };
export const HEAD_PROFILE = spline(
  [[0, -0.215], [0.035, -0.208], [0.075, -0.18], [0.108, -0.115], [0.137, -0.03], [0.15, 0.05], [0.142, 0.12], [0.108, 0.18], [0.05, 0.21], [0, 0.216]],
  6,
);
/** arched, pointed foot, bottom(toe) → top(ankle) */
export const FOOT_PROFILE = spline(
  [[0, -0.43], [0.01, -0.42], [0.026, -0.385], [0.04, -0.33], [0.047, -0.26], [0.045, -0.19], [0.04, -0.12], [0.036, -0.05], [0.034, 0.0], [0.03, 0.03], [0, 0.045]],
  5,
);
