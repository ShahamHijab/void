import * as THREE from "three";
import * as S from "./outfitShape";

/** Turn a parametric surface into an indexed BufferGeometry with UVs, outward normals and a seamless wrap. */
export function buildSurface(spec: S.Surf, detail = 1): THREE.BufferGeometry {
  const C = Math.max(8, Math.round(spec.cols * detail));
  const R = Math.max(3, Math.round(spec.rows * detail));
  const nc = C + 1; // closed surfaces duplicate the seam column so UVs run 0..1
  const pos: number[] = [];
  const uv: number[] = [];
  for (let j = 0; j <= R; j++) {
    for (let i = 0; i < nc; i++) {
      const u = i / C;
      const v = j / R;
      const p = spec.point(u, v);
      pos.push(p[0], p[1], p[2]);
      uv.push(u, 1 - v);
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < R; j++) {
    for (let i = 0; i < C; i++) {
      if (spec.skip) {
        const uc = (i + 0.5) / C;
        const vc = (j + 0.5) / R;
        if (spec.skip(uc, vc, spec.point(uc, vc))) continue;
      }
      const a = j * nc + i;
      const b = a + 1;
      const c = (j + 1) * nc + i;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();

  // orient normals away from the garment's vertical axis; flip winding if needed
  const n = g.getAttribute("normal");
  const p = g.getAttribute("position");
  let dot = 0;
  for (let i = 0; i < n.count; i += 5) dot += n.getX(i) * p.getX(i) + n.getZ(i) * p.getZ(i);
  if (dot < 0) {
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  // average the duplicated seam columns so lighting is continuous around the wrap
  if (spec.closed) {
    for (let j = 0; j <= R; j++) {
      const a = j * nc;
      const b = a + C;
      const x = n.getX(a) + n.getX(b);
      const y = n.getY(a) + n.getY(b);
      const z = n.getZ(a) + n.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l);
      n.setXYZ(b, x / l, y / l, z / l);
    }
    n.needsUpdate = true;
  }
  return g;
}

export interface OutfitGeometry {
  hijab: THREE.BufferGeometry;
  abayaYoke: THREE.BufferGeometry;
  abayaSkirt: THREE.BufferGeometry;
  abayaSleeveU: THREE.BufferGeometry;
  abayaSleeveF: THREE.BufferGeometry;
  blouse: THREE.BufferGeometry;
  collar: THREE.BufferGeometry;
  patchSkirt: THREE.BufferGeometry;
  zzU: THREE.BufferGeometry;
  zzF: THREE.BufferGeometry;
  tunic: THREE.BufferGeometry;
  tunicYoke: THREE.BufferGeometry;
  puff: THREE.BufferGeometry;
  pointSleeve: THREE.BufferGeometry;
  pantsThighWide: THREE.BufferGeometry;
  pantsShinWide: THREE.BufferGeometry;
  pantsThighSlim: THREE.BufferGeometry;
  pantsShinSlim: THREE.BufferGeometry;
  pantsHip: THREE.BufferGeometry;
}

let cache: OutfitGeometry | null = null;
let cacheKey = "";

export function getOutfitGeometry(low: boolean): OutfitGeometry {
  const key = String(low);
  if (cache && cacheKey === key) return cache;
  cacheKey = key;
  const d = low ? 0.62 : 1;
  cache = {
    hijab: buildSurface(S.hijab(), d),
    abayaYoke: buildSurface(S.abayaYoke(), d),
    abayaSkirt: buildSurface(S.abayaSkirt(), d),
    abayaSleeveU: buildSurface(S.abayaSleeve(false), d),
    abayaSleeveF: buildSurface(S.abayaSleeve(true), d),
    blouse: buildSurface(S.blouse(), d),
    collar: buildSurface(S.collar(), d),
    patchSkirt: buildSurface(S.patchSkirt(), d),
    zzU: buildSurface(S.zigzagSleeve(false), d),
    zzF: buildSurface(S.zigzagSleeve(true), d),
    tunic: buildSurface(S.tunic(), d),
    tunicYoke: buildSurface(S.tunicYokeSurf(), d),
    puff: buildSurface(S.puffSleeve(), d),
    pointSleeve: buildSurface(S.pointSleeve(), d),
    pantsThighWide: buildSurface(S.pantsThigh(true), d),
    pantsShinWide: buildSurface(S.pantsShin(true), d),
    pantsThighSlim: buildSurface(S.pantsThigh(false), d),
    pantsShinSlim: buildSurface(S.pantsShin(false), d),
    pantsHip: buildSurface(S.pantsHip(), d),
  };
  return cache;
}
