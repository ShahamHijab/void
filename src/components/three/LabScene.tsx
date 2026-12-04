"use client";

import { useRef } from "react";
import type { MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Mannequin } from "./Mannequin";
import { Blobs, Floor, Halo, StudioEnv } from "./Extras";
import type { SceneProps } from "./HeroScene";
import type { FinishId, OutfitId } from "@/lib/presets";

export type LabView = "full" | "bust" | "hem";

const VIEWS: Record<LabView, { y: number; d: number; ly: number }> = {
  full: { y: 1.7, d: 0, ly: 1.6 },
  bust: { y: 2.55, d: -3.9, ly: 2.5 },
  hem: { y: 0.75, d: -2.6, ly: 0.7 },
};

function Rig({ view, instant }: { view: LabView; instant: boolean }) {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3(0, 1.6, 0));
  useFrame((_, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const base = Math.max(4.2 / (2 * half), 3.4 / (aspect * 2 * half));
    const v = VIEWS[view];
    const k = instant ? 1 : 1 - Math.exp(-dt * 3.2);
    cam.position.y += (v.y - cam.position.y) * k;
    cam.position.z += (base + v.d - cam.position.z) * k;
    look.current.y += (v.ly - look.current.y) * k;
    cam.lookAt(look.current);
  });
  return null;
}

function Turntable({ children, rot, motion }: { children: React.ReactNode; rot: MutableRefObject<number>; motion: boolean }) {
  const g = useRef<THREE.Group>(null);
  const cur = useRef(rot.current);
  useFrame((state, dt) => {
    if (!g.current) return;
    // rot = where the visitor wants it; a slow sway on top keeps the figure alive without drifting off
    cur.current += (rot.current - cur.current) * Math.min(1, dt * 6);
    g.current.rotation.y = cur.current + (motion ? Math.sin(state.clock.elapsedTime * 0.35) * 0.1 : 0);
  });
  return <group ref={g}>{children}</group>;
}

export default function LabScene({
  preset, melt = 0.5, motion, low, active, rot, view, outfit, finish,
}: SceneProps & { rot: MutableRefObject<number>; view: LabView; outfit: OutfitId; finish: FinishId }) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={low ? [1, 1.5] : [1, 2]}
      camera={{ position: [0, 1.7, 8], fov: 28, near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y" }}
    >
      <color attach="background" args={["#08080c"]} />
      <fog attach="fog" args={["#08080c", 10, 26]} />
      <StudioEnv />
      <ambientLight intensity={0.1} />
      <spotLight position={[3, 7, 5]} angle={0.4} penumbra={1} intensity={65} />
      <spotLight position={[-5, 3, -2]} angle={0.5} penumbra={1} intensity={50} color="#b6a0ee" />
      <Rig view={view} instant={!motion} />
      <Turntable rot={rot} motion={motion}>
        <Mannequin preset={preset} melt={melt} motion={motion} low={low} interactive outfit={outfit} fabric={finish === "fabric"} />
      </Turntable>
      <Halo motion={motion} />
      <Blobs preset={preset} melt={melt} motion={motion} low={low} />
      <Floor low={low} resolution={low ? 256 : 768} />
    </Canvas>
  );
}
