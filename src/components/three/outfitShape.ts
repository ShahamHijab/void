/**
 * Pure garment maths for the three runway looks (no three.js import → unit-checkable).
 * Conventions (same as shape.ts): standing pose, +z = front, θ=0 is front-centre.
 * Every surface is function(u, v) → [x, y, z] with u∈[0,1] around, v∈[0,1] top → bottom.
 * Closed garments put FRONT-CENTRE at u=.5 so textures are authored with the front in the middle.
 */
import { TORSO_PROFILE, TORSO_Z, spline, torsoR } from "./shape";

export type Pt = [number, number, number];
export interface Surf {
  cols: number;
  rows: number;
  closed: boolean;
  point: (u: number, v: number) => Pt;
  /** return true to leave a hole (e.g. the face opening in the hijab) */
  skip?: (u: number, v: number, p: Pt) => boolean;
}

const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ring = (th: number, y: number, rx: number, rz: number): Pt => [Math.sin(th) * rx, y, Math.cos(th) * rz];
/** closed garments: front-centre at u = .5 */
const thetaClosed = (u: number) => (u - 0.5) * TAU;
/** body half-width / half-depth at height y (clamped below the hip so skirts get a sensible start) */
const bx = (y: number) => torsoR(clamp(y, 1.6, 2.7));
const bz = (y: number) => bx(y) * TORSO_Z;

/* ───────────────────────── hijab ───────────────────────── */
/** [radius, y] bottom → top, smoothed with a spline so the head has no stepped ridges */
const HJ_PROFILE = spline(
  [[0.27, 2.74], [0.185, 2.8], [0.118, 2.86], [0.105, 2.93], [0.13, 3.0], [0.162, 3.07], [0.19, 3.17], [0.196, 3.24], [0.165, 3.3], [0.1, 3.35], [0.02, 3.38]],
  12,
);
function hjR(y: number) {
  const p = HJ_PROFILE;
  if (y <= p[0][1]) return p[0][0];
  for (let i = 1; i < p.length; i++) {
    if (y <= p[i][1]) {
      const t = (y - p[i - 1][1]) / Math.max(1e-6, p[i][1] - p[i - 1][1]);
      return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t;
    }
  }
  return p[p.length - 1][0];
}
export const HIJAB_TOP = 3.38;
export const HIJAB_BOTTOM = 2.74; // stops at the neck: it must never cover the garment below
export function hijab(): Surf {
  const faceHalf = (y: number) => {
    const t = (y - 3.14) / 0.2;
    return Math.abs(t) >= 1 ? 0 : 0.64 * Math.sqrt(1 - t * t);
  };
  return {
    cols: 72, rows: 56, closed: true,
    point: (u, v) => {
      const y = lerp(HIJAB_TOP, HIJAB_BOTTOM, v);
      const rx = hjR(y);
      const zr = lerp(0.9, 1.16, smooth(2.78, 3.02, y));
      return ring(thetaClosed(u), y, rx, rx * zr);
    },
    // cut an oval so the mannequin's face shows through; only above the chin
    skip: (u, _v, p) => p[1] > 2.9 && Math.abs(thetaClosed(u)) < faceHalf(p[1]),
  };
}

/* ───────────────────────── LOOK 001 — open abaya ───────────────────────── */
export const ABAYA = { top: 2.68, hem: 0.07, hemR: 0.8 };
const abayaYokeBottom = (th: number) => 2.02 - 0.28 * Math.abs(Math.cos(th));
function abayaRadius(y: number): [number, number] {
  // LOOSE: hangs straight from the shoulders and ignores the waist, widening gently to the hip,
  // then flaring into a full A-line. It never hugs the body (always clear of it by a wide margin).
  const shoulder = 0.34;
  const hip = 0.45;
  let R: number;
  if (y >= 1.6) {
    const t = smooth(0, 1, (ABAYA.top - y) / (ABAYA.top - 1.6));
    R = lerp(shoulder, hip, t);
  } else {
    const s = clamp((1.6 - y) / (1.6 - ABAYA.hem), 0, 1.1);
    R = hip + (ABAYA.hemR - hip) * Math.pow(s, 1.3);
  }
  const rx = Math.max(R, bx(y) + 0.09);
  const rz = Math.max(R * (y >= 1.6 ? 0.8 : lerp(0.8, 1, clamp((1.6 - y) / 1.5))), bz(y) + 0.09);
  return [rx, rz];
}
const abayaGap = (v: number) => 0.06 + 0.2 * v; // front opening widens toward the hem

