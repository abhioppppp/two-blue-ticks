import { describe, expect, it } from "vitest";
import { ADAPT, LEVELS, TIERS } from "@/config/quality";
import { Adapter, guessTier, levelOfTier, levelsFor } from "@/lib/quality/adapt";

/** Feeds `windows` full measuring windows at `fps`; returns every level change. */
function run(a: Adapter, fps: number, windows: number): number[] {
  const changes: number[] = [];
  for (let k = 0; k < windows * ADAPT.window + 20; k++) {
    const r = a.frame(1000 / fps);
    if (r !== null) changes.push(r);
  }
  return changes;
}

describe("quality levels", () => {
  it("caps the pixel ratio by the screen's and skips steps that look the same", () => {
    expect(levelsFor(2)).toEqual(LEVELS);
    const one = levelsFor(1);
    expect(one).toEqual([
      { tier: "high", dpr: 1 },
      { tier: "medium", dpr: 1 },
      { tier: "low", dpr: 1 },
      { tier: "low", dpr: 0.8 },
    ]);
    expect(levelOfTier(one, "medium")).toBe(1);
  });

  it("keeps the draw-call budgets and drops shadow maps only on Low", () => {
    expect([TIERS.high.drawCalls, TIERS.medium.drawCalls, TIERS.low.drawCalls]).toEqual([120, 90, 60]);
    expect(TIERS.high.shadows && TIERS.medium.shadows && !TIERS.low.shadows).toBe(true);
  });

  it("guesses a first tier from device signals", () => {
    const desk = { coarse: false, cores: 8, memory: 8, software: false };
    expect(guessTier(desk)).toBe("high");
    expect(guessTier({ ...desk, coarse: true })).toBe("medium");
    expect(guessTier({ ...desk, cores: 4 })).toBe("medium");
    expect(guessTier({ ...desk, memory: undefined })).toBe("high");
    expect(guessTier({ ...desk, memory: 2 })).toBe("low");
    expect(guessTier({ ...desk, software: true })).toBe("low");
  });
});

describe("automatic quality", () => {
  it("holds still while the frame rate is fine", () => {
    const a = new Adapter(6, 0);
    expect(run(a, 60, 3)).toEqual([]);
    expect(a.level).toBe(0);
  });

  it("steps down while slow, one level at a time, and keeps a step that helps", () => {
    const a = new Adapter(6, 0);
    expect(run(a, 30, 1)).toEqual([1]);
    expect(run(a, 50, 1)).toEqual([]); // 50 > 30 × 1.08: the step helped, and 50 is above the floor
    expect(a.level).toBe(1);
    expect(a.locked).toBe(false);
  });

  it("undoes a step down that gains almost nothing, then stops (a capped display)", () => {
    const a = new Adapter(6, 0);
    expect(run(a, 30, 1)).toEqual([1]);
    expect(run(a, 30.5, 1)).toEqual([0]);
    expect(a.locked).toBe(true);
    expect(run(a, 20, 3)).toEqual([]);
  });

  it("steps back up after several fast windows, and stops if that was too much", () => {
    const a = new Adapter(6, 2);
    expect(run(a, 60, ADAPT.upWindows)).toEqual([1]);
    expect(run(a, 35, 1)).toEqual([2]);
    expect(a.locked).toBe(true);
  });

  it("ignores long gaps (a hidden tab, a pause) and the frames right after a change", () => {
    const a = new Adapter(6, 0);
    for (let k = 0; k < ADAPT.window * 3; k++) expect(a.frame(ADAPT.maxGapMs + 1)).toBeNull();
    for (let k = 0; k < ADAPT.window - 1; k++) expect(a.frame(1000 / 30)).toBeNull();
    expect(a.frame(1000 / 30)).toBe(1);
    // Twenty slow frames right after the change are skipped: a window of good frames then confirms the step.
    for (let k = 0; k < 20; k++) expect(a.frame(1000 / 5)).toBeNull();
    for (let k = 0; k < ADAPT.window; k++) expect(a.frame(1000 / 55)).toBeNull();
    expect(a.level).toBe(1);
  });

  it("never goes past the last level", () => {
    const a = new Adapter(3, 2);
    expect(run(a, 10, 3)).toEqual([]);
    expect(a.level).toBe(2);
  });
});
