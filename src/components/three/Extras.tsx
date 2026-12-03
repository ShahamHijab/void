"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import * as THREE from "three";
import { PRESETS, type PresetId } from "@/lib/presets";
import { createLiquid, stepLiquid } from "./liquid";

/** Procedural studio lighting for reflections — no HDR download, so chrome always has something to mirror. */
export function StudioEnv() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#040406"]} />
      <Lightformer form="rect" intensity={2.4} position={[0, 7, 0]} scale={[14, 14, 1]} rotation-x={Math.PI / 2} />
      <Lightformer form="rect" intensity={7} color="#d5dcff" position={[-7, 2, 1]} scale={[1.4, 11, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={7} color="#e6d3ff" position={[7, 2.5, -1]} scale={[1.4, 11, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={5} color="#ffffff" position={[0, 2, -8]} scale={[12, 3, 1]} target={[0, 0, 0]} />
      <Lightformer form="circle" intensity={3.5} color="#ffe9d6" position={[3, -1, 7]} scale={4} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={0.6} color="#8a7bd0" position={[0, -6, 0]} scale={[16, 16, 1]} rotation-x={-Math.PI / 2} />
    </Environment>
  );
}

export function Floor({ low, size = [60, 60] as [number, number], resolution = 1024, color = "#0b0b10" }: { low: boolean; size?: [number, number]; resolution?: number; color?: string }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={size} />
      {low ? (
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.4} envMapIntensity={0.1} />
      ) : (
        <MeshReflectorMaterial
          blur={[420, 120]}
          resolution={resolution}
          mixBlur={1}
          mixStrength={42}
          mixContrast={1.1}
          roughness={1}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color={color}
          metalness={0.3}
          envMapIntensity={0.12}
          mirror={0}
        />
      )}
    </mesh>
  );
}

/** Thin chrome halo rings that orbit the figure. */
export function Halo({ motion, y = 2.3 }: { motion: boolean; y?: number }) {
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (!motion) return;
    if (a.current) { a.current.rotation.z += dt * 0.18; a.current.rotation.y += dt * 0.07; }
    if (b.current) { b.current.rotation.z -= dt * 0.1; b.current.rotation.x += dt * 0.05; }
  });
  return (
    <group position={[0, y, 0]}>
      <mesh ref={a} rotation={[1.25, 0.2, 0.3]}>
        <torusGeometry args={[1.45, 0.014, 20, 220]} />
        <meshStandardMaterial color="#f4f4ff" metalness={1} roughness={0.08} />
      </mesh>
      <mesh ref={b} rotation={[0.35, 0.9, 1.1]}>
        <torusGeometry args={[1.85, 0.008, 16, 240]} />
        <meshStandardMaterial color="#c4b2ee" metalness={1} roughness={0.12} />
      </mesh>
    </group>
  );
}

function Blob({ preset, melt, motion, radius, orbit, speed, height, phase }: { preset: PresetId; melt: number; motion: boolean; radius: number; orbit: number; speed: number; height: number; phase: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const handle = useMemo(() => createLiquid("blob", PRESETS[preset]), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => handle.material.dispose(), [handle]);
  const t = useRef(phase * 10);
  useFrame((_, dt) => {
    if (motion) t.current += dt;
    stepLiquid(handle, PRESETS[preset], melt, dt, t.current, motion);
    if (!mesh.current) return;
    const a = phase + t.current * speed;
    mesh.current.position.set(Math.cos(a) * orbit, height + Math.sin(a * 1.7) * 0.25, Math.sin(a) * orbit * 0.7);
  });
  return (
    <mesh ref={mesh} material={handle.material} scale={radius}>
      <icosahedronGeometry args={[1, 5]} />
    </mesh>
  );
}

export function Blobs({ preset, melt, motion, low }: { preset: PresetId; melt: number; motion: boolean; low?: boolean }) {
  const items = low
    ? [{ r: 0.2, o: 2.1, s: 0.22, h: 2.4, p: 0 }, { r: 0.13, o: 1.7, s: -0.3, h: 1.1, p: 2.4 }]
    : [
        { r: 0.22, o: 2.1, s: 0.22, h: 2.4, p: 0 },
        { r: 0.14, o: 1.7, s: -0.3, h: 1.1, p: 2.4 },
        { r: 0.1, o: 2.4, s: 0.36, h: 3.1, p: 4.1 },
        { r: 0.17, o: 2.6, s: -0.18, h: 0.7, p: 1.2 },
      ];
  return (
    <>
      {items.map((b, i) => (
        <Blob key={i} preset={preset} melt={melt} motion={motion} radius={b.r} orbit={b.o} speed={b.s} height={b.h} phase={b.p} />
      ))}
    </>
  );
}
