"use client";

import { useEffect } from "react";
import { useEnvStore } from "@/stores/env";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** The one writer of the motion preference: `data-motion` on <html> for CSS and scroll helpers, and the env store. */
export function MotionSync() {
  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const apply = () => {
      document.documentElement.dataset.motion = query.matches ? "reduce" : "full";
      useEnvStore.setState({ reducedMotion: query.matches });
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  return null;
}
