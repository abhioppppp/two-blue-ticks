import { create } from "zustand";

/** Engine lifecycle: checking → loading → ready, or unsupported (no WebGL2) / error. */
export type EngineStatus = "checking" | "unsupported" | "loading" | "ready" | "lost" | "error";

export interface EnvStore {
  engine: EngineStatus;
  engineNote: string | null;
  reducedMotion: boolean;
  /** Bumped to remount the canvas (Retry). */
  canvasKey: number;
}

export const useEnvStore = create<EnvStore>()(() => ({
  engine: "checking",
  engineNote: null,
  reducedMotion: false,
  canvasKey: 0,
}));
