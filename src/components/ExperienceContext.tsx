"use client";

import { createContext, useContext } from "react";
import type { PresetId } from "@/lib/presets";

export interface ExperienceState {
  /** true when WebGL is off (user chose accessible mode, or the device can't do it) */
  plain: boolean;
  /** true when motion should be minimised (OS setting or accessible mode) */
  reduce: boolean;
  /** lighter 3D scene for phones / weak GPUs */
  low: boolean;
  userPlain: boolean;
  setUserPlain: (v: boolean) => void;
  /** material currently shown in the Material Lab */
  labPreset: PresetId;
  setLabPreset: (p: PresetId) => void;
}

export const ExperienceContext = createContext<ExperienceState | null>(null);

export function useExperience(): ExperienceState {
  const ctx = useContext(ExperienceContext);
  if (!ctx) throw new Error("useExperience must be used inside <Experience>");
  return ctx;
}
