import * as THREE from "three";
import type { Preset } from "@/lib/presets";
import { NORMAL_PATCH, POSITION_PATCH, VERT_DECL } from "./shaders";

export type Role = "body" | "garment" | "blob";

export interface LiquidHandle {
  role: Role;
  material: THREE.MeshPhysicalMaterial;
  uniforms: {
    uTime: { value: number };
    uFlow: { value: number };
    uFold: { value: number };
    uFreq: { value: number };
    uRipple: { value: number };
    uPointer: { value: THREE.Vector3 };
  };
  ripple: number;
  transmissive: boolean;
}

const colorCache = new Map<string, THREE.Color>();
function col(hex: string): THREE.Color {
  let c = colorCache.get(hex);
  if (!c) {
    c = new THREE.Color(hex);
    colorCache.set(hex, c);
  }
  return c;
}

function approach(cur: number, target: number, k: number): number {
  const next = cur + (target - cur) * k;
  return Math.abs(next - target) < 0.002 ? target : next;
}

export function createLiquid(role: Role, p: Preset): LiquidHandle {
  const uniforms: LiquidHandle["uniforms"] = {
    uTime: { value: 0 },
    uFlow: { value: 0 },
    uFold: { value: 0 },
    uFreq: { value: role === "blob" ? 4.2 : 1 },
    uRipple: { value: 0 },
    uPointer: { value: new THREE.Vector3(0, -50, 0) },
  };
  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(p.color),
    metalness: p.metalness,
    roughness: p.roughness,
    clearcoat: Math.max(0.001, p.clearcoat),
    clearcoatRoughness: 0.08,
    transmission: p.transmission,
    thickness: p.thickness,
    ior: 1.5,
    iridescence: Math.max(0.001, p.iridescence),
    iridescenceIOR: 1.6,
    iridescenceThicknessRange: [120, 620],
    sheen: Math.max(0.001, p.sheen),
    sheenColor: new THREE.Color(p.sheenColor),
    sheenRoughness: 0.4,
    emissive: new THREE.Color(p.emissive),
    emissiveIntensity: p.emissiveIntensity,
    envMapIntensity: p.env,
    side: role === "blob" ? THREE.FrontSide : THREE.DoubleSide, // garments are open shells, so show both faces
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERT_DECL}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${NORMAL_PATCH}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${POSITION_PATCH}`);
  };
  material.customProgramCacheKey = () => "void-liquid-v1";
  return { role, material, uniforms, ripple: 0, transmissive: p.transmission > 0.002 };
}

/** Animate a liquid material toward a preset. `melt` is 0..1 and scales how fluid the surface is. */
export function stepLiquid(h: LiquidHandle, p: Preset, melt: number, dt: number, time: number, motion: boolean) {
  const k = 1 - Math.exp(-Math.min(dt, 0.1) * 4.5);
  const m = h.material;
  m.color.lerp(col(p.color), k);
  m.metalness = approach(m.metalness, p.metalness, k);
  m.roughness = approach(m.roughness, p.roughness, k);
  m.clearcoat = approach(m.clearcoat, Math.max(0.001, p.clearcoat), k);
  m.transmission = approach(m.transmission, p.transmission, k);
  m.thickness = approach(m.thickness, p.thickness, k);
  m.iridescence = approach(m.iridescence, Math.max(0.001, p.iridescence), k);
  m.sheen = approach(m.sheen, Math.max(0.001, p.sheen), k);
  m.sheenColor.lerp(col(p.sheenColor), k);
  m.emissive.lerp(col(p.emissive), k);
  m.emissiveIntensity = approach(m.emissiveIntensity, p.emissiveIntensity, k);
  m.envMapIntensity = approach(m.envMapIntensity, p.env, k);

  // Transmission switches a shader define on/off, so only then does the program need rebuilding.
  const t = m.transmission > 0.002;
  if (t !== h.transmissive) {
    h.transmissive = t;
    m.needsUpdate = true;
  }

  const scale = 0.35 + melt * 2.2;
  let flow = p.flow * scale;
  let fold = 0;
  if (h.role === "body") flow *= 0.55;
  if (h.role === "garment") fold = p.fold * (0.5 + melt * 1.6);
  if (h.role === "blob") flow = 0.05 + melt * 0.05;
  h.uniforms.uFlow.value += (flow - h.uniforms.uFlow.value) * k;
  h.uniforms.uFold.value += (fold - h.uniforms.uFold.value) * k;

  if (motion) h.uniforms.uTime.value = time;
  h.ripple = Math.max(0, h.ripple - dt * 0.7);
  h.uniforms.uRipple.value = h.ripple * 0.05;
}
