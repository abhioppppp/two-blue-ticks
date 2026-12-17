/**
 * TickerBridge reports the gap between two frames drawn on consecutive ticks here; the quality controller listens.
 * Gaps that include a skipped tick (the renderer resting) are never reported.
 */
export const frameTiming: { onFrame: ((intervalMs: number) => void) | null } = { onFrame: null };
