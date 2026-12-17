import { ADAPT, LEVELS, type QualityLevel, type Tier } from "@/config/quality";

/**
 * Automatic quality (pattern from the portfolio, rewritten): a first guess from device signals, then measured frame
 * rate. Pure, so the rules are unit tested (tests/unit/quality.test.ts).
 */

/** LEVELS with the pixel ratio capped by the screen's, dropping steps that would look the same on this screen. */
export function levelsFor(screenDpr: number): QualityLevel[] {
  const out: QualityLevel[] = [];
  for (const l of LEVELS) {
    const level = { tier: l.tier, dpr: Math.round(Math.min(l.dpr, Math.max(1, screenDpr)) * 100) / 100 };
    const prev = out[out.length - 1];
    if (prev && prev.tier === level.tier && prev.dpr === level.dpr) continue;
    out.push(level);
  }
  return out;
}

export interface DeviceSignals {
  /** A touch screen is the main pointer. */
  coarse: boolean;
  cores: number;
  /** GB, where the browser tells (Chrome); undefined elsewhere. */
  memory: number | undefined;
  /** The WebGL renderer is a software one (SwiftShader, llvmpipe). */
  software: boolean;
}

/** The first guess, before anything is measured. Phones start on Medium: measured, they step up if they can. */
export function guessTier(s: DeviceSignals): Tier {
  if (s.software) return "low";
  if (s.cores <= 2 || (s.memory !== undefined && s.memory <= 2)) return "low";
  if (s.coarse || s.cores <= 4 || (s.memory !== undefined && s.memory <= 4)) return "medium";
  return "high";
}

/** The first level of `tier` in `levels` (its best pixel ratio). */
export function levelOfTier(levels: readonly QualityLevel[], tier: Tier): number {
  const i = levels.findIndex((l) => l.tier === tier);
  return i < 0 ? levels.length - 1 : i;
}

/**
 * Steps down while the average frame rate of back-to-back frames is below `downBelowFps`, and back up while it is
 * comfortably above `upAboveFps`. Two locks keep it from flip-flopping: a step down that gains almost nothing is
 * undone (the limit is elsewhere, such as a 30 Hz cap), and stepping down again after a step up stops adapting.
 */
export class Adapter {
  level: number;
  locked = false;
  private readonly count: number;
  private sum = 0;
  private n = 0;
  private skip = 0;
  private goodRuns = 0;
  private steppedUp = false;
  /** After a step down: the level before it and the frame rate that caused it. */
  private check: { from: number; fps: number } | null = null;

  constructor(levelCount: number, start: number) {
    this.count = levelCount;
    this.level = Math.min(levelCount - 1, Math.max(0, start));
  }

  /** Feed the gap between two frames drawn back to back. Returns the new level when it changes. */
  frame(intervalMs: number): number | null {
    if (this.locked || intervalMs <= 0 || intervalMs > ADAPT.maxGapMs) return null;
    if (this.skip > 0) {
      this.skip--;
      return null;
    }
    this.sum += intervalMs;
    this.n++;
    if (this.n < ADAPT.window) return null;
    const fps = (1000 * this.n) / this.sum;
    this.sum = 0;
    this.n = 0;
    return this.decide(fps);
  }

  private decide(fps: number): number | null {
    if (this.check) {
      const { from, fps: before } = this.check;
      this.check = null;
      if (fps < before * (1 + ADAPT.minGain)) {
        this.locked = true;
        return this.set(from);
      }
    }
    if (fps < ADAPT.downBelowFps) {
      this.goodRuns = 0;
      if (this.level >= this.count - 1) return null;
      if (this.steppedUp) this.locked = true;
      else this.check = { from: this.level, fps };
      return this.set(this.level + 1);
    }
    if (fps >= ADAPT.upAboveFps) {
      this.goodRuns++;
      if (this.goodRuns >= ADAPT.upWindows && this.level > 0) {
        this.goodRuns = 0;
        this.steppedUp = true;
        return this.set(this.level - 1);
      }
      return null;
    }
    this.goodRuns = 0;
    return null;
  }

  private set(level: number): number {
    this.level = level;
    this.sum = 0;
    this.n = 0;
    // The frames right after a change pay for new shaders and shadow maps: don't count them.
    this.skip = 20;
    return level;
  }
}
