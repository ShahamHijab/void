"use client";

import { useEffect, useMemo, useRef } from "react";
import type { MutableRefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { OutfitId } from "@/lib/presets";
import { Mannequin } from "./Mannequin";
import { Floor, StudioEnv } from "./Extras";
import { CUTS, shotIndex } from "./timeline";

/** the three designs, in show order */
export const RUNWAY_OUTFITS: OutfitId[] = ["abaya", "patchwork", "tunic"];
/** [start, end] of each model's walk on the 0..1 scroll timeline */
const WINDOWS: [number, number][] = [[0.0, 0.3], [0.26, 0.6], [0.54, 0.9]];
const LANES = [-2.3, 0, 2.3];
const START_Z = -16;
const END_Z = [2.6, 4.2, 2.0];

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function modelState(i: number, p: number) {
  const [a, b] = WINDOWS[i];
  const q = clamp((p - a) / (b - a));
  const ease = 1 - Math.pow(1 - q, 1.7);
  const z = lerp(START_Z, END_Z[i], ease);
  const walk = p >= b ? 0 : 1 - smooth(0.8, 1, q);
  return { x: LANES[i], z, walk, q };
}

function Walker({ i, pRef, motion, low }: { i: number; pRef: MutableRefObject<number>; motion: boolean; low: boolean }) {
  const group = useRef<THREE.Group>(null);
  const walk = useRef(1);
  const phase = useRef(0);
  const cone = useRef<THREE.Mesh>(null);
  const spot = useRef<THREE.SpotLight>(null);
  useFrame(() => {
    const m = modelState(i, pRef.current);
    walk.current = m.walk;
    phase.current = m.z * 2.0 + i;
    if (group.current) group.current.position.set(m.x, 0, m.z);
    if (cone.current) cone.current.position.set(m.x, 4.6, m.z);
    if (spot.current) {
      spot.current.position.set(m.x + 1.2, 9, m.z + 2.2);
      spot.current.target.position.set(m.x, 1.5, m.z);
      spot.current.target.updateMatrixWorld();
    }
  });
  return (
    <>
      <group ref={group}>
        <Mannequin preset="mercury" outfit={RUNWAY_OUTFITS[i]} fabric melt={0.4} motion={motion} low={low} walk={walk} phase={phase} />
      </group>
      <spotLight ref={spot} angle={0.3} penumbra={1} intensity={230} color={i === 1 ? "#e4d6ff" : "#ffffff"} />
      <mesh ref={cone}>
        <coneGeometry args={[2.3, 9, 32, 1, true]} />
        <meshBasicMaterial color="#cfd3ff" transparent opacity={0.045} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}

function Audience({ pRef }: { pRef: MutableRefObject<number> }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const count = 70;
  const seeds = useMemo(
    () => Array.from({ length: count }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      return { x: side * (5.6 + (i % 7) * 0.9), y: 0.9 + ((i * 37) % 10) * 0.12, z: -26 + (i % 35) * 1.15, k: (i * 7919) % 97 };
    }),
    [],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    if (!mesh.current) return;
    const step = Math.floor(pRef.current * 140);
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const h = Math.abs(Math.sin((step + s.k) * 12.9898 + i * 78.233) * 43758.5453) % 1;
      const on = h > 0.93 ? 1 : 0.0001;
      dummy.position.set(s.x, s.y, s.z);
      dummy.scale.setScalar(0.05 * on);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial color="#ffffff" toneMapped={false} />
    </instancedMesh>
  );
}

function Director({ pRef, sceneP, instant, flash, onShot }: { pRef: MutableRefObject<number>; sceneP: MutableRefObject<number>; instant: boolean; flash: MutableRefObject<number>; onShot: (n: number) => void }) {
  const look = useRef(new THREE.Vector3());
  const lastShot = useRef(-1);
  const light = useRef<THREE.DirectionalLight>(null);
  useFrame((state, dt) => {
    // Director runs first each frame: it owns the smoothed timeline that bodies, lights and camera all read.
    sceneP.current = instant ? pRef.current : sceneP.current + (pRef.current - sceneP.current) * (1 - Math.exp(-Math.min(dt, 0.1) * 5));
    const p = sceneP.current;
    const cam = state.camera;
    const shot = shotIndex(p);
    if (shot !== lastShot.current) {
      lastShot.current = shot;
      onShot(shot);
    }
    if (shot === 0) {
      const q = clamp(p / CUTS[0]);
      const m = modelState(0, p);
      cam.position.set(lerp(-0.4, -1.4, q), lerp(0.85, 1.3, q), lerp(12.5, 10.6, q));
      look.current.set(lerp(-1.2, m.x, q), 1.65, lerp(-2, m.z - 0.5, q));
    } else if (shot === 1) {
      const m = modelState(1, p);
      cam.position.set(m.x + 5.2, 1.45, m.z + 1.4);
      look.current.set(m.x, 1.65, m.z);
    } else if (shot === 2) {
      const q = clamp((p - CUTS[1]) / (CUTS[2] - CUTS[1]));
      const m = modelState(2, p);
      const a = lerp(0.45, -0.85, q);
      const r = lerp(6.2, 3.1, smooth(0, 1, q));
      cam.position.set(m.x + Math.sin(a) * r, lerp(1.2, 2.35, q), m.z + Math.cos(a) * r);
      look.current.set(m.x, lerp(1.6, 2.4, q), m.z);
    } else {
      const q = clamp((p - CUTS[2]) / (1 - CUTS[2]));
      cam.position.set(0, lerp(2.0, 2.6, q), lerp(10, 15, q));
      look.current.set(0, 1.7, 2.4);
    }
    cam.lookAt(look.current);

    // camera-flash on every hard cut
    let f = 0;
    for (const c of CUTS) f = Math.max(f, 1 - Math.abs(p - c) / 0.014);
    flash.current = clamp(f);
    if (light.current) light.current.intensity = clamp(f) * 6;
  });
  return <directionalLight ref={light} position={[2, 6, 8]} intensity={0} color="#ffffff" />;
}

export default function RunwayScene({
  progress, motion, low, active, instant, flash, onShot,
}: {
  progress: MutableRefObject<number>;
  motion: boolean;
  low: boolean;
  active: boolean;
  instant: boolean;
  flash: MutableRefObject<number>;
  onShot: (n: number) => void;
}) {
  // keep the callback stable so Director's effect never re-subscribes
  const cb = useRef(onShot);
  useEffect(() => { cb.current = onShot; }, [onShot]);
  const stable = useRef((n: number) => cb.current(n)).current;
  const sceneP = useRef(progress.current);

  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={low ? [1, 1.4] : [1, 1.8]}
      camera={{ position: [0, 1, 12], fov: 34, near: 0.1, far: 90 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y" }}
    >
      <color attach="background" args={["#050507"]} />
      <fog attach="fog" args={["#050507", 9, 38]} />
      <StudioEnv />
      <ambientLight intensity={0.05} />
      <Director pRef={progress} sceneP={sceneP} instant={instant} flash={flash} onShot={stable} />
      {[0, 1, 2].map((i) => (
        <Walker key={i} i={i} pRef={sceneP} motion={motion} low={low} />
      ))}

      <Floor low={low} size={[16, 90]} resolution={low ? 256 : 768} color="#09090d" />
      {/* runway edge lights */}
      {[-3.7, 3.7, -1.15, 1.15].map((x, i) => (
        <mesh key={x} position={[x, 0.012, -14]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[i < 2 ? 0.07 : 0.025, 70]} />
          <meshBasicMaterial color={i < 2 ? "#e6dcff" : "#7a6fa3"} toneMapped={false} />
        </mesh>
      ))}
      {/* the backstage portal the models walk out of */}
      <group position={[0, 3.8, -30]}>
        <mesh>
          <torusGeometry args={[5.2, 0.07, 16, 160]} />
          <meshBasicMaterial color="#d9ccff" toneMapped={false} />
        </mesh>
        <mesh>
          <circleGeometry args={[5.1, 64]} />
          <meshBasicMaterial color="#1a1428" />
        </mesh>
      </group>
      <Audience pRef={sceneP} />
    </Canvas>
  );
}
