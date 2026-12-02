 "use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, MeshDistortMaterial, Sparkles } from "@react-three/drei";
import { Suspense, useRef } from "react";
import * as THREE from "three";

function ChromeForm() {
  const group = useRef<THREE.Group>(null);
  const core = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => {
    if (!group.current || !core.current) return;
    group.current.rotation.y += delta * 0.12;
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, state.pointer.y * 0.12, 0.025);
    group.current.rotation.z = THREE.MathUtils.lerp(group.current.rotation.z, -state.pointer.x * 0.08, 0.025);
    core.current.rotation.y -= delta * 0.08;
  });

  return (
    <group ref={group} position={[0.5, -0.1, 0]}>
      <Float speed={1.1} rotationIntensity={0.13} floatIntensity={0.32}>
        <mesh ref={core} scale={[1.05, 1.55, 0.72]}>
          <icosahedronGeometry args={[1, 5]} />
          <MeshDistortMaterial color="#d5d4dc" metalness={1} roughness={0.13} distort={0.32} speed={1.25} />
        </mesh>
        <mesh position={[0, 1.18, 0.04]} scale={[0.58, 0.66, 0.54]}>
          <sphereGeometry args={[1, 48, 48]} />
          <meshPhysicalMaterial color="#a8a7b0" metalness={0.92} roughness={0.18} clearcoat={1} />
        </mesh>
        <mesh position={[-0.82, -0.16, 0]} rotation={[0, 0, -0.3]} scale={[0.26, 1.13, 0.28]}>
          <torusGeometry args={[0.8, 0.22, 24, 80]} />
          <meshPhysicalMaterial color="#e3e1e9" metalness={1} roughness={0.12} />
        </mesh>
        <mesh position={[0.84, -0.35, -0.05]} rotation={[0, 0, 0.35]} scale={[0.24, 1.2, 0.28]}>
          <torusGeometry args={[0.8, 0.2, 24, 80]} />
          <meshPhysicalMaterial color="#8f8d9b" metalness={1} roughness={0.17} />
        </mesh>
      </Float>
    </group>
  );
}

export function HeroCanvas() {
  return (
    <div className="hero-canvas" aria-label="Abstract animated chrome sculpture">
      <Canvas camera={{ position: [0, 0, 6], fov: 38 }} dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }}>
        <Suspense fallback={null}>
          <ambientLight intensity={0.7} />
          <spotLight position={[4, 5, 5]} intensity={75} angle={0.38} penumbra={1} />
          <pointLight position={[-4, -2, 3]} intensity={35} color="#a995d6" />
          <pointLight position={[3, -3, -3]} intensity={20} color="#f0eafc" />
          <ChromeForm />
          <Sparkles count={85} scale={7} size={1.6} speed={0.18} opacity={0.55} color="#c8bddf" />
          <Environment preset="studio" />
        </Suspense>
      </Canvas>
    </div>
  );
}
