import * as THREE from "three";
import {
  GOWN_TOP, LIMBS, TORSO_PROFILE, TORSO_Z, gownPoint, limbProfile, type P2,
} from "./shape";

function lathe(points: P2[], seg: number) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}

function buildGown(cols: number, rows: number) {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    for (let i = 0; i < cols; i++) {
      const th = (i / cols) * Math.PI * 2;
      const p = gownPoint(th, v);
      pos.push(p[0], p[1], p[2]);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * cols + i;
      const b = j * cols + ((i + 1) % cols);
      const c = (j + 1) * cols + i;
      const d = (j + 1) * cols + ((i + 1) % cols);
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();

  // make sure normals point away from the body axis; flip the winding if not
  const n = g.getAttribute("normal");
  const p = g.getAttribute("position");
  let dot = 0;
  for (let i = 0; i < n.count; i += 7) dot += n.getX(i) * p.getX(i) + n.getZ(i) * p.getZ(i);
  if (dot < 0) {
    for (let i = 0; i < idx.length; i += 3) {
      const t = idx[i + 1];
      idx[i + 1] = idx[i + 2];
      idx[i + 2] = t;
    }
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
}

export interface MannequinGeometry {
  torso: THREE.BufferGeometry;
  gown: THREE.BufferGeometry;
  ring: THREE.BufferGeometry;
  neck: THREE.BufferGeometry;
  head: THREE.BufferGeometry;
  joint: THREE.BufferGeometry;
  upperArm: THREE.BufferGeometry;
  foreArm: THREE.BufferGeometry;
  hand: THREE.BufferGeometry;
  thigh: THREE.BufferGeometry;
  shin: THREE.BufferGeometry;
  foot: THREE.BufferGeometry;
}

let cached: MannequinGeometry | null = null;
let cachedKey = "";

export function getMannequinGeometry(low = false): MannequinGeometry {
  // keyed on the shape constants so editing shape.ts never serves a stale mesh (dev hot-reload)
  const key = `${low}|${TORSO_Z}|${TORSO_PROFILE.length}`;
  if (cached && cachedKey === key) return cached;
  cachedKey = key;
  const seg = low ? 40 : 72;
  const lm = (l: { len: number; top: number; bot: number }, bulge?: number, at?: number) =>
    lathe(limbProfile(l.len, l.top, l.bot, bulge, at), low ? 18 : 28);
  cached = {
    torso: lathe(TORSO_PROFILE, seg),
    gown: buildGown(low ? 96 : 144, low ? 80 : 120),
    ring: new THREE.TorusGeometry(1, 0.2, 14, 56),
    neck: lathe(limbProfile(0.3, 0.058, 0.07, 0.004, 0.5).map(([r, y]) => [r, y + 0.3] as P2), 24),
    head: new THREE.SphereGeometry(1, low ? 32 : 56, low ? 24 : 40),
    joint: new THREE.SphereGeometry(1, 24, 18),
    upperArm: lm(LIMBS.upperArm, 0.01, 0.35),
    foreArm: lm(LIMBS.foreArm, 0.012, 0.3),
    hand: lathe(limbProfile(0.17, 0.038, 0.012, 0.012, 0.6), 18),
    thigh: lm(LIMBS.thigh, 0.018, 0.4),
    shin: lm(LIMBS.shin, 0.014, 0.65),
    // a long, pointed foot on a stiletto-style pitch
    foot: lathe(limbProfile(0.4, 0.05, 0.008, 0.006, 0.4), 20),
  };
  return cached;
}

export { GOWN_TOP };
