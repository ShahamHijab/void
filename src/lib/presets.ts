export type PresetId = "mercury" | "satin" | "glass" | "obsidian" | "aurum" | "porcelain";
export type OutfitId = "gown" | "abaya" | "patchwork" | "tunic";
/** "fabric" = the designer's real fabrics; anything else = a liquid material preset */
export type FinishId = PresetId | "fabric";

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
  // not in the picker: the matte white of a real shop-window mannequin, used under the real fabrics
  porcelain: {
    id: "porcelain", name: "PORCELAIN", label: "Studio mannequin",
    note: "The quiet white body of a showroom mannequin, so the garment does all the talking.",
    color: "#e6e5ea", metalness: 0, roughness: 0.34, clearcoat: 0.45, transmission: 0, thickness: 0,
    iridescence: 0, sheen: 0, sheenColor: "#ffffff", emissive: "#000000", emissiveIntensity: 0,
    env: 0.85, flow: 0, fold: 0, stops: ["#ffffff", "#e0dfe6", "#b8b7c2", "#f2f1f6"],
  },
};

export const PRESET_LIST: Preset[] = [PRESETS.mercury, PRESETS.satin, PRESETS.glass, PRESETS.obsidian, PRESETS.aurum];

export interface Look {
  id: string;
  n: string;
  title: string;
  outfit: Exclude<OutfitId, "gown">;
  type: string;
  body: string;
  /** short facts shown in the Lab when the design is worn "as designed" */
  facts: [string, string][];
  sketch: string;
  photo: string;
  sketchAlt: string;
  photoAlt: string;
}

/**
 * The three designs. Titles are working titles — rename freely.
 * Silhouettes, colours and prints follow the designer's sketches and studio photos.
 */
export const LOOKS: Look[] = [
  {
    id: "look-1", n: "001", title: "THE OPEN ABAYA", outfit: "abaya", type: "PRINTED ABAYA · SEQUIN LINES",
    body: "A loose, floor-length open abaya in deep chocolate, hung straight from the shoulders. A block-printed chevron yoke falls into wide kimono sleeves, and the skirt is cut in panels, each seam traced with a line of tiny sequins. Worn over cream, with a soft shimmer hijab.",
    facts: [["Silhouette", "Loose open A-line abaya"], ["Sleeve", "Wide kimono"], ["Print", "Block-print yoke"], ["Detail", "Sequin seam lines"]],
    sketch: "/looks/look-1-sketch.jpg", photo: "/looks/look-1-photo.jpg",
    sketchAlt: "Fashion sketch, front and back: a floor-length dark brown open abaya with a white geometric printed yoke, wide kimono sleeves, vertical dotted seam lines and a cream hijab.",
    photoAlt: "Studio photo of the abaya on a mannequin: a dark brown and cream geometric block print with a gold sunburst headpiece and a cream scarf.",
  },
  {
    id: "look-2", n: "002", title: "THE PATCHWORK MAXI", outfit: "patchwork", type: "CROPPED SHIRT · PATCHWORK SKIRT",
    body: "A cropped cream shirt with printed panels either side of the placket and sleeves that run down to jagged, scalloped edges. Below, a high-waisted maxi skirt pieced from chocolate satin and a star-lattice print set on the diagonal.",
    facts: [["Silhouette", "Cropped top, maxi skirt"], ["Sleeve", "Zig-zag edged"], ["Print", "Star lattice panel"], ["Waist", "High, wide band"]],
    sketch: "/looks/look-2-sketch.jpg", photo: "/looks/look-2-photo.jpg",
    sketchAlt: "Fashion sketch, front and back: a cream cropped shirt with dark printed panels and scalloped sleeves over a dark brown maxi skirt with a diagonal cream star-lattice panel.",
    photoAlt: "Studio photo of the look on a mannequin: a cream cropped shirt with printed panels and spiked sleeves, and a brown skirt with a star-lattice patch.",
  },
  {
    id: "look-3", n: "003", title: "THE ASYMMETRIC TUNIC", outfit: "tunic", type: "WRAP TUNIC · WIDE-LEG TROUSER",
    body: "A fitted cream wrap tunic with a dark print yoke, a diagonal blue wrap line and long blue stripes down to its hem points. Dark star-lattice shoulders lead into flared, pointed sleeves. Beneath, wide-leg trousers in near-black with cream blocks and a piped cream stripe.",
    facts: [["Silhouette", "Wrap tunic, wide trouser"], ["Hem", "Waist-length, pointed"], ["Print", "Dark star lattice"], ["Detail", "Blue piping"]],
    sketch: "/looks/look-3-sketch.jpg", photo: "/looks/look-3-photo.jpg",
    sketchAlt: "Fashion sketch, front and back: a cream asymmetric tunic with blue piping and dark patterned shoulders over wide-leg black trousers with cream blocks.",
    photoAlt: "Studio photo of the look on a mannequin: a cream asymmetric tunic with flared sleeves and a dark ruffled collar over patterned trousers.",
  },
];

export const OUTFITS: { id: OutfitId; name: string; sub: string }[] = [
  { id: "gown", name: "VOID GOWN", sub: "Concept piece" },
  ...LOOKS.map((l) => ({ id: l.outfit as OutfitId, name: `LOOK ${l.n}`, sub: l.title.replace("THE ", "") })),
];
