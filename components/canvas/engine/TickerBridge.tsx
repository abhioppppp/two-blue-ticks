"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { gsap } from "@/lib/animation/gsap";
import { stillIndexAt } from "@/lib/camera/pose";
import { cameraRig } from "@/lib/camera/rig";
import { experiment } from "@/lib/experiments/runtime";
import { journey } from "@/lib/journey/runtime";
import { crossfade, still } from "@/lib/motion/still";
import { useExperimentStore } from "@/stores/experiment";
import { useEnvStore } from "@/stores/env";
import { useJourneyStore } from "@/stores/journey";
import { precompile } from "@/lib/three/precompile";
import { useMessageStore } from "@/stores/message";
import { objectState } from "../objectState";
import { frameTiming } from "./frameTiming";
import { renderGate } from "./renderGate";

/** Frame counters for tests. */
export const engineFrames = { rendered: 0, ticks: 0 };

const MAX_DELTA = 1 / 20;
const WAKE_EVENTS = ["pointermove", "pointerdown", "wheel", "keydown", "touchstart", "scroll", "resize"] as const;

export function wakeEngine(): void {
  renderGate.wake(gsap.ticker.time * 1000);
}

declare global {
  interface Window {
    /** Read-only test hook. Holds journey numbers and the 3D object's state, never the message text. */
    __tbt?: {
      j: () => number;
      state: () => string;
      ticks: () => string;
      who: () => string;
      object: () => typeof objectState;
      settled: () => boolean;
      frames: () => typeof engineFrames;
      memory: () => { geometries: number; textures: number; programs: number };
      /** The last frame's draw calls and triangles (budgets, docs/BLUEPRINT.md §10). */
      render: () => { calls: number; triangles: number };
      /** The quality in effect: tier, pixel ratio, and whether it is still adapting. */
      quality: () => { tier: string; dpr: number; auto: boolean };
      /** Where the camera is (reduced motion holds it still within a shot). */
      camera: () => [number, number, number];
      /** The running experiment, if any: its id, clock and what the interface shows. */
      experiment: () => { id: string | null; t: number; step: number; ticks: string; who: string; phase: string | null; retries: number };
    };
  }
}

/**
 * The single loop: GSAP's ticker steps R3F (`frameloop="never"`) through the render gate, after Lenis and the
 * scroll rig have run in the same tick, so the camera always reads this frame's progress.
 */
export function TickerBridge() {
  const advance = useThree((s) => s.advance);
  const get = useThree((s) => s.get);

  useEffect(() => {
    renderGate.reset();
    for (const type of WAKE_EVENTS) window.addEventListener(type, wakeEngine, { passive: true });
    const onVisibility = () => (document.hidden ? renderGate.block("hidden") : renderGate.unblock("hidden"));
    document.addEventListener("visibilitychange", onVisibility);
    const unsubPause = useJourneyStore.subscribe((s, prev) => {
      if (s.deeper === prev.deeper) return;
      if (s.deeper) renderGate.block("paused");
      else renderGate.unblock("paused");
    });
    const unsubMessage = useMessageStore.subscribe((s, prev) => {
      // The online switch can move the camera's goal and the capsule glides; a new ciphertext changes textures.
      cameraRig.settled = false;
      if (s.override !== prev.override) wakeEngine();
      else renderGate.requestFrame(3);
    });

    // Starting, stopping or changing an experiment moves the camera; while one plays, things move without input.
    const unsubExperiment = useExperimentStore.subscribe((s, prev) => {
      if (s.active !== prev.active) cameraRig.settled = false;
      wakeEngine();
    });

    let lastTick: number | null = null;
    let lastJ = -1;
    let first = true;
    /** Whether the previous tick drew a frame, and when: the quality controller only sees back-to-back frames. */
    let lastRendered: number | null = null;
    /** Reduced motion: what the last frame showed (its still, or the experiment and its jumps). */
    let lastKey: string | null = null;
    let copyPending = false;
    const tick = (time: number) => {
      const dt = lastTick === null ? 0 : time - lastTick;
      lastTick = time;
      engineFrames.ticks++;
      // New progress means a new camera goal: not settled until CameraRig has caught up.
      if (journey.j !== lastJ) {
        lastJ = journey.j;
        cameraRig.settled = false;
      }
      if (experiment.id && experiment.playing) renderGate.requestFrame(1);

      // Reduced motion: the camera holds still shots (D-78). A new still is a new camera goal.
      const now = time * 1000;
      const reduced = useEnvStore.getState().reducedMotion;
      still.reduced = reduced;
      if (reduced) {
        const index = stillIndexAt(journey.j, useMessageStore.getState().override);
        if (index !== still.index) {
          still.index = index;
          cameraRig.settled = false;
        }
        // After a fade, the hidden copy must be refreshed with the frame now on screen.
        if (copyPending && now >= crossfade.fadingUntil) renderGate.requestFrame(1);
      }

      if (!renderGate.shouldRender(now, cameraRig.settled)) {
        lastRendered = null;
        return;
      }
      still.sig = 0;
      advance(get().clock.elapsedTime + Math.min(dt, MAX_DELTA));
      engineFrames.rendered++;
      if (reduced) {
        const key = experiment.id ? `e:${experiment.id}:${still.sig}` : `s:${still.index}`;
        if (lastKey !== null && key !== lastKey) {
          crossfade.show(now);
          copyPending = true;
        } else if (now >= crossfade.fadingUntil) {
          crossfade.copy(get().gl.domElement, now);
          copyPending = false;
        }
        lastKey = key;
      } else if (lastKey !== null) {
        lastKey = null;
        crossfade.clear();
      }
      if (lastRendered !== null) frameTiming.onFrame?.((time - lastRendered) * 1000);
      lastRendered = time;
      if (first) {
        first = false;
        useEnvStore.setState({ engine: "ready", engineNote: null });
        // Everything is mounted and lit now (environment included), so the shaders compiled are the ones used.
        const { gl, scene, camera } = get();
        void precompile(gl, scene, camera).then(() => wakeEngine());
      }
    };

    window.__tbt = {
      j: () => journey.j,
      state: () => useJourneyStore.getState().snap.state,
      ticks: () => useJourneyStore.getState().snap.ticks,
      who: () => useJourneyStore.getState().snap.who,
      object: () => ({ ...objectState }),
      settled: () => cameraRig.settled,
      frames: () => ({ ...engineFrames }),
      memory: () => {
        const info = get().gl.info;
        return { geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs?.length ?? 0 };
      },
      render: () => {
        const info = get().gl.info;
        return { calls: info.render.calls, triangles: info.render.triangles };
      },
      quality: () => ({ ...useEnvStore.getState().quality }),
      camera: () => get().camera.position.toArray(),
      experiment: () => {
        const s = useExperimentStore.getState().status;
        return {
          id: experiment.id,
          t: experiment.t,
          step: s?.step ?? -1,
          ticks: s?.ticks ?? "none",
          who: s?.who ?? "you",
          phase: s?.net?.phase ?? null,
          retries: s?.net?.retries ?? 0,
        };
      },
    };

    wakeEngine();
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      for (const type of WAKE_EVENTS) window.removeEventListener(type, wakeEngine);
      document.removeEventListener("visibilitychange", onVisibility);
      unsubPause();
      unsubMessage();
      unsubExperiment();
    };
  }, [advance, get]);

  return null;
}
