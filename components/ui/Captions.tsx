"use client";

import { SCENE_IDS, type SceneId } from "@/config/journey";
import { CAPTIONS } from "@/content/captions";
import { UI } from "@/content/ui";
import { useExperimentStore } from "@/stores/experiment";
import { useJourneyStore } from "@/stores/journey";
import { Composer } from "./Composer";
import { ExperimentCard, ExperimentList } from "./Experiments";
import { CipherBlock, OnlineSwitch, OpenResult } from "./SceneExtras";

const EXTRAS: Partial<Record<SceneId, () => React.ReactNode>> = {
  type: () => <Composer />,
  lock: () => <CipherBlock />,
  server: () => <CipherBlock />,
  offline: () => <OnlineSwitch />,
  unlock: () => <OpenResult />,
  journey: () => <ExperimentList />,
};

/**
 * The scene caption: headline, one sentence and Go deeper, lower left on desktop and a bottom sheet on mobile.
 * All eleven cards are stacked in one grid cell; only the current scene's card is visible and focusable. The same
 * words are in each scene's section for screen readers, so these visible copies are hidden from them, apart from
 * the controls. While an experiment runs, its card takes the overview caption's place.
 */
export function Captions() {
  const active = useJourneyStore((s) => s.snap.sceneIndex);
  const experiment = useExperimentStore((s) => s.active !== null);
  const open = (id: SceneId) => useJourneyStore.setState({ deeper: id });

  return (
    <aside
      aria-label="Current stop"
      className="sheet-bottom pointer-events-none fixed inset-x-2 z-20 grid md:inset-x-auto md:left-6 md:w-[26.5rem]"
    >
      {SCENE_IDS.map((id, i) => {
        const c = CAPTIONS[id];
        const on = i === active && !experiment;
        const Extra = EXTRAS[id];
        return (
          <article
            key={id}
            data-on={on}
            data-testid={`caption-${id}`}
            inert={!on}
            className="fade pointer-events-auto self-end rounded-lg bg-glass/95 px-5 pt-4 pb-4 shadow-[0_18px_40px_-18px_rgb(74_79_85/0.45)] ring-1 ring-line/60 backdrop-blur-sm [grid-area:1/1] data-[on=false]:translate-y-3 md:px-6 md:pt-5"
          >
            <p className="text-xs text-ink-soft" aria-hidden="true">
              {i + 1} of {SCENE_IDS.length}
            </p>
            <h2 aria-hidden="true" className="mt-0.5 font-display text-[1.6rem] leading-[1.08] font-semibold tracking-[-0.01em] text-balance text-ink md:text-[1.95rem]">
              {c.headline}
            </h2>
            <p aria-hidden="true" className="mt-2 text-base leading-snug text-pretty text-ink-soft">
              {c.sentence}
            </p>
            {Extra && <Extra />}
            <button
              type="button"
              onClick={() => open(id)}
              aria-haspopup="dialog"
              aria-label={`${UI.goDeeper}: ${c.name}`}
              className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-pill px-0.5 text-sm font-semibold text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink"
            >
              {UI.goDeeper}
              <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
                <path d="M2 6 H10 M6.5 2.5 L10 6 L6.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </article>
        );
      })}
      <article
        data-on={experiment}
        inert={!experiment}
        aria-label="Experiment"
        className="fade pointer-events-auto self-end rounded-lg bg-glass/95 px-5 pt-4 pb-3 shadow-[0_18px_40px_-18px_rgb(74_79_85/0.45)] ring-1 ring-line/60 backdrop-blur-sm [grid-area:1/1] data-[on=false]:translate-y-3 md:px-6 md:pt-5"
      >
        <ExperimentCard />
      </article>
    </aside>
  );
}
