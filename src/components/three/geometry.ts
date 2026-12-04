import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bodyTorso } from "./outfitShape";
import { buildSurface } from "./outfitGeometry";
import {
  FOOT_PROFILE, GOWN_TOP, HEAD_PROFILE, LIMBS, TORSO_PROFILE, TORSO_Z, gownPoint, limbProfile, type P2,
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

/** a slim, slightly curled hand: palm + four fingers + thumb merged into one mesh */
function buildHand(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const palm = lathe(limbProfile(0.1, 0.034, 0.027, 0.004, 0.5), 14);
  palm.applyMatrix4(new THREE.Matrix4().makeScale(1.3, 1, 0.5));
  parts.push(palm);
  [0.07, 0.086, 0.08, 0.06].forEach((len, i) => {
    const f = lathe(limbProfile(len, 0.0095, 0.006, 0, 0.5), 8);
    const T = new THREE.Matrix4().makeTranslation(-0.031 + i * 0.0205, -0.1, 0);
    const R = new THREE.Matrix4().makeRotationX(-0.3 - (i === 1 ? 0.04 : 0));
    f.applyMatrix4(T.multiply(R));
    parts.push(f);
  });
  const th = lathe(limbProfile(0.058, 0.012, 0.007, 0, 0.5), 8);
  const T = new THREE.Matrix4().makeTranslation(0.036, -0.03, 0.006);
  const R = new THREE.Matrix4().makeRotationZ(-0.55).multiply(new THREE.Matrix4().makeRotationX(-0.4));
  th.applyMatrix4(T.multiply(R));
  parts.push(th);
  return mergeGeometries(parts, false) ?? palm;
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
    torso: buildSurface(bodyTorso(), 1),
    gown: buildGown(low ? 96 : 144, low ? 80 : 120),
    ring: new THREE.TorusGeometry(1, 0.2, 14, 56),
    neck: lathe(limbProfile(0.3, 0.048, 0.062, 0.002, 0.5).map(([r, y]) => [r, y + 0.3] as P2), 24),
    head: lathe(HEAD_PROFILE, low ? 32 : 56),
    joint: new THREE.SphereGeometry(1, 24, 18),
    upperArm: lm(LIMBS.upperArm, 0.01, 0.35),
    foreArm: lm(LIMBS.foreArm, 0.012, 0.3),
    hand: buildHand(),
    thigh: lm(LIMBS.thigh, 0.018, 0.4),
    shin: lm(LIMBS.shin, 0.014, 0.35),
    foot: lathe(FOOT_PROFILE, 20),
  };
  return cached;
}

export { GOWN_TOP };
