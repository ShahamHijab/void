 "use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, ContactShadows } from "@react-three/drei";
import { Suspense, useRef, useState } from "react";
import * as THREE from "three";
import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";

type MaterialMode = "CHROME" | "GLASS" | "SATIN" | "OBSIDIAN";
const modes: MaterialMode[] = ["CHROME", "GLASS", "SATIN", "OBSIDIAN"];

function LabObject({ mode }: { mode: MaterialMode }) {
  const mesh = useRef<THREE.Mesh>(null);
  const colors: Record<MaterialMode, string> = { CHROME: "#c9c9d1", GLASS: "#b9a8d7", SATIN: "#b7b3bb", OBSIDIAN: "#29272e" };
  useFrame((state, delta) => {
    if (!mesh.current) return;
    mesh.current.rotation.y += delta * 0.18;
    mesh.current.rotation.x = THREE.MathUtils.lerp(mesh.current.rotation.x, state.pointer.y * 0.16, 0.035);
  });
  return (
    <Float speed={1.2} floatIntensity={0.25} rotationIntensity={0.1}>
      <mesh ref={mesh} scale={[1.45, 1.65, 0.8]}>
        <torusKnotGeometry args={[0.82, 0.27, 220, 32, 2, 5]} />
        {mode === "GLASS" ? <meshPhysicalMaterial color={colors[mode]} transmission={0.82} thickness={1.2} roughness={0.08} ior={1.35} /> :
          <meshPhysicalMaterial color={colors[mode]} metalness={mode === "SATIN" ? 0.55 : 1} roughness={mode === "SATIN" ? 0.48 : mode === "OBSIDIAN" ? 0.22 : 0.1} clearcoat={1} />}
      </mesh>
    </Float>
  );
}

export function MaterialLab() {
  const [mode, setMode] = useState<MaterialMode>("CHROME");
  const [rotation, setRotation] = useState(0);
  return (
    <section className="material-lab section-dark" id="material-lab">
      <div className="section-meta"><span>03 — MATERIAL STUDIES</span><span>TOUCH THE IMPOSSIBLE</span></div>
      <div className="lab-layout">
        <div className="lab-copy">
          <p className="eyebrow">THE MATERIAL LAB / 001</p>
          <h2>MATTER IS<br /><em>NEVER</em><br />STATIC<span>.</span></h2>
          <p className="lab-description">One form. Infinite interpretations. Explore the tension between surface, light and substance.</p>
          <div className="material-controls" role="group" aria-label="Choose material">
            {modes.map((item) => <button key={item} onClick={() => setMode(item)} className={mode === item ? "active" : ""}>{item}</button>)}
          </div>
          <div className="lab-caption"><span>SELECT A MATERIAL</span><span>DRAG TO ROTATE ↗</span></div>
        </div>
        <div className="lab-visual">
          <Canvas camera={{ position: [0, 0, 5.8], fov: 38 }} dpr={[1, 1.5]}>
            <Suspense fallback={null}>
              <ambientLight intensity={0.65} />
              <spotLight position={[3, 4, 5]} intensity={90} angle={0.42} penumbra={1} />
              <pointLight position={[-4, -2, 2]} intensity={32} color="#a995d6" />
              <LabObject mode={mode} />
              <Environment preset="studio" />
              <ContactShadows position={[0, -2.3, 0]} opacity={0.35} scale={8} blur={2.5} />
            </Suspense>
          </Canvas>
          <div className="lab-index">MATERIAL / {modes.indexOf(mode) + 1}.0{modes.indexOf(mode) + 1}</div>
          <button className="lab-reset" onClick={() => { setMode("CHROME"); setRotation(rotation + 1); }} aria-label="Reset material"><RotateCcw size={15} /></button>
        </div>
      </div>
      <div className="section-foot"><span>FORM / MATTER / LIGHT</span><span>EXPERIMENT 001—004</span></div>
    </section>
  );
}
