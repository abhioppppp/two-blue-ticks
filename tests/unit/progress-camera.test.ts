import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { CAMERA_KEYS } from "@/config/camera";
import { J_MAX } from "@/config/journey";
import { poseAt } from "@/lib/camera/pose";
import { offsetFor, progressAt } from "@/lib/journey/progress";
import { messagePosition } from "@/lib/world/path";

const sections = [0, 900, 2250, 3600, 5400, 6750, 8550, 9900, 11250, 13050, 14130].map((top) => ({ top }));
const end = 15480;

describe("scroll to journey progress", () => {
  it("is 0 at the top, scene i at each section top, and the scene count at the bottom", () => {
    expect(progressAt(sections, end, 0)).toBe(0);
    sections.forEach((s, i) => expect(progressAt(sections, end, s.top)).toBeCloseTo(i, 9));
    expect(progressAt(sections, end, end)).toBe(11);
  });

  it("round-trips with offsetFor", () => {
    for (let j = 0; j <= 11; j += 0.137) expect(progressAt(sections, end, offsetFor(sections, end, j))).toBeCloseTo(j, 6);
  });
});

describe("camera and message path", () => {
  it("has keys in increasing order", () => {
    for (let i = 1; i < CAMERA_KEYS.length; i++) expect(CAMERA_KEYS[i]!.j).toBeGreaterThan(CAMERA_KEYS[i - 1]!.j);
  });

  it("never jumps: small steps in progress give small camera moves (no hard cuts)", () => {
    for (const override of [null, true] as const) {
      for (const aspect of [1.6, 0.46]) {
        const prev = poseAt(0, aspect, override);
        const p0 = prev.position.clone();
        const t0 = prev.target.clone();
        for (let j = 0.0005; j <= J_MAX; j += 0.0005) {
          const p = poseAt(j, aspect, override);
          expect(p.position.distanceTo(p0)).toBeLessThan(0.6);
          expect(p.target.distanceTo(t0)).toBeLessThan(0.6);
          p0.copy(p.position);
          t0.copy(p.target);
        }
      }
    }
  });

  it("moves the message continuously", () => {
    for (const override of [null, true] as const) {
      const prev = new Vector3();
      messagePosition(0, override, prev);
      for (let j = 0.0005; j <= J_MAX; j += 0.0005) {
        const p = messagePosition(j, override);
        expect(p.distanceTo(prev)).toBeLessThan(0.5);
        prev.copy(p);
      }
    }
  });
});
