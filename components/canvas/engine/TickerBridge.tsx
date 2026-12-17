"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { gsap } from "@/lib/animation/gsap";
import { cameraRig } from "@/lib/camera/rig";
import { experiment } from "@/lib/experiments/runtime";
import { journey } from "@/lib/journey/runtime";
import { useExperimentStore } from "@/stores/experiment";
import { useEnvStore } from "@/stores/env";
import { useJourneyStore } from "@/stores/journey";
import { precompile } from "@/lib/three/precompile";
import { useMessageStore } from "@/stores/message";
import { objectState } from "../objectState";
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
      if (!renderGate.shouldRender(time * 1000, cameraRig.settled)) return;
      advance(get().clock.elapsedTime + Math.min(dt, MAX_DELTA));
      engineFrames.rendered++;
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
