"use client";

import { useEffect, useRef } from "react";
import { J_MAX, SCENE_IDS } from "@/config/journey";
import { CAPTIONS } from "@/content/captions";
import { gsap } from "@/lib/animation/gsap";
import { scrollToScene } from "@/lib/animation/scroll";
import { journey } from "@/lib/journey/runtime";
import { useJourneyStore } from "@/stores/journey";
import { CarrierMark } from "./icons";

/**
 * The route map: one stop per scene. Vertical at the right edge on desktop, a strip at the top on mobile. Stops are
 * buttons that jump to their scene. The marker (a slip or a capsule, like the 3D object) is moved every tick from
 * journey progress, straight on the DOM, without React state.
 */
export function RouteMap() {
  const active = useJourneyStore((s) => s.snap.sceneIndex);
  const carrier = useJourneyStore((s) => s.snap.carrier);
  const markerV = useRef<HTMLDivElement>(null);
  const markerH = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let last = -1;
    const tick = () => {
      const j = journey.j;
      if (j === last) return;
      last = j;
      // Stops sit at the middle of each scene's span.
      const t = Math.min(1, Math.max(0, (j - 0.5) / (J_MAX - 1)));
      if (markerV.current) markerV.current.style.top = `${t * 100}%`;
      if (markerH.current) markerH.current.style.left = `${t * 100}%`;
    };
    tick();
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  return (
    <nav aria-label="Route map: jump to a stop" className="pointer-events-auto" data-testid="route-map">
      {/* Desktop: vertical, right edge */}
      <div className="relative hidden md:block">
        <div className="absolute top-[0.95rem] bottom-[0.95rem] left-[11px] w-0.5 rounded bg-line" aria-hidden="true" />
        <div className="absolute top-[0.95rem] bottom-[0.95rem] left-0 w-6" aria-hidden="true">
          <div ref={markerV} className="absolute left-0 -translate-y-1/2">
            <span className="flex h-6 w-6 items-center justify-center rounded-pill bg-glass shadow-sm ring-1 ring-line">
              <CarrierMark carrier={carrier} className="h-3.5 w-4" />
            </span>
          </div>
        </div>
        <ol className="relative flex flex-col gap-0.5">
          {SCENE_IDS.map((id, i) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => scrollToScene(id)}
                aria-current={i === active ? "step" : undefined}
                className="group flex min-h-[1.9rem] w-full items-center gap-3 rounded-md pr-2 text-left text-sm"
              >
                <span className="flex w-6 justify-center" aria-hidden="true">
                  <span
                    className={`h-2.5 w-2.5 rounded-pill ring-2 ring-plaster transition-colors ${
                      i <= active ? "bg-graphite" : "bg-line"
                    }`}
                  />
                </span>
                <span
                  className={`transition-colors group-hover:text-ink ${i === active ? "font-semibold text-ink" : "text-ink-soft"}`}
                >
                  {CAPTIONS[id].name}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      {/* Mobile: a strip */}
      <div className="relative md:hidden">
        <div className="absolute top-1/2 right-3 left-3 h-0.5 -translate-y-1/2 rounded bg-line" aria-hidden="true" />
        <div className="absolute top-1/2 right-3 left-3 -translate-y-1/2" aria-hidden="true">
          <div ref={markerH} className="absolute top-0 -translate-x-1/2 -translate-y-1/2">
            <span className="flex h-6 w-6 items-center justify-center rounded-pill bg-glass shadow-sm ring-1 ring-line">
              <CarrierMark carrier={carrier} className="h-3.5 w-4" />
            </span>
          </div>
        </div>
        <ol className="relative flex justify-between px-0.5">
          {SCENE_IDS.map((id, i) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => scrollToScene(id)}
                aria-current={i === active ? "step" : undefined}
                aria-label={`Stop ${i + 1}: ${CAPTIONS[id].name}`}
                className="flex h-8 w-6 items-center justify-center"
              >
                <span
                  className={`h-2 w-2 rounded-pill ring-2 ring-plaster ${i <= active ? "bg-graphite" : "bg-line"}`}
                  aria-hidden="true"
                />
              </button>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
