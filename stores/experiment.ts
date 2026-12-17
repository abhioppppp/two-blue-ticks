import { create } from "zustand";
import type { ExperimentId } from "@/config/experiments";
import type { ExpStatus } from "@/lib/experiments/status";

/**
 * The discrete view of the running experiment for React: which one is open, whether its clock runs, and its status
 * (updated only when something shown changes, never per frame). The clock itself is `experiment.t`
 * (lib/experiments/runtime.ts).
 */
export interface ExperimentStore {
  active: ExperimentId | null;
  playing: boolean;
  status: ExpStatus | null;
}

export const useExperimentStore = create<ExperimentStore>()(() => ({ active: null, playing: false, status: null }));
