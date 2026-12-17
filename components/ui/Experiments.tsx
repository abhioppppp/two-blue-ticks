"use client";

import { useEffect, useRef } from "react";
import { EXPERIMENT_IDS, type ExperimentId } from "@/config/experiments";
import { EXPERIMENT_UI as T, EXPERIMENTS, EXPERIMENTS_HEADING } from "@/content/experiments";
import { UI } from "@/content/ui";
import {
  cutNetwork,
  reconnectNetwork,
  replayExperiment,
  seekStep,
  startExperiment,
  stopExperiment,
  togglePlay,
} from "@/lib/experiments/runtime";
import { useExperimentStore } from "@/stores/experiment";
import { useJourneyStore } from "@/stores/journey";

/** Which list button opened the running experiment, so Back can return focus to it. */
const listButtonId = (id: ExperimentId) => `exp-open-${id}`;

/** Scene 10: the four experiments, as buttons. */
export function ExperimentList() {
  return (
    <section className="mt-3" aria-labelledby="exp-heading">
      <h3 id="exp-heading" className="text-sm font-semibold text-ink">
        {EXPERIMENTS_HEADING}
      </h3>
      <ul className="mt-1.5 grid grid-cols-2 gap-1.5" aria-label={T.listLabel}>
        {EXPERIMENT_IDS.map((id) => (
          <li key={id}>
            <button
              id={listButtonId(id)}
              type="button"
              onClick={() => startExperiment(id)}
              data-testid={`exp-${id}`}
              className="flex min-h-11 w-full items-center gap-2 rounded-md bg-plaster px-3 text-left text-sm font-semibold text-ink ring-1 ring-line hover:ring-graphite"
            >
              <ExperimentIcon id={id} />
              {EXPERIMENTS[id].name}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The running experiment, in the caption's place: what is happening now, its controls, Go deeper and the next
 * experiment. Esc or Back returns to the overview.
 */
export function ExperimentCard() {
  const id = useExperimentStore((s) => s.active);
  const status = useExperimentStore((s) => s.status);
  const playing = useExperimentStore((s) => s.playing);
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef<ExperimentId | null>(null);

  // Starting an experiment moves focus to its card; Back returns it to the button that started it.
  useEffect(() => {
    if (id && id !== shown.current) heading.current?.focus({ preventScroll: true });
    shown.current = id;
  }, [id]);

  useEffect(() => {
    if (!id) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || useJourneyStore.getState().deeper) return;
      back(id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [id]);

  if (!id || !status) return null;
  const exp = EXPERIMENTS[id];
  const index = EXPERIMENT_IDS.indexOf(id);
  const nextId = EXPERIMENT_IDS[(index + 1) % EXPERIMENT_IDS.length]!;
  const net = status.net;

  return (
    <div data-testid="experiment" data-experiment={id} data-step={status.step} data-done={status.done}>
      <div className="flex items-start justify-between gap-3">
        <p className="pt-1 text-xs text-ink-soft">
          {EXPERIMENTS_HEADING} · {T.ofTotal(index + 1, EXPERIMENT_IDS.length)}
        </p>
        <button
          type="button"
          onClick={() => back(id)}
          data-testid="exp-back"
          className="-mt-1 -mr-2 inline-flex min-h-10 items-center gap-1.5 rounded-pill px-3 text-sm font-semibold text-ink ring-1 ring-line hover:ring-graphite"
        >
          <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
            <path d="M10 6 H2 M5.5 2.5 L2 6 L5.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          {T.back}
        </button>
      </div>
      <h2
        ref={heading}
        tabIndex={-1}
        className="mt-0.5 font-display text-[1.6rem] leading-[1.08] font-semibold tracking-[-0.01em] text-ink outline-none md:text-[1.95rem]"
      >
        {exp.headline}
      </h2>
      <p aria-live="polite" data-testid="exp-step" className="mt-2 min-h-[2.75em] text-base leading-snug text-pretty text-ink-soft">
        {exp.steps[status.step]}
      </p>

      {net ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {status.done || net.phase === "arrived" ? (
            <button type="button" onClick={replayExperiment} data-testid="exp-primary" className={PRIMARY}>
              {T.sendAgain}
            </button>
          ) : net.linkUp ? (
            <button type="button" onClick={cutNetwork} data-testid="exp-primary" className={PRIMARY}>
              <ScissorsIcon />
              {T.cut}
            </button>
          ) : (
            <button type="button" onClick={reconnectNetwork} data-testid="exp-primary" className={PRIMARY}>
              {T.reconnect}
            </button>
          )}
          {(net.retries > 0 || net.phase === "waiting") && (
            <p className="text-sm text-ink" data-testid="exp-retries">
              <span className="font-semibold">{T.retries(net.retries)}</span>{" "}
              <span className="text-ink-soft">· {T.illustrative}</span>
            </p>
          )}
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={status.done ? replayExperiment : togglePlay}
            data-testid="exp-primary"
            className={PRIMARY}
          >
            {status.done ? T.replay : playing ? T.pause : T.play}
          </button>
          <ol className="flex items-center gap-1" aria-label="Steps">
            {exp.steps.map((_, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => seekStep(i)}
                  aria-label={T.stepLabel(i + 1, exp.steps.length)}
                  aria-current={i === status.step ? "step" : undefined}
                  className="flex h-9 w-6 items-center justify-center"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-2 rounded-pill transition-all ${
                      i === status.step ? "w-5 bg-graphite" : i < status.step ? "w-2 bg-graphite" : "w-2 bg-line"
                    }`}
                  />
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4">
        <button
          type="button"
          onClick={() => useJourneyStore.setState({ deeper: id })}
          aria-haspopup="dialog"
          aria-label={`${UI.goDeeper}: ${exp.name}`}
          className={LINK}
        >
          {UI.goDeeper}
          <Arrow />
        </button>
        <button type="button" onClick={() => startExperiment(nextId)} data-testid="exp-next" className={LINK}>
          {T.next(EXPERIMENTS[nextId].name)}
          <Arrow />
        </button>
      </div>
    </div>
  );
}

function back(id: ExperimentId) {
  stopExperiment();
  window.setTimeout(() => document.getElementById(listButtonId(id))?.focus({ preventScroll: true }), 30);
}

const PRIMARY =
  "inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-4 text-sm font-semibold text-plaster hover:bg-graphite";
const LINK =
  "inline-flex min-h-10 items-center gap-2 rounded-pill px-0.5 text-sm font-semibold text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink";

function Arrow() {
  return (
    <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
      <path d="M2 6 H10 M6.5 2.5 L10 6 L6.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function ScissorsIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
      <circle cx="4" cy="4.5" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="4" cy="11.5" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5.8 5.8 L14 12 M5.8 10.2 L14 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Small line icons in the interface's ink, never a meaning colour. */
function ExperimentIcon({ id }: { id: ExperimentId }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-graphite" aria-hidden="true">
      {id === "network" && (
        <>
          <path d="M3 8.5 a10 10 0 0 1 14 0" {...common} />
          <path d="M6 11.5 a6 6 0 0 1 8 0" {...common} />
          <circle cx="10" cy="14.6" r="1.2" fill="currentColor" />
          <path d="M3.5 3.5 L16.5 16.5" {...common} />
        </>
      )}
      {id === "photo" && (
        <>
          <rect x="2.5" y="4" width="15" height="12" rx="2" {...common} />
          <path d="M4.5 14 L8.5 9.5 L11.5 12.5 L13 11 L15.5 14" {...common} />
          <circle cx="13" cy="7.5" r="1.2" fill="currentColor" />
        </>
      )}
      {id === "group" && (
        <>
          <circle cx="7" cy="7" r="2.4" {...common} />
          <circle cx="13.5" cy="7.8" r="2" {...common} />
          <path d="M2.8 16 a4.4 4.4 0 0 1 8.4 0" {...common} />
          <path d="M11.4 13.2 a3.8 3.8 0 0 1 6 2.8" {...common} />
        </>
      )}
      {id === "laptop" && (
        <>
          <rect x="4" y="4.5" width="12" height="8.5" rx="1.2" {...common} />
          <path d="M2 15.5 H18" {...common} />
        </>
      )}
    </svg>
  );
}
