"use client";

import { useEffect, useMemo, useRef } from "react";
import type { MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { PRESETS, type PresetId } from "@/lib/presets";
import { createLiquid, stepLiquid } from "./liquid";
import { getMannequinGeometry } from "./geometry";
import { HIP_Y, LIMBS, TORSO_Z } from "./shape";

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
}

const SHOULDER = { x: 0.33, y: 2.62 };

export function Mannequin({ preset, melt = 0.4, motion = true, low = false, walk, phase, interactive = false }: MannequinProps) {
  const geo = useMemo(() => getMannequinGeometry(low), [low, TORSO_Z]);
  const body = useMemo(() => createLiquid("body", PRESETS[preset]), []); // eslint-disable-line react-hooks/exhaustive-deps
  const garment = useMemo(() => createLiquid("garment", PRESETS[preset]), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { body.material.dispose(); garment.material.dispose(); }, [body, garment]);

  const root = useRef<THREE.Group>(null);
  const pelvis = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const foreL = useRef<THREE.Group>(null);
  const foreR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const shinL = useRef<THREE.Group>(null);
  const shinR = useRef<THREE.Group>(null);
  const clock = useRef(0);

  useFrame((state, dt) => {
    if (motion) clock.current += dt;
    const t = clock.current;
    const p = PRESETS[preset];
    stepLiquid(body, p, melt, dt, t, motion);
    stepLiquid(garment, p, melt, dt, t, motion);

    const w = walk ? walk.current : 0;
    const ph = phase ? phase.current : t * 2.3;
    const s = Math.sin(ph);
    const c = Math.cos(ph);
    const idle = 1 - w;
    const breathe = motion ? Math.sin(t * 0.9) : 0;

    if (root.current) root.current.position.y = -Math.abs(c) * 0.035 * w + breathe * 0.004;
    if (pelvis.current) {
      pelvis.current.rotation.z = 0.055 * idle + s * 0.05 * w;
      pelvis.current.rotation.y = -0.06 * idle + s * 0.13 * w + (motion && interactive ? state.pointer.x * 0.05 : 0);
    }
    if (head.current) {
      const px = motion && interactive ? state.pointer.x : 0;
      const py = motion && interactive ? state.pointer.y : 0;
      head.current.rotation.y += (px * 0.55 - head.current.rotation.y) * Math.min(1, dt * 4);
      head.current.rotation.x += (-py * 0.22 + 0.04 - head.current.rotation.x) * Math.min(1, dt * 4);
      head.current.rotation.z = -0.05 * idle + breathe * 0.01;
    }

    // legs (rotation.x > 0 swings the foot backwards)
    const stride = 0.52 * w;
    if (legL.current) {
      legL.current.rotation.x = -s * stride - 0.07 * idle;
      legL.current.position.x = 0.115 - 0.055 * w;
    }
    if (legR.current) {
      legR.current.rotation.x = s * stride + 0.02 * idle;
      legR.current.position.x = -(0.115 - 0.055 * w);
    }
    if (shinL.current) shinL.current.rotation.x = Math.max(0, c) * 0.95 * w + 0.12 * idle;
    if (shinR.current) shinR.current.rotation.x = Math.max(0, -c) * 0.95 * w + 0.01 * idle;

    // arms swing against the legs; elbows stay soft
    if (armL.current) {
      armL.current.rotation.x = s * 0.32 * w + breathe * 0.01;
      armL.current.rotation.z = 0.1 + 0.05 * idle;
    }
    if (armR.current) {
      armR.current.rotation.x = -s * 0.32 * w - breathe * 0.01;
      armR.current.rotation.z = -(0.1 + 0.05 * idle);
    }
    if (foreL.current) foreL.current.rotation.x = -0.25 - Math.max(0, -s) * 0.3 * w - 0.12 * idle;
    if (foreR.current) foreR.current.rotation.x = -0.25 - Math.max(0, s) * 0.3 * w - 0.05 * idle;
  });

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    body.uniforms.uPointer.value.copy(e.point);
    garment.uniforms.uPointer.value.copy(e.point);
    body.ripple = 1;
    garment.ripple = 1;
  };

  const bm = body.material;
  const gm = garment.material;

  return (
    <group ref={root} onPointerMove={onMove}>
      {/* upper body + gown pivot around the hips */}
      <group ref={pelvis} position={[0, HIP_Y, 0]}>
        <group position={[0, -HIP_Y, 0]}>
          <mesh geometry={geo.torso} material={bm} scale={[1, 1, TORSO_Z]} />
          <mesh geometry={geo.gown} material={gm} />

          {/* neck + head */}
          <group ref={head} position={[0, 2.8, 0]}>
            <mesh geometry={geo.neck} material={bm} position={[0, -0.08, 0]} />
            {/* stacked couture neck rings */}
            <mesh geometry={geo.ring} material={gm} position={[0, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.088} />
            <mesh geometry={geo.ring} material={gm} position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.082} />
            <mesh geometry={geo.ring} material={gm} position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.076} />
            <mesh geometry={geo.head} material={bm} position={[0, 0.34, 0.01]} scale={[0.17, 0.245, 0.2]} />
          </group>

          {/* arms */}
          {([
            { ref: armL, fore: foreL, sx: 1 },
            { ref: armR, fore: foreR, sx: -1 },
          ] as const).map(({ ref, fore, sx }) => (
            <group key={sx} ref={ref} position={[sx * SHOULDER.x, SHOULDER.y, 0]}>
              <mesh geometry={geo.joint} material={bm} scale={0.082} />
              <mesh geometry={geo.upperArm} material={bm} />
              <group ref={fore} position={[0, -LIMBS.upperArm.len, 0]}>
                <mesh geometry={geo.joint} material={bm} scale={0.06} />
                <mesh geometry={geo.foreArm} material={bm} />
                <group position={[0, -LIMBS.foreArm.len - 0.01, 0]} rotation={[-0.1, 0, -sx * 0.04]}>
                  <mesh geometry={geo.hand} material={bm} scale={[1.25, 1, 0.55]} />
                </group>
              </group>
            </group>
          ))}
        </group>
      </group>

      {/* legs stay planted while the pelvis tilts */}
      {([
        { ref: legL, shin: shinL, sx: 1 },
        { ref: legR, shin: shinR, sx: -1 },
      ] as const).map(({ ref, shin, sx }) => (
        <group key={sx} ref={ref} position={[sx * 0.115, HIP_Y, 0]}>
          <mesh geometry={geo.joint} material={bm} scale={0.128} />
          <mesh geometry={geo.thigh} material={bm} />
          <group ref={shin} position={[0, -LIMBS.thigh.len, 0]}>
            <mesh geometry={geo.joint} material={bm} scale={0.08} />
            <mesh geometry={geo.shin} material={bm} />
            {/* ankle → pointed foot, pitched forward like a stiletto */}
            <group position={[0, -LIMBS.shin.len, 0]} rotation={[-(Math.PI / 2 - 0.25), 0, 0]}>
              <mesh geometry={geo.joint} material={bm} scale={0.045} />
              <mesh geometry={geo.foot} material={bm} scale={[0.95, 1, 0.8]} />
            </group>
          </group>
        </group>
      ))}
    </group>
  );
}
