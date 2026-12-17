"use client";

import { useEffect } from "react";
import { MILESTONES as M } from "@/config/journey";
import { gsap } from "@/lib/animation/gsap";
import { onVisibility, play, setSoundEnabled, type SoundName } from "@/lib/audio/sound";
import { journey } from "@/lib/journey/runtime";
import type { Ticks } from "@/lib/state/machine";
import { useExperimentStore } from "@/stores/experiment";
import { useJourneyStore } from "@/stores/journey";
import { useSettingsStore } from "@/stores/settings";

const TICK_SOUND: Partial<Record<Ticks, SoundName>> = { clock: "send", sent: "sent", delivered: "delivered", read: "read" };
const TICK_ORDER: readonly Ticks[] = ["none", "clock", "sent", "delivered", "read"];

/** Further than this in one step is a jump (route map, Skip, a refresh): no sounds for what was skipped. */
const MAX_STEP = 0.6;

/**
 * Plays a sound when the story moves forward through a moment: sending, the seal, the scanner, each tick, the unlock.
 * Only forwards, and never for a jump. Experiments use the same sounds, plus the network cut and each retry.
 */
export function SoundSync() {
  useEffect(() => {
    const syncEnabled = () => setSoundEnabled(useSettingsStore.getState().sound);
    syncEnabled();
    const unsubSettings = useSettingsStore.subscribe((s, prev) => {
      if (s.sound !== prev.sound) syncEnabled();
    });
    const vis = () => onVisibility(document.hidden);
    document.addEventListener("visibilitychange", vis);

    const unsubJourney = useJourneyStore.subscribe((s, prev) => {
      const a = prev.snap;
      const b = s.snap;
      if (b.j <= a.j || b.j - a.j > MAX_STEP || useExperimentStore.getState().active) return;
      if (a.state === "draft" && b.state === "sealed") play("seal");
      if (a.who === "nobody" && b.who === "both") play("unlock");
      if (TICK_ORDER.indexOf(b.ticks) === TICK_ORDER.indexOf(a.ticks) + 1) {
        const name = TICK_SOUND[b.ticks];
        if (name) play(name);
      }
    });

    // The scanner's sweep is not a state change: watch progress cross it.
    let lastJ = journey.j;
    const tick = () => {
      const j = journey.j;
      if (j !== lastJ) {
        if (lastJ < M.scanStart && j >= M.scanStart && j - lastJ <= MAX_STEP) play("scan");
        lastJ = j;
      }
    };
    gsap.ticker.add(tick);

    const unsubExp = useExperimentStore.subscribe((s, prev) => {
      const a = prev.status;
      const b = s.status;
      if (!a || !b || s.active !== prev.active) return;
      if (TICK_ORDER.indexOf(b.ticks) > TICK_ORDER.indexOf(a.ticks)) {
        const name = TICK_SOUND[b.ticks];
        if (name) play(name);
      }
      if (a.who !== "both" && b.who === "both") play("unlock");
      if (a.net && b.net) {
        if (a.net.linkUp && !b.net.linkUp) play("cut");
        else if (b.net.retries > a.net.retries && b.net.retries < 1000) play("retry");
      }
    });

    return () => {
      unsubSettings();
      unsubJourney();
      unsubExp();
      gsap.ticker.remove(tick);
      document.removeEventListener("visibilitychange", vis);
      setSoundEnabled(false);
    };
  }, []);
  return null;
}
