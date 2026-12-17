/**
 * Reduced motion in the 3D view (DECISIONS.md D-78). The camera holds still shots (config/camera.ts STILLS), and in
 * the experiments a travelling piece jumps to where it is going instead of gliding there. Whenever what the frame
 * shows changes that way, the previous frame cross-fades out over the new one (`crossfade`), so the change reads
 * as a quick fade, never a flight.
 *
 * TickerBridge writes `reduced` and `index` before each frame and resets `sig`; `travel` adds to `sig` during the
 * frame, so a jump anywhere changes the frame's signature.
 */
export const still = {
  reduced: false,
  /** The journey's still (lib/camera/pose.ts stillIndexAt). */
  index: 0,
  /** This frame's travel jumps, folded into one number. */
  sig: 0,
};

/** A travel fraction (0 to 1). With reduced motion it stays at the start until it has arrived, then jumps. */
export function travel(u: number): number {
  if (!still.reduced) return u;
  const v = u >= 1 ? 1 : 0;
  still.sig = (Math.imul(still.sig, 31) + v + 1) | 0;
  return v;
}

/** How long the previous frame takes to fade out. */
export const CROSSFADE_MS = 300;

/**
 * The cross-fade: a 2D canvas over the 3D one. While motion is reduced, each drawn frame is copied into it (in the
 * same task as the draw, so the WebGL buffer is still readable) and kept hidden; when a frame changes the still, the
 * copy (the previous frame) is shown at full opacity and faded out.
 */
export const crossfade = {
  el: null as HTMLCanvasElement | null,
  fadingUntil: 0,

  copy(src: HTMLCanvasElement, now: number): void {
    const el = this.el;
    if (!el || now < this.fadingUntil) return;
    if (el.width !== src.width || el.height !== src.height) {
      el.width = src.width;
      el.height = src.height;
    }
    el.getContext("2d")?.drawImage(src, 0, 0);
  },

  show(now: number): void {
    const el = this.el;
    if (!el || el.width === 0) return;
    this.fadingUntil = now + CROSSFADE_MS;
    el.style.transition = "none";
    el.style.opacity = "1";
    // Commit the full-opacity state before starting the fade.
    void el.offsetWidth;
    el.style.transition = `opacity ${CROSSFADE_MS}ms linear`;
    el.style.opacity = "0";
  },

  clear(): void {
    this.fadingUntil = 0;
    if (this.el) this.el.style.opacity = "0";
  },
};
