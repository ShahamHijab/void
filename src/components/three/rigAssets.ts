import * as THREE from "three";

/**
 * Loader + skeleton builder for the baked mannequin / garment assets in /public/models.
 * (Baked offline by tools/bake — see README.) Each asset is `<name>.json` (manifest) + `<name>.bin` (buffers).
 */
interface Span { 0: number; 1: number }
interface PartInfo { name: string; vertices: number; triangles: number; pos: Span; nrm: Span; uv: Span; si: Span; sw: Span; idx: Span }
interface BoneInfo { name: string; parent: number; pos: number[] }
export interface Manifest { bones: BoneInfo[]; parts: PartInfo[]; bytes: number }
export interface LoadedAsset { name: string; manifest: Manifest; geometries: Record<string, THREE.BufferGeometry> }

const cache = new Map<string, Promise<LoadedAsset>>();

export function loadAsset(name: string): Promise<LoadedAsset> {
  let p = cache.get(name);
  if (!p) {
    p = (async () => {
      const [man, buf] = await Promise.all([
        fetch(`/models/${name}.json`).then((r) => { if (!r.ok) throw new Error(`model ${name}.json ${r.status}`); return r.json() as Promise<Manifest>; }),
        fetch(`/models/${name}.bin`).then((r) => { if (!r.ok) throw new Error(`model ${name}.bin ${r.status}`); return r.arrayBuffer(); }),
      ]);
      const geometries: Record<string, THREE.BufferGeometry> = {};
      for (const part of man.parts) {
        const g = new THREE.BufferGeometry();
        const f32 = (s: Span) => new Float32Array(buf.slice(s[0], s[0] + s[1]));
        const u8 = (s: Span) => new Uint8Array(buf.slice(s[0], s[0] + s[1]));
        g.setAttribute("position", new THREE.BufferAttribute(f32(part.pos), 3));
        g.setAttribute("normal", new THREE.BufferAttribute(f32(part.nrm), 3));
        const uv = f32(part.uv);
        for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i]; // baked with V running top → bottom; three.js wants V up
        g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        g.setAttribute("skinIndex", new THREE.Uint8BufferAttribute(u8(part.si), 4));
        g.setAttribute("skinWeight", new THREE.Uint8BufferAttribute(u8(part.sw), 4, true));
        g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf.slice(part.idx[0], part.idx[0] + part.idx[1])), 1));
        g.computeBoundingSphere();
        geometries[part.name] = g;
      }
      return { name, manifest: man, geometries };
    })();
    p.catch(() => cache.delete(name)); // allow a retry after a failed load
    cache.set(name, p);
  }
  return p;
}

export interface Rig {
  root: THREE.Group;
  bones: Record<string, THREE.Bone>;
  rest: Record<string, THREE.Vector3>;
  skeleton: THREE.Skeleton;
}

/** One skeleton per mannequin instance (geometry is shared, bones are not). */
export function createRig(m: Manifest): Rig {
  const list = m.bones.map((b) => { const bone = new THREE.Bone(); bone.name = b.name; return bone; });
  const bones: Record<string, THREE.Bone> = {};
  const rest: Record<string, THREE.Vector3> = {};
  const root = new THREE.Group();
  m.bones.forEach((b, i) => {
    const pp = b.parent < 0 ? [0, 0, 0] : m.bones[b.parent].pos;
    list[i].position.set(b.pos[0] - pp[0], b.pos[1] - pp[1], b.pos[2] - pp[2]);
    if (b.parent >= 0) list[b.parent].add(list[i]);
    bones[b.name] = list[i];
    rest[b.name] = list[i].position.clone();
  });
  root.add(list[0]);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(list);
  return { root, bones, rest, skeleton };
}
