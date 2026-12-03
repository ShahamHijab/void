/** Lightweight (no three.js) constants shared by the runway scene and the runway HUD. */
export const CUTS = [0.3, 0.62, 0.9];
export function shotIndex(p: number) {
  return p < CUTS[0] ? 0 : p < CUTS[1] ? 1 : p < CUTS[2] ? 2 : 3;
}
/** Timeline positions where each look is fully posed — used for the reduced-motion "still" runway. */
export const STILL_P = [0.299, 0.599, 0.899, 1];
