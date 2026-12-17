"use client";

import "lenis/dist/lenis.css";
import Lenis from "lenis";
import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/animation/gsap";
import { getLenis, registerLenis } from "@/lib/animation/scroll";
import { useEnvStore } from "@/stores/env";
import { useJourneyStore } from "@/stores/journey";

const FINE_POINTER_QUERY = "(pointer: fine)";

/**
 * Lenis smooth wheel scrolling on fine pointers only; native scroll on touch and under reduced motion. Stepped from
 * GSAP's ticker (prioritised), so the scroll rig and the camera read this frame's scroll in the same tick.
 * Also pauses scrolling while a Go deeper panel is open.
 */
export function SmoothScroll() {
  const reducedMotion = useEnvStore((s) => s.reducedMotion);
  const paused = useJourneyStore((s) => s.deeper !== null);

  useEffect(() => {
    const fine = window.matchMedia(FINE_POINTER_QUERY);
    let lenis: Lenis | null = null;
    const tick = (time: number) => lenis?.raf(time * 1000);
    const teardown = () => {
      if (!lenis) return;
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenis = null;
      registerLenis(null);
    };
    const setup = () => {
      teardown();
      if (!fine.matches || reducedMotion) return;
      lenis = new Lenis({ autoRaf: false, anchors: false });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick, false, true);
      registerLenis(lenis);
    };
    setup();
    fine.addEventListener("change", setup);
    return () => {
      fine.removeEventListener("change", setup);
      teardown();
    };
  }, [reducedMotion]);

  useEffect(() => {
    const root = document.documentElement;
    if (!paused) return;
    getLenis()?.stop();
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = "";
      getLenis()?.start();
    };
  }, [paused]);

  return null;
}
