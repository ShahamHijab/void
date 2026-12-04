"use client";

import { createContext, useContext } from "react";
import type { FinishId, OutfitId } from "@/lib/presets";

export interface ExperienceState {
  /** true when WebGL is off (user chose accessible mode, or the device can't do it) */
  plain: boolean;
  /** true when motion should be minimised (OS setting or accessible mode) */
  reduce: boolean;
  /** lighter 3D scene for phones / weak GPUs */
  low: boolean;
  userPlain: boolean;
  setUserPlain: (v: boolean) => void;
  /** what the Material Lab is showing */
  labOutfit: OutfitId;
  labFinish: FinishId;
  setLab: (outfit: OutfitId, finish: FinishId) => void;
  setLabFinish: (finish: FinishId) => void;
}

export const ExperienceContext = createContext<ExperienceState | null>(null);

export function useExperience(): ExperienceState {
  const ctx = useContext(ExperienceContext);
  if (!ctx) throw new Error("useExperience must be used inside <Experience>");
  return ctx;
}