export function abayaYoke(): Surf {
  return {
    cols: 72, rows: 22, closed: false,
    point: (u, v) => {
      const g = 0.06;
      const th = g + (TAU - 2 * g) * u;
      const y = lerp(ABAYA.top, abayaYokeBottom(th), v);
      const [rx, rz] = abayaRadius(y);
      return ring(th, y, rx + 0.012, rz + 0.012);
    },
  };
}
export function abayaSkirt(): Surf {
  return {
    cols: 96, rows: 70, closed: false,
    point: (u, v) => {
      const g = abayaGap(v);
      const th = g + (TAU - 2 * g) * u;
      const y = lerp(abayaYokeBottom(th), ABAYA.hem, v);
      const [rx, rz] = abayaRadius(y);
      const s = clamp((1.6 - y) / 1.53, 0, 1);
      const fold = Math.sin(th * 14) * 0.014 * Math.pow(s, 1.2);
      return ring(th, y, rx + fold, rz + fold);
    },
  };
}
/** wide kimono sleeve segments, local to the arm / forearm group (hang along -y) */
export function abayaSleeve(fore: boolean): Surf {
  const L = fore ? 0.5 : 0.56;
  return {
    cols: 40, rows: 12, closed: true,
    point: (u, v) => {
      const y = lerp(0.06, -L, v);
      const r = fore ? lerp(0.19, 0.235, v) : lerp(0.16, 0.2, v);
      const th = thetaClosed(u);
      return ring(th, y, r, r * 0.92);
    },
  };
}

/* ───────────────────────── LOOK 002 — cropped shirt + patchwork maxi ───────────────────────── */
export const BLOUSE = { top: 2.68, hem: 1.98 };
export function blouse(): Surf {
  return {
    cols: 72, rows: 16, closed: true,
    point: (u, v) => {
      const y = lerp(BLOUSE.top, BLOUSE.hem, v);
      const flare = 0.03 * v;
      return ring(thetaClosed(u), y, bx(y) + 0.075 + flare, bz(y) + 0.07 + flare);
    },
  };
}
export function collar(): Surf {
  return { cols: 36, rows: 3, closed: true, point: (u, v) => ring(thetaClosed(u), lerp(2.93, 2.8, v), 0.1, 0.1) };
}
export const SKIRT = { top: 2.02, hem: 0.3, hemR: 0.66 };
export function patchSkirt(): Surf {
  return {
    cols: 96, rows: 64, closed: true,
    point: (u, v) => {
      const th = thetaClosed(u);
      const hem = SKIRT.hem + 0.05 * Math.sin(th);
      const y = lerp(SKIRT.top, hem, v);
      const r0 = bx(1.8) + 0.07;
      const s = clamp((1.8 - y) / (1.8 - SKIRT.hem), 0, 1.05);
      const R = y > 1.8 ? bx(y) + 0.07 : r0 + (SKIRT.hemR - r0) * Math.pow(s, 1.1);
      const zs = y > 1.8 ? TORSO_Z + 0.04 : lerp(0.92, 1, s);
      return ring(th, y, R, (y > 1.8 ? bz(y) + 0.07 : R * zs));
    },
  };
}
/** zig-zag sleeve (local to arm group). `fore` selects the bell that carries the spikes */
export function zigzagSleeve(fore: boolean): Surf {
  const L = fore ? 0.5 : 0.56;
  return {
    cols: 40, rows: 44, closed: true,
    point: (u, v) => {
      const y = lerp(0.06, -L, v);
      const th = thetaClosed(u);
      let r = fore ? lerp(0.115, 0.15, v) : lerp(0.112, 0.118, v);
      const teeth = fore ? 6 : 4;
      const ramp = (v * teeth) % 1; // grows outward, then snaps back → a spike pointing down
      const edge = Math.pow(Math.abs(Math.sin(th)), 2); // only on the left/right silhouette edges
      const start = fore ? smooth(0.04, 0.2, v) : smooth(0.18, 0.45, v);
      r += ramp * 0.07 * edge * start;
      return ring(th, y, r, r);
    },
  };
}

