import { describe, expect, it } from "vitest";
import { DRAWING, STOPS, VIEW_KEYS, viewAt, viewIndexAt, type Pt, type View } from "@/lib/illustration/layout";

const inside = ([x, y]: Pt, [vx, vy, vw, vh]: View) => x >= vx && x <= vx + vw && y >= vy && y <= vy + vh;

describe("illustrated version", () => {
  it("keeps every view on the drawing", () => {
    for (let j = 0; j <= 11; j += 0.01) {
      const [x, y, w, h] = viewAt(j, false);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(DRAWING.w);
      expect(y + h).toBeLessThanOrEqual(DRAWING.h);
    }
  });

  it("with reduced motion, only ever shows a key view, switching where the index says", () => {
    const keyViews = new Set(VIEW_KEYS.map((k) => k.view));
    let last = -1;
    let lastView: View | null = null;
    for (let j = 0; j <= 11; j += 0.005) {
      const v = viewAt(j, true);
      expect(keyViews.has(v)).toBe(true);
      const i = viewIndexAt(j);
      expect(i).toBeGreaterThanOrEqual(last);
      // The view changes only when the index does (the fade is keyed on the index).
      if (lastView && v !== lastView) expect(i).not.toBe(last);
      last = i;
      lastView = v;
    }
  });

  it("frames the stops each beat is about", () => {
    expect(inside(STOPS.you, viewAt(0.5, false))).toBe(true);
    expect(inside(STOPS.door, viewAt(4.6, false))).toBe(true);
    expect(inside(STOPS.scanner, viewAt(5.5, false))).toBe(true);
    expect(inside(STOPS.shelf, viewAt(5.5, false))).toBe(true);
    expect(inside(STOPS.friend, viewAt(8.5, false))).toBe(true);
    expect(inside(STOPS.you, viewAt(10, false))).toBe(true);
    const overview = viewAt(10.8, false);
    expect(inside(STOPS.you, overview) && inside(STOPS.friend, overview)).toBe(true);
  });
});
