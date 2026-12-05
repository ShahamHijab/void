"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { PRESETS, type OutfitId, type PresetId } from "@/lib/presets";
import { createLiquid, stepLiquid } from "./liquid";
import { createFabrics } from "./fabrics";
import { createRig, loadAsset, type LoadedAsset } from "./rigAssets";

export interface MannequinProps {
  preset: PresetId;
  melt?: number;
  motion?: boolean;
  low?: boolean;
  /** 0 = standing contrapposto, 1 = full runway stride */
  walk?: MutableRefObject<number>;
  /** gait phase in radians (if omitted the figure idles on its own clock) */
  phase?: MutableRefObject<number>;
  /** let the head follow the pointer and ripple the surface on hover */
  interactive?: boolean;
  /** which garment is worn: the concept gown or one of the three designs */
  outfit?: OutfitId;
  /** true = show the designer's real fabrics; false = cast the garment in the liquid `preset` */
  fabric?: boolean;
}

/** shorter strides for long skirts so legs don't push through the hem */
const STRIDE: Record<OutfitId, number> = { gown: 0.5, abaya: 0.32, patchwork: 0.38, tunic: 0.4 };

/** parts that hang from the torso/hips use the garment shader (with cloth folds); limb parts use the calmer body shader */
const TORSO_PARTS = new Set(["gown", "yoke", "skirt", "blouse", "tunic", "inner", "pantsTop"]);

function useAsset(name: string): LoadedAsset | null {
  const [asset, setAsset] = useState<LoadedAsset | null>(null);
  useEffect(() => {
    let alive = true;
    setAsset(null);
    loadAsset(name).then((a) => { if (alive) setAsset(a); }).catch((e) => console.warn("[VOID] could not load model", name, e));
    return () => { alive = false; };
  }, [name]);
  return asset;
}

interface Entry { name: string; mesh: THREE.SkinnedMesh; from: "shared" | "outfit" }

export function Mannequin({
  preset, melt = 0.4, motion = true, walk, phase, interactive = false, outfit = "gown", fabric = false,
}: MannequinProps) {
  const useFabric = fabric && outfit !== "gown";
  const shared = useAsset("shared");
  const outAsset0 = useAsset(outfit);
  const outAsset = outAsset0 && outAsset0.name === outfit ? outAsset0 : null;

  // liquid shaders (chrome / glass / gold …) and the designer's real fabrics
  const body = useMemo(() => createLiquid("body", PRESETS[preset]), []); // eslint-disable-line react-hooks/exhaustive-deps
  const garment = useMemo(() => createLiquid("garment", PRESETS[preset]), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { body.material.dispose(); garment.material.dispose(); }, [body, garment]);
  const fm = useMemo(() => createFabrics(outfit), [outfit]);
  useEffect(() => () => { Object.values(fm).forEach((m) => m.dispose()); }, [fm]);

  const rig = useMemo(() => (shared ? createRig(shared.manifest) : null), [shared]);
  const entries = useRef<Entry[]>([]);
  const clock = useRef(0);
  const headLook = useRef({ x: 0, y: 0 });

  // build / rebuild the skinned meshes whenever the rig or the worn garment changes
  useEffect(() => {
    if (!rig || !shared) return;
    const made: Entry[] = [];
    const add = (asset: LoadedAsset, from: Entry["from"]) => {
      for (const p of asset.manifest.parts) {
        const mesh = new THREE.SkinnedMesh(asset.geometries[p.name], body.material);
        mesh.frustumCulled = false;
        mesh.name = p.name;
        rig.root.add(mesh);
        mesh.bind(rig.skeleton, new THREE.Matrix4());
        made.push({ name: p.name, mesh, from });
      }
    };
    add(shared, "shared");
    if (outAsset) add(outAsset, "outfit");
    entries.current = made;
    return () => { made.forEach((e) => rig.root.remove(e.mesh)); entries.current = []; };
  }, [rig, shared, outAsset, body]);

  useFrame((state, dt) => {
    if (motion) clock.current += dt;
    const t = clock.current;
    const p = PRESETS[preset];
    stepLiquid(body, useFabric ? PRESETS.porcelain : p, melt, dt, t, motion);
    stepLiquid(garment, p, melt, dt, t, motion);
    if (!rig) return;

    // ── pick the right material for each part
    const hidePersonal = outfit === "gown";
    for (const e of entries.current) {
      let want: THREE.Material;
      if (useFabric && fm[e.name]) want = fm[e.name];
      else want = TORSO_PARTS.has(e.name) ? garment.material : body.material;
      if (e.mesh.material !== want) e.mesh.material = want;
      e.mesh.visible = !(hidePersonal && (e.name === "hijab" || e.name === "shoe"));
    }

    // ── pose the skeleton
    const w = walk ? walk.current : 0;
    const ph = phase ? phase.current : t * 2.3;
    const s = Math.sin(ph);
    const c = Math.cos(ph);
    const idle = 1 - w;
    const breathe = motion ? Math.sin(t * 0.9) : 0;
    const b = rig.bones;
    const r = rig.rest;
    const stride = STRIDE[outfit] * w;

    b.root.position.y = r.root.y - Math.abs(c) * 0.035 * w + breathe * 0.004;
    b.spine.rotation.z = 0.055 * idle + s * 0.05 * w;
    b.spine.rotation.y = -0.06 * idle + s * 0.13 * w + (motion && interactive ? state.pointer.x * 0.05 : 0);

    const px = motion && interactive ? state.pointer.x : 0;
    const py = motion && interactive ? state.pointer.y : 0;
    const k = Math.min(1, dt * 4);
    headLook.current.x += (px * 0.55 - headLook.current.x) * k;
    headLook.current.y += (-py * 0.22 + 0.04 - headLook.current.y) * k;
    b.head.rotation.y = headLook.current.x;
    b.head.rotation.x = headLook.current.y;
    b.head.rotation.z = -0.05 * idle + breathe * 0.01;

    // legs (rotation.x > 0 swings the foot backwards)
    b.hipL.rotation.x = -s * stride - 0.07 * idle;
    b.hipR.rotation.x = s * stride + 0.02 * idle;
    b.hipL.position.x = r.hipL.x - 0.03 * w;
    b.hipR.position.x = r.hipR.x + 0.03 * w;
    b.kneeL.rotation.x = Math.max(0, c) * 0.75 * w + 0.12 * idle;
    b.kneeR.rotation.x = Math.max(0, -c) * 0.75 * w + 0.01 * idle;

    // arms swing against the legs; elbows stay soft
    b.armL.rotation.x = s * 0.3 * w + breathe * 0.01;
    b.armR.rotation.x = -s * 0.3 * w - breathe * 0.01;
    b.foreL.rotation.x = -0.25 - Math.max(0, -s) * 0.3 * w - 0.12 * idle;
    b.foreR.rotation.x = -0.25 - Math.max(0, s) * 0.3 * w - 0.05 * idle;
  });

  // pointer ripple: a cheap invisible copy of the standing body is the hit target (raycasting skinned meshes is slow)
  const proxyGeo = shared ? shared.geometries.body : null;
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    body.uniforms.uPointer.value.copy(e.point);
    garment.uniforms.uPointer.value.copy(e.point);
    body.ripple = 1;
    garment.ripple = 1;
  };

  if (!rig) return null;
  return (
    <group>
      <primitive object={rig.root} />
      {interactive && proxyGeo ? (
        <mesh geometry={proxyGeo} onPointerMove={onMove}>
          <meshBasicMaterial visible={false} />
        </mesh>
      ) : null}
    </group>
  );
}
