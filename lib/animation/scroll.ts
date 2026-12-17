import type Lenis from "lenis";
import type { SceneId } from "@/config/journey";
import { SCENE_IDS } from "@/config/journey";
import { offsetFor, type SectionBox } from "@/lib/journey/progress";

/**
 * Scroll helpers (ported from the portfolio). The page layout is measured on every ScrollTrigger refresh by
 * JourneyScroll; jumps go through `offsetFor`, so a jump lands exactly where scrolling would have.
 */
export const layout: { sections: SectionBox[]; scrollEnd: number } = { sections: [], scrollEnd: 0 };

const MAX_JUMP_SECONDS = 2.5;
const SECONDS_PER_VIEWPORT = 0.45;
const JUMP_RESUME_MS = (MAX_JUMP_SECONDS + 1) * 1000;
const ARRIVED_PX = 2;
const USER_SCROLL_EVENTS = ["wheel", "touchstart", "keydown", "pointerdown"] as const;

let lenis: Lenis | null = null;
let pendingJump: { j: number; until: number } | null = null;
let listeningForUser = false;

export function registerLenis(instance: Lenis | null): void {
  lenis = instance;
  if (instance) resumePendingJump();
}

export function getLenis(): Lenis | null {
  return lenis;
}

export function isReducedMotion(): boolean {
  return document.documentElement.dataset.motion === "reduce";
}

/** Called every tick by the scroll rig: a jump that has arrived is finished and must never pull the page back. */
export function settlePendingJump(scrollY: number): void {
  if (!pendingJump) return;
  if (performance.now() > pendingJump.until) {
    pendingJump = null;
    return;
  }
  const top = offsetFor(layout.sections, layout.scrollEnd, pendingJump.j);
  if (Math.abs(top - scrollY) <= ARRIVED_PX) pendingJump = null;
}

/** A refresh scrolls to the top and back to measure, which would strand a jump in flight: continue it. */
export function resumePendingJump(): void {
  if (!pendingJump) return;
  if (performance.now() > pendingJump.until) {
    pendingJump = null;
    return;
  }
  const top = offsetFor(layout.sections, layout.scrollEnd, pendingJump.j);
  if (Math.abs(top - window.scrollY) <= ARRIVED_PX) pendingJump = null;
  else scrollToOffset(top);
}

export function scrollToOffset(top: number, { immediate = false }: { immediate?: boolean } = {}): void {
  const reduce = isReducedMotion();
  if (immediate || reduce) {
    if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
    else window.scrollTo({ top, behavior: "instant" });
    return;
  }
  if (lenis) {
    const distance = Math.abs(top - window.scrollY) / window.innerHeight;
    lenis.scrollTo(top, { duration: Math.min(MAX_JUMP_SECONDS, Math.max(0.6, distance * SECONDS_PER_VIEWPORT)), force: true });
  } else {
    window.scrollTo({ top, behavior: "smooth" });
  }
}

/** Scrolls to journey progress `j`. Long trips (more than three scenes) jump at once instead of racing. */
export function scrollToProgress(j: number, { immediate }: { immediate?: boolean } = {}): void {
  if (!listeningForUser) {
    listeningForUser = true;
    for (const type of USER_SCROLL_EVENTS) {
      window.addEventListener(type, () => (pendingJump = null), { capture: true, passive: true });
    }
  }
  const top = offsetFor(layout.sections, layout.scrollEnd, j);
  pendingJump = { j, until: performance.now() + JUMP_RESUME_MS };
  const far = Math.abs(top - window.scrollY) > window.innerHeight * 6;
  scrollToOffset(top, { immediate: immediate ?? far });
}

/** Jumps to the start of a scene and moves keyboard focus to its heading (without scrolling). */
export function scrollToScene(id: SceneId, { at = 0.02, immediate }: { at?: number; immediate?: boolean } = {}): void {
  const i = SCENE_IDS.indexOf(id);
  if (i < 0) return;
  scrollToProgress(i + at, { immediate });
  document.getElementById(headingId(id))?.focus({ preventScroll: true });
}

export function headingId(id: SceneId): string {
  return `${id}-heading`;
}
