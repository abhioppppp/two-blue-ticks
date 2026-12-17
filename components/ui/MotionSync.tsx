"use client";

import { useEffect } from "react";
import { useEnvStore } from "@/stores/env";
import { useSettingsStore } from "@/stores/settings";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Loads the saved settings after the first render (so server and client agree), and is the one writer of the motion
 * preference in effect: the Settings choice, or the device's when the choice is "Match this device". Written to
 * `data-motion` on <html> for CSS and the scroll helpers, and to the env store.
 */
export function MotionSync() {
  useEffect(() => {
    void useSettingsStore.persist.rehydrate();
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const apply = () => {
      const choice = useSettingsStore.getState().motion;
      const reduce = choice === "reduce" || (choice === "system" && query.matches);
      document.documentElement.dataset.motion = reduce ? "reduce" : "full";
      if (useEnvStore.getState().reducedMotion !== reduce) useEnvStore.setState({ reducedMotion: reduce });
    };
    apply();
    query.addEventListener("change", apply);
    const unsub = useSettingsStore.subscribe((s, prev) => {
      if (s.motion !== prev.motion) apply();
    });
    return () => {
      query.removeEventListener("change", apply);
      unsub();
    };
  }, []);
  return null;
}
