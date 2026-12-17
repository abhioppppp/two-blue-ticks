"use client";

import { useEffect } from "react";
import { sceneIndex } from "@/config/journey";
import { gsap } from "@/lib/animation/gsap";
import { stopExperiment, tickExperiment } from "@/lib/experiments/runtime";
import { useJourneyStore } from "@/stores/journey";

const OVERVIEW = sceneIndex("journey");

/**
 * Advances the running experiment's clock once per GSAP tick (before the 3D view draws, which reads it), and ends
 * the experiment when the visitor scrolls back out of the overview. Lives outside the canvas, so the experiment's
 * card works without WebGL too.
 */
export function ExperimentDriver() {
  useEffect(() => {
    // Go deeper pauses the experiment too, like the journey.
    const tick = (_time: number, deltaMs: number) => {
      if (!useJourneyStore.getState().deeper) tickExperiment(deltaMs / 1000);
    };
    gsap.ticker.add(tick);
    const unsub = useJourneyStore.subscribe((s, prev) => {
      if (s.snap.sceneIndex !== prev.snap.sceneIndex && s.snap.sceneIndex < OVERVIEW) stopExperiment();
    });
    return () => {
      gsap.ticker.remove(tick);
      unsub();
    };
  }, []);
  return null;
}
