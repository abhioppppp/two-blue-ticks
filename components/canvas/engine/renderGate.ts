/**
 * Decides, each ticker tick, whether the canvas draws (ported from the portfolio). It draws while the camera is
 * moving, for `idleSleepMs` after any input, and for requested frames; otherwise it sleeps. A block (Go deeper open,
 * hidden tab, lost context) stops drawing and the canvas keeps its last frame.
 */
export type BlockReason = "paused" | "hidden" | "context-lost";

export class RenderGate {
  idleSleepMs: number;
  private blocks = new Set<BlockReason>();
  private lastActivity = Number.NEGATIVE_INFINITY;
  private pendingFrames = 0;

  constructor(idleSleepMs: number) {
    this.idleSleepMs = idleSleepMs;
  }

  wake(now: number): void {
    this.lastActivity = now;
    this.requestFrame();
  }

  requestFrame(frames = 1): void {
    this.pendingFrames = Math.max(this.pendingFrames, frames);
  }

  block(reason: BlockReason): void {
    this.blocks.add(reason);
  }

  unblock(reason: BlockReason): void {
    this.blocks.delete(reason);
    this.requestFrame(2);
  }

  isBlocked(): boolean {
    return this.blocks.size > 0;
  }

  shouldRender(now: number, cameraSettled: boolean): boolean {
    if (this.blocks.size > 0) return false;
    if (!cameraSettled || now - this.lastActivity < this.idleSleepMs) {
      this.pendingFrames = Math.max(0, this.pendingFrames - 1);
      return true;
    }
    if (this.pendingFrames > 0) {
      this.pendingFrames--;
      return true;
    }
    return false;
  }

  reset(): void {
    this.blocks.clear();
    this.lastActivity = Number.NEGATIVE_INFINITY;
    this.pendingFrames = 0;
  }
}

export const renderGate = new RenderGate(1500);
