import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * The visitor's settings, the only thing the site keeps between visits (DECISIONS.md D-15): quality, motion and
 * sound. Never the message. Rehydrated after the first render (SettingsSync), so the server render and the first
 * client render agree.
 */
export type QualityChoice = "auto" | "high" | "medium" | "low" | "illustrated";
export type MotionChoice = "system" | "reduce" | "full";

export interface SettingsStore {
  quality: QualityChoice;
  motion: MotionChoice;
  /** Off by default (brief §9). */
  sound: boolean;
}

export const SETTINGS_KEY = "tbt-settings";

export const DEFAULT_SETTINGS: SettingsStore = { quality: "auto", motion: "system", sound: false };

export const useSettingsStore = create<SettingsStore>()(
  persist(() => ({ ...DEFAULT_SETTINGS }), {
    name: SETTINGS_KEY,
    version: 1,
    storage: createJSONStorage(() => localStorage),
    skipHydration: true,
    // Only these three fields, whatever else is ever added to the store.
    partialize: (s) => ({ quality: s.quality, motion: s.motion, sound: s.sound }),
  }),
);
