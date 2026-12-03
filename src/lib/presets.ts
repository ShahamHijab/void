export type PresetId = "mercury" | "satin" | "glass" | "obsidian" | "aurum";

export interface Preset {
  id: PresetId;
  name: string;
  label: string;
  note: string;
  /** PBR targets that the 3D materials animate toward */
  color: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  transmission: number;
  thickness: number;
  iridescence: number;
  sheen: number;
  sheenColor: string;
  emissive: string;
  emissiveIntensity: number;
  env: number;
  /** vertex displacement amplitudes */
  flow: number;
  fold: number;
  /** 4 colour stops used by the SVG / CSS fallback so the non-WebGL view still transforms */
  stops: [string, string, string, string];
}

export const PRESETS: Record<PresetId, Preset> = {
  mercury: {
    id: "mercury", name: "MERCURY", label: "Liquid chrome",
    note: "A mirror that never settles. Light slides across the surface like a held breath.",
    color: "#eceef5", metalness: 1, roughness: 0.045, clearcoat: 0, transmission: 0, thickness: 0,
    iridescence: 0.45, sheen: 0, sheenColor: "#ffffff", emissive: "#000000", emissiveIntensity: 0,
    env: 1.5, flow: 0.028, fold: 0.032, stops: ["#ffffff", "#9aa0b4", "#2b2d3a", "#e9ebf5"],
  },
  satin: {
    id: "satin", name: "SATIN", label: "Sculpted silk",
    note: "Weight without weight. Fabric poured, then frozen mid-fall into soft architecture.",
    color: "#7a56dc", metalness: 0.3, roughness: 0.36, clearcoat: 0.6, transmission: 0, thickness: 0,
    iridescence: 0.25, sheen: 1, sheenColor: "#f4d6ff", emissive: "#000000", emissiveIntensity: 0,
    env: 1.15, flow: 0.012, fold: 0.085, stops: ["#f1d9ff", "#8a63e6", "#3b1f86", "#d6b8ff"],
  },
  glass: {
    id: "glass", name: "GLASS", label: "Frozen water",
    note: "Almost nothing. The garment is a lens, and the body behind it bends with the light.",
    color: "#dce8ff", metalness: 0, roughness: 0.03, clearcoat: 1, transmission: 1, thickness: 1.4,
    iridescence: 0.7, sheen: 0, sheenColor: "#ffffff", emissive: "#000000", emissiveIntensity: 0,
    env: 1.7, flow: 0.022, fold: 0.05, stops: ["#f4fbff", "#a9c9ff", "#4a6fb5", "#e6f3ff"],
  },
  obsidian: {
    id: "obsidian", name: "OBSIDIAN", label: "Volcanic mirror",
    note: "Light goes in and does not come back. Form is reduced to a clean, dark outline.",
    color: "#0b0b12", metalness: 0.85, roughness: 0.1, clearcoat: 1, transmission: 0, thickness: 0,
    iridescence: 0.3, sheen: 0, sheenColor: "#ffffff", emissive: "#000000", emissiveIntensity: 0,
    env: 1.25, flow: 0.02, fold: 0.05, stops: ["#6a6a7c", "#1b1b26", "#050508", "#4a4a5c"],
  },
  aurum: {
    id: "aurum", name: "AURUM", label: "Molten gold",
    note: "Heat made visible. A garment that looks like it was cast a second ago and is still cooling.",
    color: "#ffb340", metalness: 1, roughness: 0.13, clearcoat: 0, transmission: 0, thickness: 0,
    iridescence: 0.05, sheen: 0, sheenColor: "#ffffff", emissive: "#ff6a00", emissiveIntensity: 0.1,
    env: 1.45, flow: 0.032, fold: 0.04, stops: ["#fff1c2", "#ffb340", "#a8560a", "#ffd98a"],
  },
};

export const PRESET_LIST: Preset[] = [PRESETS.mercury, PRESETS.satin, PRESETS.glass, PRESETS.obsidian, PRESETS.aurum];

export interface Look {
  id: string;
  n: string;
  title: string;
  preset: PresetId;
  type: string;
  body: string;
}

export const LOOKS: Look[] = [
  {
    id: "look-1", n: "001", title: "SECOND SKIN", preset: "mercury", type: "LIQUID COUTURE",
    body: "A bias-cut gown cast in liquid chrome. The train drags a mirror across the floor and the mantle hovers over the shoulders like standing water.",
  },
  {
    id: "look-2", n: "002", title: "THE SOFT ARMOUR", preset: "satin", type: "SCULPTURAL SILK",
    body: "Violet satin folded into architecture. Twelve pleats radiate from the waist and are held in place only by their own weight.",
  },
  {
    id: "look-3", n: "003", title: "AFTER THE BODY", preset: "obsidian", type: "VOLCANIC MIRROR",
    body: "A black glass silhouette with the surface of a still lake. It reflects the room and gives nothing of the wearer away.",
  },
];
