/**
 * Quality tiers (docs/BLUEPRINT.md §10). Each tier sets the pixel ratio, the sun's shadow map and how small a part may
 * still cast a shadow (lib/three/shadowDetail.ts). Low has no shadow maps: the phones keep their baked contact
 * shadows. Post-processing is not used on any tier (DECISIONS.md D-77).
 */
export type Tier = "high" | "medium" | "low";

export const TIER_ORDER: readonly Tier[] = ["high", "medium", "low"];

export interface TierConfig {
  shadows: boolean;
  shadowMapSize: number;
  shadowRadius: number;
  /** A part casts a shadow only while its radius over the shot's distance exceeds this (D-75). */
  shadowMinSize: number;
  /** A part of the set or the phones is drawn only while its radius over the shot's distance exceeds this (D-80). */
  drawMinSize: number;
  /** Draw-call budget for the tier (blueprint §10). */
  drawCalls: number;
}

export const TIERS: Record<Tier, TierConfig> = {
  high: { shadows: true, shadowMapSize: 2048, shadowRadius: 4, shadowMinSize: 0.012, drawMinSize: 0, drawCalls: 120 },
  medium: { shadows: true, shadowMapSize: 1024, shadowRadius: 3, shadowMinSize: 0.05, drawMinSize: 0.006, drawCalls: 90 },
  low: { shadows: false, shadowMapSize: 512, shadowRadius: 1, shadowMinSize: Infinity, drawMinSize: 0.012, drawCalls: 60 },
};

/**
 * The steps automatic quality moves through, best first: the pixel ratio drops before the tier does. A step's pixel
 * ratio is capped by the screen's own, and steps that would look the same on this screen are skipped.
 */
export interface QualityLevel {
  tier: Tier;
  dpr: number;
}

export const LEVELS: readonly QualityLevel[] = [
  { tier: "high", dpr: 1.75 },
  { tier: "high", dpr: 1.4 },
  { tier: "medium", dpr: 1.4 },
  { tier: "medium", dpr: 1.1 },
  { tier: "low", dpr: 1 },
  { tier: "low", dpr: 0.8 },
];

/** Measuring frame rate. Only frames drawn back to back count: the renderer sleeps when nothing moves (D-37). */
export const ADAPT = {
  /** Frames per sample. */
  window: 90,
  /** Below this average, step down. */
  downBelowFps: 40,
  /** At or above this average, over `upWindows` samples in a row, step back up once. */
  upAboveFps: 57,
  upWindows: 4,
  /** A step down that gains less than this fraction was not the bottleneck (a 30 Hz cap, a battery saver): undo it
   *  and stop adapting. */
  minGain: 0.08,
  /** Gaps longer than this are the renderer waking up, not a slow frame. */
  maxGapMs: 250,
} as const;
