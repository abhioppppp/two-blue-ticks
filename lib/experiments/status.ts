import { GROUP, LAPTOP, NET, PHOTO, type ExperimentId } from "@/config/experiments";
import type { Ticks, Who } from "@/lib/state/machine";

/**
 * What each experiment shows at time `t` (seconds since it started). Pure, like the journey's state machine: the
 * caption, the status card and the 3D pieces all read these, so they cannot disagree, and replaying gives the same
 * run every time.
 */

/** A network cut, in experiment seconds. `until` is null while the network is still down. */
export interface Cut {
  at: number;
  until: number | null;
}

export type NetPhase = "ready" | "sending" | "waiting" | "arrived";

export interface NetState {
  phase: NetPhase;
  /** While sending: how far along the way to the server, 0 to 1. */
  progress: number;
  /** When the current (or last) try set off. */
  attemptAt: number;
  /** The last capsule caught on the way by a cut: when, and how far it had got. */
  lost: { at: number; progress: number } | null;
  /** While waiting: how far through a failed try's hop out to the break and back, 0 to 1; null between tries. */
  hop: number | null;
  /** Tries after the first one. */
  retries: number;
  linkUp: boolean;
  arrivedAt: number | null;
}

/** The network experiment's captions, in this order (content/experiments.ts). */
export const NET_STEPS = ["sending", "lost", "waiting", "resending", "arrived", "arrivedNoCut"] as const;
export type NetStep = (typeof NET_STEPS)[number];

export function linkUpAt(cuts: readonly Cut[], time: number): boolean {
  return !cuts.some((c) => time >= c.at && (c.until === null || time < c.until));
}

/** When the network comes back after `time`, if it is down then; null if it is still down with no end. */
function backAfter(cuts: readonly Cut[], time: number): number | null {
  const c = cuts.find((x) => time >= x.at && (x.until === null || time < x.until));
  return c ? c.until : time;
}

/** The next try after a failure at `from`: after the retry interval, or just after the network returns. */
function nextTry(cuts: readonly Cut[], from: number): number {
  let next = from + NET.retryEvery;
  const back = backAfter(cuts, from);
  if (back !== null && back + NET.resendDelay < next) next = Math.max(from + 0.05, back + NET.resendDelay);
  return next;
}

export function networkAt(t: number, cuts: readonly Cut[]): NetState {
  const base = { linkUp: linkUpAt(cuts, t), lost: null as NetState["lost"], hop: null, arrivedAt: null };
  if (t < NET.start) return { ...base, phase: "ready", progress: 0, attemptAt: NET.start, retries: 0 };
  let a: number = NET.start;
  let lost: NetState["lost"] = null;
  for (let tries = 0; tries < 10_000; tries++) {
    if (linkUpAt(cuts, a)) {
      const end = a + NET.travel;
      const cut = cuts.find((c) => c.at > a && c.at < end);
      if (!cut || t < cut.at) {
        if (t < end) return { ...base, lost, phase: "sending", progress: (t - a) / NET.travel, attemptAt: a, retries: tries };
        if (!cut) return { ...base, lost, phase: "arrived", progress: 1, attemptAt: a, retries: tries, arrivedAt: end };
      }
      lost = { at: cut!.at, progress: (cut!.at - a) / NET.travel };
      const next = nextTry(cuts, cut!.at);
      if (t < next) return { ...base, lost, phase: "waiting", progress: 0, attemptAt: a, retries: tries };
      a = next;
    } else {
      const next = nextTry(cuts, a);
      if (t < next) {
        const hop = t < a + NET.hop ? (t - a) / NET.hop : null;
        return { ...base, lost, phase: "waiting", progress: 0, attemptAt: a, retries: tries, hop };
      }
      a = next;
    }
  }
  return { ...base, lost, phase: "waiting", progress: 0, attemptAt: a, retries: 10_000 };
}

export function netStep(s: NetState, t: number, cutCount: number): NetStep {
  if (s.phase === "arrived") return cutCount > 0 ? "arrived" : "arrivedNoCut";
  if (s.phase === "waiting") return s.lost && t - s.lost.at < NET.lostNote ? "lost" : "waiting";
  return s.retries > 0 || s.lost ? "resending" : "sending";
}

export interface ExpStatus {
  /** Index into the experiment's captions (content/experiments.ts). */
  step: number;
  ticks: Ticks;
  who: Who;
  /** "You and the group" instead of "You and your friend". */
  group: boolean;
  /** Finished: the clock stops, and the 3D view can rest. */
  done: boolean;
  /** Cut the network only. */
  net: NetState | null;
}

function stepIndex(steps: readonly number[], t: number): number {
  let i = 0;
  while (i + 1 < steps.length && t >= steps[i + 1]!) i++;
  return i;
}

function ticks(t: number, send: number, onServer: number, delivered: number): Ticks {
  if (t < send) return "none";
  if (t < onServer) return "clock";
  return t < delivered ? "sent" : "delivered";
}

function who(t: number, locked: number, opened: number): Who {
  if (t < locked) return "you";
  return t < opened ? "nobody" : "both";
}

export function statusAt(id: ExperimentId, t: number, cuts: readonly Cut[] = []): ExpStatus {
  switch (id) {
    case "network": {
      const net = networkAt(t, cuts);
      const done = net.arrivedAt !== null && t >= net.arrivedAt + NET.settle;
      const step = NET_STEPS.indexOf(netStep(net, t, cuts.length));
      return { step, ticks: net.phase === "arrived" ? "sent" : "clock", who: "nobody", group: false, done, net };
    }
    case "photo":
      return {
        step: stepIndex(PHOTO.steps, t),
        ticks: ticks(t, PHOTO.steps[1]!, PHOTO.message[1], PHOTO.delivered),
        who: who(t, PHOTO.locked, PHOTO.opened),
        group: false,
        done: t >= PHOTO.end,
        net: null,
      };
    case "group":
      return {
        step: stepIndex(GROUP.steps, t),
        ticks: ticks(t, GROUP.steps[1]!, GROUP.message[1], GROUP.delivered),
        who: who(t, GROUP.message[0], GROUP.opened),
        group: true,
        done: t >= GROUP.end,
        net: null,
      };
    case "laptop":
      return {
        step: stepIndex(LAPTOP.steps, t),
        ticks: ticks(t, LAPTOP.steps[1]!, LAPTOP.onServer, LAPTOP.delivered),
        who: who(t, LAPTOP.copyAppear[2], LAPTOP.opened),
        group: false,
        done: t >= LAPTOP.end,
        net: null,
      };
  }
}

/** How long a scripted experiment runs; the network experiment has no fixed end. */
export function durationOf(id: ExperimentId): number | null {
  if (id === "photo") return PHOTO.end;
  if (id === "group") return GROUP.end;
  if (id === "laptop") return LAPTOP.end;
  return null;
}

/** Start times of each caption, for the step dots (scripted experiments only). */
export function stepTimes(id: ExperimentId): readonly number[] {
  if (id === "photo") return PHOTO.steps;
  if (id === "group") return GROUP.steps;
  if (id === "laptop") return LAPTOP.steps;
  return [];
}

export function sameStatus(a: ExpStatus, b: ExpStatus): boolean {
  return (
    a.step === b.step &&
    a.ticks === b.ticks &&
    a.who === b.who &&
    a.done === b.done &&
    (a.net?.phase ?? null) === (b.net?.phase ?? null) &&
    (a.net?.retries ?? 0) === (b.net?.retries ?? 0) &&
    (a.net?.linkUp ?? true) === (b.net?.linkUp ?? true)
  );
}