/* ───────────────────────── LOOK 003 — asymmetric tunic + wide-leg pants ───────────────────────── */
function tunicHem(th: number) {
  // cropped just under the waist; only narrow points drop toward the hip (front-left and back)
  const front = Math.pow(Math.max(0, Math.cos(th + 0.35)), 12);
  const back = Math.pow(Math.max(0, -Math.cos(th - 0.15)), 12);
  return 1.96 - 0.24 * front - 0.22 * back;
}
const tunicYoke = (th: number) => 2.4 - 0.13 * Math.cos(th - 0.5);
export function tunic(): Surf {
  return {
    cols: 96, rows: 60, closed: true,
    point: (u, v) => {
      const th = thetaClosed(u);
      const y = lerp(2.66, tunicHem(th), v);
      const s = clamp((2.0 - y) / 0.4, 0, 1);
      const rx = bx(y) + 0.062 + 0.03 * s;
      const rz = bz(y) + 0.062 + 0.04 * s;
      return ring(th, y, rx, rz);
    },
  };
}
export function tunicYokeSurf(): Surf {
  return {
    cols: 72, rows: 14, closed: true,
    point: (u, v) => {
      const th = thetaClosed(u);
      const y = lerp(2.72, tunicYoke(th), v);
      return ring(th, y, bx(y) + 0.082, bz(y) + 0.078);
    },
  };
}
/** puffed print upper sleeve (arm-local) */
export function puffSleeve(): Surf {
  return {
    cols: 36, rows: 16, closed: true,
    point: (u, v) => {
      const th = thetaClosed(u);
      const L = 0.46 + 0.14 * Math.pow(Math.max(0, Math.cos(th - 0.6)), 4); // pointed lower edge
      const y = lerp(0.07, -L, v);
      const r = 0.095 + 0.07 * Math.sin(Math.PI * Math.pow(v, 0.8)) * (1 - 0.35 * v);
      return ring(th, y, r, r);
    },
  };
}
/** flared cream forearm sleeve with a pointed hem (fore-local) */
export function pointSleeve(): Surf {
  return {
    cols: 40, rows: 22, closed: true,
    point: (u, v) => {
      const th = thetaClosed(u);
      const L = 0.42 + 0.17 * Math.pow(Math.max(0, Math.cos(th - 2.2)), 3);
      const y = lerp(0.04, -L, v);
      const t = clamp(-y / 0.55);
      const r = 0.1 + 0.1 * Math.pow(t, 1.15);
      return ring(th, y, r, r);
    },
  };
}
/** trouser leg segments, leg-local (hang along -y) */
export function pantsThigh(wide: boolean): Surf {
  return {
    cols: 36, rows: 10, closed: true,
    point: (u, v) => {
      const y = lerp(0.04, -0.76, v);
      const r = wide ? lerp(0.165, 0.2, v) : lerp(0.15, 0.115, v);
      return ring(thetaClosed(u), y, r, r);
    },
  };
}
export function pantsShin(wide: boolean): Surf {
  return {
    cols: 36, rows: 12, closed: true,
    point: (u, v) => {
      const y = lerp(0.04, -0.62, v);
      const r = wide ? lerp(0.2, 0.285, Math.pow(v, 1.2)) : lerp(0.115, 0.1, v);
      return ring(thetaClosed(u), y, r, r);
    },
  };
}

/* ───────────────────────── the mannequin's own torso (bust, back and hips are not a plain ellipse) ───────────────────────── */
const g = (y: number, c: number, w: number) => Math.exp(-Math.pow((y - c) / w, 2));
export function torsoDepth(y: number, front: boolean) {
  const base = torsoR(y) * TORSO_Z;
  return front
    ? base + 0.045 * g(y, 2.38, 0.11) - 0.012 * g(y, 1.95, 0.15) // bust, flat stomach
    : base + 0.05 * g(y, 1.64, 0.13) + 0.02 * g(y, 2.48, 0.12); // hips/seat, shoulder blades
}
const TORSO_ROWS = [...TORSO_PROFILE].reverse(); // top → bottom
export function bodyTorso(): Surf {
  return {
    cols: 72, rows: TORSO_ROWS.length - 1, closed: true,
    point: (u, v) => {
      const [r, y] = TORSO_ROWS[Math.round(v * (TORSO_ROWS.length - 1))];
      const th = thetaClosed(u);
      const w = smooth(-0.35, 0.35, Math.cos(th)); // 1 = front, 0 = back
      const rz = r < 0.002 ? 0 : lerp(torsoDepth(y, false), torsoDepth(y, true), w);
      return ring(th, y, r, rz);
    },
  };
}

/** high-waisted trouser body: waist → crotch. Its lower ellipse matches the two thighs side by side,
 *  so legs grow out of it as one garment instead of looking like separate tubes. */
export function pantsHip(): Surf {
  return {
    cols: 56, rows: 16, closed: true,
    point: (u, v) => {
      const y = lerp(2.06, 1.3, v);
      const t = smooth(1.72, 1.3, y); // 0 at the hips → 1 at the crotch
      const rx = lerp(bx(y) + 0.045, 0.3, t);
      const rz = lerp(bz(y) + 0.045 + 0.045 * g(y, 1.64, 0.15), 0.185, t);
      return ring(thetaClosed(u), y, rx, rz);
    },
  };
}
