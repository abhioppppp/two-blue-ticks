"use client";

import { useEffect, useRef } from "react";
import { memorySlot } from "@/components/canvas/memorySlot";
import { MemoryIllustration } from "@/components/fallback/MemoryIllustration";
import { FLASHBACK_LABEL } from "@/content/captions";
import { gsap } from "@/lib/animation/gsap";
import { flashbackWeight } from "@/lib/journey/flashback";
import { journey } from "@/lib/journey/runtime";
import { showsIllustrations, useEnvStore } from "@/stores/env";

/**
 * Scene 1, the flashback: an inset "memory card" while the camera stays on your phone and the message (DECISIONS.md
 * D-38, D-39). The card is HTML: a cool frame and a clear label. Its window is left empty; the 3D install moment is
 * drawn into that rectangle on the one canvas (or, in the illustrated version, an SVG drawing fills it). Opacity follows journey progress every tick, so the card and the 3D
 * inset fade together and nothing depends on time.
 */
export function MemoryCard() {
  const card = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const illustrated = useEnvStore((s) => showsIllustrations(s.engine));

  useEffect(() => {
    memorySlot.current = slot.current;
    let last = -1;
    const tick = () => {
      const w = flashbackWeight(journey.j);
      memorySlot.on = w;
      if (w === last || !card.current) return;
      last = w;
      const el = card.current;
      el.style.opacity = String(w);
      el.style.visibility = w > 0.01 ? "visible" : "hidden";
      el.style.setProperty("--memory-in", String(w));
    };
    tick();
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      memorySlot.current = null;
      memorySlot.on = 0;
    };
  }, []);

  return (
    <div
      ref={card}
      data-testid="flashback"
      className="memory-card pointer-events-none fixed top-[10.1rem] left-1/2 z-10 w-[min(17.5rem,calc(100vw-2.5rem))] -translate-x-1/2 md:top-[6.4rem] md:left-[2.1rem] md:w-[25.5rem] md:translate-x-0"
      style={{ opacity: 0, visibility: "hidden" }}
    >
      {/* The window: transparent, so the canvas shows through. Its frame is an outer shadow, which also covers the
          square corners of the canvas rectangle outside the rounded edge. */}
      <div ref={slot} className="memory-window aspect-[16/10] w-full overflow-hidden rounded-[0.85rem] md:aspect-[16/11]">
        {/* Without the 3D view, the install moment is drawn here instead. */}
        {illustrated && <MemoryIllustration />}
      </div>
      <p className="absolute top-0 left-1/2 flex -translate-x-1/2 -translate-y-[62%] items-center gap-1.5 rounded-pill bg-flashback px-3 py-1 text-[0.8rem] font-semibold whitespace-nowrap text-ink shadow-sm ring-1 ring-graphite/25 md:gap-2 md:px-4 md:text-sm">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true">
          <path d="M3.2 5.2 A5.6 5.6 0 1 1 2.6 9.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M1.6 2.6 L3.2 5.6 L6.2 4.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8 5 V8.2 L10 9.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        {FLASHBACK_LABEL}
      </p>
    </div>
  );
}
