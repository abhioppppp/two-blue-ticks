import { create } from "zustand";
import type { Tier } from "@/config/quality";

/** Engine lifecycle: checking → loading → ready, or unsupported (no WebGL2) / error / lost, or off (the visitor chose
 *  the illustrations). */
export type EngineStatus = "checking" | "unsupported" | "loading" | "ready" | "lost" | "error" | "off";

export interface EnvStore {
  engine: EngineStatus;
  engineNote: string | null;
  /** The motion preference in effect: the setting, or the device's when the setting is "system". */
  reducedMotion: boolean;
  /** Bumped to remount the canvas (Retry). */
  canvasKey: number;
  /** The quality in effect (config/quality.ts); `auto` while it is still adapting to measured frame rate. */
  quality: { tier: Tier; dpr: number; auto: boolean };
}

export const useEnvStore = create<EnvStore>()(() => ({
  engine: "checking",
  engineNote: null,
  reducedMotion: false,
  canvasKey: 0,
  quality: { tier: "high", dpr: 1.75, auto: true },
}));

/** The illustrated (no-WebGL) version is shown when the 3D view can't run, or when the visitor chooses it. */
export function showsIllustrations(engine: EngineStatus): boolean {
  return engine === "unsupported" || engine === "error" || engine === "off";
}
