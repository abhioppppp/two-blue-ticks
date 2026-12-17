import { MILESTONES as M } from "@/config/journey";
import { ramp, smooth } from "@/lib/state/machine";

/**
 * How present the scene 1 memory card is: 0 outside the flashback, 1 inside it, eased at both ends. The HTML card
 * and the 3D inset drawn in its window both read this, so they always appear and fade together.
 */
export function flashbackWeight(j: number): number {
  return smooth(ramp(j, M.flashbackStart - 0.06, M.flashbackStart + 0.04)) * (1 - smooth(ramp(j, M.flashbackEnd - 0.04, M.flashbackEnd + 0.06)));
}

/** Local beats of the install moment inside the card, as fractions of scene 1 (j - 1). */
export const INSTALL = {
  barStart: 0.06,
  barEnd: 0.26,
  rise: [0.24, 0.38] as const,
  split: [0.4, 0.52] as const,
  away: [0.55, 0.86] as const,
} as const;
