"use client";

import { useRef } from "react";
import type { MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { PresetId } from "@/lib/presets";
import { Mannequin } from "./Mannequin";
import { Blobs, Floor, Halo, StudioEnv } from "./Extras";

function Rig({ motion, scroll }: { motion: boolean; scroll: MutableRefObject<number> }) {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3(0, 1.6, 0));
  useFrame((state, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const dist = Math.max(4.3 / (2 * half), 3.5 / (aspect * 2 * half));
    const s = scroll.current;
    const px = motion ? state.pointer.x : 0;
    const py = motion ? state.pointer.y : 0;
    const tx = px * 0.7;
    const ty = 1.7 + py * 0.25 - s * 0.9;
    const tz = dist + s * 2.4;
    const k = 1 - Math.exp(-dt * 3);
    cam.position.x += (tx - cam.position.x) * k;
    cam.position.y += (ty - cam.position.y) * k;
    cam.position.z += (tz - cam.position.z) * k;
    look.current.set(0, 1.6 + s * 0.3, 0);
    cam.lookAt(look.current);
  });
  return null;
}

function Spin({ children, motion, scroll }: { children: React.ReactNode; motion: boolean; scroll: MutableRefObject<number> }) {
  const g = useRef<THREE.Group>(null);
  useFrame((state, dt) => {
    if (!g.current) return;
    const target = (motion ? Math.sin(state.clock.elapsedTime * 0.25) * 0.28 + state.pointer.x * 0.35 : 0) + scroll.current * 2.6;
    g.current.rotation.y += (target - g.current.rotation.y) * Math.min(1, dt * 2.5);
  });
  return <group ref={g}>{children}</group>;
}

export interface SceneProps {
  preset: PresetId;
  melt?: number;
  motion: boolean;
  low: boolean;
  active: boolean;
}

export default function HeroScene({ preset, melt = 0.45, motion, low, active, scroll }: SceneProps & { scroll: MutableRefObject<number> }) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={low ? [1, 1.5] : [1, 2]}
      camera={{ position: [0, 1.7, 9], fov: 30, near: 0.1, far: 80 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y" }}
    >
      <color attach="background" args={["#07070a"]} />
      <fog attach="fog" args={["#07070a", 11, 30]} />
      <StudioEnv />
      <ambientLight intensity={0.12} />
      <spotLight position={[3.5, 7, 4.5]} angle={0.38} penumbra={1} intensity={70} color="#ffffff" />
      <spotLight position={[-5, 3, -3]} angle={0.5} penumbra={1} intensity={55} color="#b6a0ee" />
      <Rig motion={motion} scroll={scroll} />
      <Spin motion={motion} scroll={scroll}>
        <Mannequin preset={preset} melt={melt} motion={motion} low={low} interactive />
        <Halo motion={motion} />
        <Blobs preset={preset} melt={melt} motion={motion} low={low} />
      </Spin>
      <Floor low={low} resolution={low ? 256 : 1024} />
    </Canvas>
  );
}
