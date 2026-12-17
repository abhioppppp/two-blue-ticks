"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { TIERS, type QualityLevel } from "@/config/quality";
import { Adapter, guessTier, levelOfTier, levelsFor, type DeviceSignals } from "@/lib/quality/adapt";
import { precompile } from "@/lib/three/precompile";
import { setDrawMinSize, setShadowMinSize } from "@/lib/three/shadowDetail";
import { useEnvStore } from "@/stores/env";
import { useSettingsStore, type QualityChoice } from "@/stores/settings";
import { frameTiming } from "./frameTiming";
import { renderGate } from "./renderGate";

function deviceSignals(gl: WebGL2RenderingContext | WebGLRenderingContext): DeviceSignals {
  let renderer = "";
  try {
    renderer = String(gl.getParameter(gl.RENDERER) ?? "");
  } catch {
    renderer = "";
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    coarse: window.matchMedia("(pointer: coarse)").matches,
    cores: nav.hardwareConcurrency || 4,
    memory: nav.deviceMemory,
    software: /swiftshader|llvmpipe|software|basic render/i.test(renderer),
  };
}

/**
 * Applies the quality tier (config/quality.ts) and, on Auto, adapts it to the measured frame rate: the pixel ratio
 * first, then the tier. A manual choice in Settings fixes the tier at its best pixel ratio. The sun's shadows read
 * the tier from the env store (environment/Daylight.tsx).
 */
export function QualityController() {
  const gl = useThree((s) => s.gl);
  const setDpr = useThree((s) => s.setDpr);
  const get = useThree((s) => s.get);

  useEffect(() => {
    const levels = levelsFor(window.devicePixelRatio || 1);
    const guess = guessTier(deviceSignals(gl.getContext()));
    let adapter: Adapter | null = null;

    const apply = (level: QualityLevel, auto: boolean) => {
      const prev = useEnvStore.getState().quality;
      setDpr(level.dpr);
      setShadowMinSize(TIERS[level.tier].shadowMinSize);
      setDrawMinSize(TIERS[level.tier].drawMinSize);
      useEnvStore.setState({ quality: { tier: level.tier, dpr: level.dpr, auto } });
      if (prev.tier !== level.tier) {
        // New shadow settings mean new shaders: compile them now rather than on the next visible frame.
        const { scene, camera } = get();
        void precompile(gl, scene, camera).then(() => renderGate.requestFrame(2));
      }
      renderGate.requestFrame(2);
    };

    const choose = (choice: QualityChoice) => {
      if (choice === "auto") {
        adapter = new Adapter(levels.length, levelOfTier(levels, guess));
        apply(levels[adapter.level]!, true);
      } else if (choice !== "illustrated") {
        adapter = null;
        apply(levels[levelOfTier(levels, choice)]!, false);
      }
    };

    choose(useSettingsStore.getState().quality);
    const unsub = useSettingsStore.subscribe((s, prev) => {
      if (s.quality !== prev.quality) choose(s.quality);
    });
    frameTiming.onFrame = (interval) => {
      if (!adapter) return;
      const next = adapter.frame(interval);
      if (next !== null) apply(levels[next]!, !adapter.locked);
    };
    return () => {
      unsub();
      frameTiming.onFrame = null;
    };
  }, [gl, setDpr, get]);

  return null;
}
