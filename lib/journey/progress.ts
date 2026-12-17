/**
 * Maps scroll offsets to journey progress and back. Pure: section offsets are measured from the DOM on every
 * ScrollTrigger refresh, so fonts, content and screen size never break the pacing (pattern from the portfolio).
 */

export interface SectionBox {
  /** Scroll offset at which the section's top meets the viewport's top. */
  top: number;
}

/**
 * Scene i spans from its own top to the next section's top; the last scene ends at `scrollEnd` (the largest scroll
 * offset), so the journey reaches exactly `sections.length` at the bottom of the page.
 */
export function progressAt(sections: readonly SectionBox[], scrollEnd: number, scroll: number): number {
  const n = sections.length;
  if (n === 0) return 0;
  for (let i = 0; i < n; i++) {
    const start = sections[i]!.top;
    const end = i + 1 < n ? sections[i + 1]!.top : scrollEnd;
    if (scroll < end || i === n - 1) {
      if (end <= start) return i + (scroll >= start ? 1 : 0);
      const local = (scroll - start) / (end - start);
      return Math.min(n, Math.max(0, i + Math.min(1, Math.max(0, local))));
    }
  }
  return n;
}

/** Inverse of `progressAt`: the scroll offset that shows journey progress `j`. */
export function offsetFor(sections: readonly SectionBox[], scrollEnd: number, j: number): number {
  const n = sections.length;
  if (n === 0) return 0;
  const clamped = Math.min(n, Math.max(0, j));
  const i = Math.min(n - 1, Math.floor(clamped));
  const start = sections[i]!.top;
  const end = i + 1 < n ? sections[i + 1]!.top : scrollEnd;
  return start + (end - start) * (clamped - i);
}
