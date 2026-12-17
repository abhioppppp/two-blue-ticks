import { create } from "zustand";
import type { DeeperId } from "@/content/deeper";
import { snapshot, type Snapshot } from "@/lib/state/machine";

/**
 * The discrete view of the journey for React: updated only when something the interface shows changes
 * (`sameDiscrete`), never per frame. Continuous progress lives in `journey.j` (lib/journey/runtime.ts).
 */
export interface JourneyStore {
  snap: Snapshot;
  /** The open Go deeper panel (a scene's or an experiment's), which pauses the journey. */
  deeper: DeeperId | null;
}

export const useJourneyStore = create<JourneyStore>()(() => ({ snap: snapshot(0, null), deeper: null }));
