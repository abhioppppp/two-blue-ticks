import type { ExperimentId } from "@/config/experiments";
import { durationOf, linkUpAt, sameStatus, statusAt, stepTimes, type Cut } from "@/lib/experiments/status";
import { useExperimentStore } from "@/stores/experiment";

/**
 * The running experiment's clock, a plain object read by the 3D scene inside `useFrame` (like `journey.j`). Only
 * `tickExperiment` advances it, once per GSAP tick (components/ui/ExperimentDriver.tsx); the actions below are the
 * visitor's buttons. Nothing about the visitor's own message is involved.
 */
export const experiment = {
  id: null as ExperimentId | null,
  t: 0,
  playing: false,
  cuts: [] as Cut[],
};

/** A tick never advances the clock by more than this, so a stalled tab does not skip a whole step. */
const MAX_STEP = 0.1;

function publish(): void {
  const s = useExperimentStore.getState();
  const status = experiment.id ? statusAt(experiment.id, experiment.t, experiment.cuts) : null;
  const same = s.active === experiment.id && s.playing === experiment.playing && (status && s.status ? sameStatus(status, s.status) : status === s.status);
  if (!same) useExperimentStore.setState({ active: experiment.id, playing: experiment.playing, status });
}

export function startExperiment(id: ExperimentId): void {
  experiment.id = id;
  experiment.t = 0;
  experiment.cuts = [];
  experiment.playing = true;
  publish();
}

export function stopExperiment(): void {
  if (!experiment.id) return;
  experiment.id = null;
  experiment.playing = false;
  experiment.t = 0;
  experiment.cuts = [];
  publish();
}

export function tickExperiment(dt: number): void {
  if (!experiment.id || !experiment.playing) return;
  experiment.t += Math.min(Math.max(0, dt), MAX_STEP);
  const end = durationOf(experiment.id);
  if (end !== null && experiment.t >= end) {
    experiment.t = end;
    experiment.playing = false;
  } else if (statusAt(experiment.id, experiment.t, experiment.cuts).done) {
    experiment.playing = false;
  }
  publish();
}

/** Play or pause a scripted experiment; at its end, play starts it again. */
export function togglePlay(): void {
  if (!experiment.id) return;
  const end = durationOf(experiment.id);
  if (end !== null && experiment.t >= end) experiment.t = 0;
  experiment.playing = !experiment.playing;
  publish();
}

export function replayExperiment(): void {
  if (experiment.id) startExperiment(experiment.id);
}

/** Jump to the start of a step (scripted experiments) and keep playing from there. */
export function seekStep(i: number): void {
  if (!experiment.id) return;
  const at = stepTimes(experiment.id)[i];
  if (at === undefined) return;
  experiment.t = at;
  experiment.playing = true;
  publish();
}

export function networkUp(): boolean {
  return linkUpAt(experiment.cuts, experiment.t);
}

/** Cut the network now. The clock keeps running, so the visitor sees the retries. */
export function cutNetwork(): void {
  if (experiment.id !== "network" || !networkUp()) return;
  experiment.cuts = [...experiment.cuts, { at: experiment.t, until: null }];
  experiment.playing = true;
  publish();
}

export function reconnectNetwork(): void {
  if (experiment.id !== "network" || networkUp()) return;
  experiment.cuts = experiment.cuts.map((c) => (c.until === null ? { ...c, until: experiment.t } : c));
  experiment.playing = true;
  publish();
}
