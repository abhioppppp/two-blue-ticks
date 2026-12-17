"use client";

import { useEffect } from "react";
import { SCENE_IDS } from "@/config/journey";
import { gsap, ScrollTrigger } from "@/lib/animation/gsap";
import { layout, resumePendingJump, scrollToOffset, settlePendingJump } from "@/lib/animation/scroll";
import { offsetFor, progressAt } from "@/lib/journey/progress";
import { journey, setProgress } from "@/lib/journey/runtime";
import { useJourneyStore } from "@/stores/journey";

/** Id of the element whose top marks the end of the journey (j = 11): the start of the footer's run-up. */
export const JOURNEY_END_ID = "journey-end";

/**
 * The scroll rig: one master timeline. Section offsets are measured on every ScrollTrigger refresh (resize, fonts,
 * load), and each GSAP tick maps the scroll position to journey progress `j`. Nothing else decides what scene or
 * state we are in, so slow, fast, reversed, jumped and refreshed scrolling all agree.
 */
export function JourneyScroll() {
  useEffect(() => {
    // Read-only test hook for the journey's numbers, which work without the 3D view too (the illustrated version).
    // The 3D engine adds its own readings on top (engine/TickerBridge.tsx). Never the message text.
    if (!window.__tbt) {
      window.__tbt = {
        j: () => journey.j,
        state: () => useJourneyStore.getState().snap.state,
        ticks: () => useJourneyStore.getState().snap.ticks,
        who: () => useJourneyStore.getState().snap.who,
      } as NonNullable<Window["__tbt"]>;
    }
    const measure = () => {
      const y = window.scrollY;
      layout.sections = SCENE_IDS.map((id) => {
        const el = document.getElementById(id);
        return { top: el ? el.getBoundingClientRect().top + y : 0 };
      });
      const end = document.getElementById(JOURNEY_END_ID);
      layout.scrollEnd = end ? end.getBoundingClientRect().top + y - window.innerHeight : 0;
    };
    const onRefresh = () => {
      measure();
      resumePendingJump();
    };

    let last = -1;
    const tick = () => {
      const y = window.scrollY;
      if (y === last && layout.sections.length) return;
      last = y;
      settlePendingJump(y);
      setProgress(progressAt(layout.sections, layout.scrollEnd, y));
    };

    // A ScrollTrigger over the whole journey makes GSAP measure and refresh at the right moments.
    const st = ScrollTrigger.create({ trigger: document.body, start: "top top", end: "bottom bottom" });
    ScrollTrigger.addEventListener("refresh", onRefresh);
    const ro = new ResizeObserver(() => ScrollTrigger.refresh());
    ro.observe(document.body);
    measure();
    tick();
    gsap.ticker.add(tick);
    // A real resize changes every section's height: keep the visitor at the same point of the story rather than
    // the same pixel offset. Height-only changes on touch screens are the URL bar or keyboard, and are ignored.
    const fine = window.matchMedia("(pointer: fine)");
    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const remeasure = () => {
      const keep = journey.j;
      const real = window.innerWidth !== lastW || (fine.matches && window.innerHeight !== lastH);
      lastW = window.innerWidth;
      lastH = window.innerHeight;
      measure();
      if (real && layout.sections.length) scrollToOffset(offsetFor(layout.sections, layout.scrollEnd, keep), { immediate: true });
      last = -1;
    };
    window.addEventListener("resize", remeasure);
    return () => {
      gsap.ticker.remove(tick);
      ScrollTrigger.removeEventListener("refresh", onRefresh);
      window.removeEventListener("resize", remeasure);
      ro.disconnect();
      st.kill();
    };
  }, []);

  return null;
}
