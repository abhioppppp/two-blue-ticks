"use client";

import { SITE } from "@/content/site";
import { UI } from "@/content/ui";
import { scrollToScene } from "@/lib/animation/scroll";
import { useEnvStore } from "@/stores/env";
import { useExperimentStore } from "@/stores/experiment";
import { MemoryCard } from "./MemoryCard";
import { RouteMap } from "./RouteMap";
import { ScannerCard } from "./ScannerCard";
import { SettingsMenu, SoundToggle } from "./Settings";
import { StatusCard } from "./StatusCard";

/**
 * The fixed interface over the canvas: wordmark and Skip, the status card, the route map, the scene 1 memory card and the
 * engine notice. The caption and Go deeper panel are separate (Captions.tsx, DeeperPanel.tsx).
 */
export function Chrome() {
  const experiment = useExperimentStore((s) => s.active !== null);
  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 px-3 pt-2 md:px-6 md:pt-4">
        <div className="flex items-center justify-between gap-3">
          <p className="pointer-events-auto font-display text-lg font-semibold tracking-[-0.01em] whitespace-nowrap text-ink md:text-xl">
            {SITE.name}
          </p>
          <div className="hidden md:block xl:absolute xl:left-1/2 xl:-translate-x-1/2">
            <StatusCard />
          </div>
          <div className="flex items-center gap-1.5 md:gap-2">
            <SoundToggle />
            <SettingsMenu />
            <button
              type="button"
              onClick={() => scrollToScene("journey", { at: 0.6 })}
              aria-label={UI.skip}
              className="press pointer-events-auto min-h-10 rounded-pill bg-glass/90 px-3.5 text-sm font-semibold text-ink ring-1 ring-line hover:ring-graphite md:px-4"
            >
              <span className="lg:hidden" aria-hidden="true">
                {UI.skipShort}
              </span>
              <span className="hidden lg:inline" aria-hidden="true">
                {UI.skip}
              </span>
            </button>
          </div>
        </div>
        <div className="mt-1.5 md:hidden">
          <RouteMap />
        </div>
        <div className="mt-1.5 flex justify-center md:hidden">
          <StatusCard />
        </div>
      </header>
      {/* Desktop route map: steps aside while an experiment runs, so the whole miniature has room. */}
      <div
        data-on={!experiment}
        inert={experiment}
        className="fade pointer-events-none fixed top-1/2 right-4 z-20 hidden -translate-y-1/2 rounded-lg bg-glass/75 py-2 pr-1 pl-1.5 ring-1 ring-line/50 backdrop-blur-sm md:block"
      >
        <RouteMap />
      </div>
      <MemoryCard />
      <ScannerCard />
      <EngineNotice />
    </>
  );
}

function EngineNotice() {
  const engine = useEnvStore((s) => s.engine);
  if (engine !== "unsupported" && engine !== "error" && engine !== "lost") return null;
  // Without WebGL the illustrations say so in their corner; the full sentence is for screen readers.
  if (engine === "unsupported") {
    return (
      <p role="status" className="sr-only">
        {UI.engineUnsupported}
      </p>
    );
  }
  return (
    <div role="status" className="fixed top-[9.8rem] left-1/2 z-[25] w-[min(26rem,calc(100vw-1.5rem))] -translate-x-1/2 rounded-md bg-glass px-4 py-3 text-sm shadow ring-1 ring-line md:top-20">
      <p>{UI.engineError}</p>
      <button
        type="button"
        className="mt-1 min-h-10 font-semibold underline underline-offset-4"
        onClick={() => useEnvStore.setState((s) => ({ engine: "loading", engineNote: null, canvasKey: s.canvasKey + 1 }))}
      >
        {UI.retry}
      </button>
    </div>
  );
}
