import { describe, expect, it } from "vitest";
import { EXPERIMENT_IDS, NET } from "@/config/experiments";
import { EXPERIMENTS } from "@/content/experiments";
import { FACTS } from "@/content/facts";
import { durationOf, NET_STEPS, networkAt, statusAt, stepTimes, type Cut } from "@/lib/experiments/status";
import type { Ticks } from "@/lib/state/machine";

const words = (s: string) => s.trim().split(/\s+/).length;
const TICK_ORDER: Ticks[] = ["none", "clock", "sent", "delivered", "read"];

describe("experiment copy", () => {
  it("has one caption per step, each 20 words or fewer, citing facts that exist", () => {
    for (const id of EXPERIMENT_IDS) {
      const e = EXPERIMENTS[id];
      const expected = id === "network" ? NET_STEPS.length : stepTimes(id).length;
      expect(e.steps.length, id).toBe(expected);
      for (const s of e.steps) expect(words(s), s).toBeLessThanOrEqual(20);
      for (const f of [...e.facts, ...e.deeper.paragraphs.flatMap((p) => p.facts)]) expect(FACTS, f).toHaveProperty(f);
    }
  });
});

describe("scripted experiments", () => {
  for (const id of ["photo", "group", "laptop"] as const) {
    it(`${id}: steps, ticks and who only move forward, and it ends`, () => {
      const end = durationOf(id)!;
      let step = 0;
      let tick = 0;
      let whoRank = 0;
      const WHO = ["you", "nobody", "both"];
      for (let t = 0; t <= end + 0.5; t += 0.01) {
        const s = statusAt(id, t);
        expect(s.step).toBeGreaterThanOrEqual(step);
        expect(TICK_ORDER.indexOf(s.ticks)).toBeGreaterThanOrEqual(tick);
        expect(WHO.indexOf(s.who)).toBeGreaterThanOrEqual(whoRank);
        step = s.step;
        tick = TICK_ORDER.indexOf(s.ticks);
        whoRank = WHO.indexOf(s.who);
      }
      const last = statusAt(id, end);
      expect(last.done).toBe(true);
      expect(last.step).toBe(stepTimes(id).length - 1);
      expect(last.ticks).toBe("delivered");
      expect(last.who).toBe("both");
    });
  }

  it("the group's second tick waits for the last member", () => {
    // Before friend 3's copy leaves the shelf, two members have it but the tick stays at one.
    expect(statusAt("group", 11.5).ticks).toBe("sent");
    expect(statusAt("group", 14).ticks).toBe("delivered");
    expect(statusAt("group", 15).group).toBe(true);
  });
});

describe("cut the network", () => {
  it("untouched, it sends once and arrives with one tick", () => {
    const s = networkAt(NET.start + NET.travel + 0.01, []);
    expect(s.phase).toBe("arrived");
    expect(s.retries).toBe(0);
    expect(statusAt("network", NET.start + 1, []).ticks).toBe("clock");
    expect(statusAt("network", NET.start + NET.travel + 0.01, []).ticks).toBe("sent");
    expect(statusAt("network", NET.start + NET.travel + NET.settle, []).done).toBe(true);
  });

  it("a cut on the way loses that copy; your phone waits and tries again", () => {
    const cut: Cut[] = [{ at: 2, until: null }];
    const lost = networkAt(2.1, cut);
    expect(lost.phase).toBe("waiting");
    expect(lost.lost?.at).toBe(2);
    expect(lost.lost?.progress).toBeCloseTo((2 - NET.start) / NET.travel, 5);
    expect(NET_STEPS[statusAt("network", 2.1, cut).step]).toBe("lost");
    // Tries again every retry interval while the network is down, and each try fails.
    const later = networkAt(2 + NET.retryEvery * 3 + 0.1, cut);
    expect(later.phase).toBe("waiting");
    expect(later.retries).toBe(3);
    expect(later.hop).not.toBeNull();
    expect(NET_STEPS[statusAt("network", 2 + NET.retryEvery * 3 + 0.1, cut).step]).toBe("waiting");
    expect(statusAt("network", 20, cut).ticks).toBe("clock");
  });

  it("reconnecting sends it again soon, and it arrives", () => {
    const cuts: Cut[] = [{ at: 2, until: 4 }];
    const resend = 4 + NET.resendDelay;
    expect(networkAt(resend - 0.01, cuts).phase).toBe("waiting");
    const s = networkAt(resend + 0.1, cuts);
    expect(s.phase).toBe("sending");
    expect(NET_STEPS[statusAt("network", resend + 0.1, cuts).step]).toBe("resending");
    const done = networkAt(resend + NET.travel + 0.01, cuts);
    expect(done.phase).toBe("arrived");
    expect(NET_STEPS[statusAt("network", resend + NET.travel + 0.01, cuts).step]).toBe("arrived");
  });

  it("a cut before it sets off means the first try fails", () => {
    const cuts: Cut[] = [{ at: 0.2, until: null }];
    const s = networkAt(NET.start + 0.1, cuts);
    expect(s.phase).toBe("waiting");
    expect(s.hop).not.toBeNull();
  });

  it("survives several cuts, and history never changes when the network comes back", () => {
    const open: Cut[] = [{ at: 1.5, until: null }];
    const closed: Cut[] = [{ at: 1.5, until: 6 }];
    // Everything before the reconnect is the same either way.
    for (let t = 0; t < 6; t += 0.05) {
      const a = networkAt(t, open);
      const b = networkAt(t, closed);
      expect(b.phase, `t=${t}`).toBe(a.phase);
      expect(b.retries, `t=${t}`).toBe(a.retries);
    }
    const two: Cut[] = [
      { at: 1.5, until: 3 },
      { at: 4, until: 5 },
    ];
    const end = networkAt(30, two);
    expect(end.phase).toBe("arrived");
    expect(end.retries).toBeGreaterThanOrEqual(2);
  });
});
