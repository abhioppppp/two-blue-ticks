import { describe, expect, it } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { MOBILE_FRAMING, VIEW_SHIFT } from "@/config/camera";
import { MILESTONES as M } from "@/config/journey";
import { WORLD } from "@/config/world";
import { poseAt } from "@/lib/camera/pose";
import type { OnlineOverride } from "@/lib/state/machine";
import { messagePosition } from "@/lib/world/path";

/**
 * "Nothing covers the message object": project the message with the camera's goal pose (and the same view offset as
 * CameraRig) and check that it lands in the part of the screen the interface leaves free, at 1440×900 and 390×844.
 */
interface Viewport {
  name: string;
  w: number;
  h: number;
  /** Free area: x0, y0, x1, y1 in CSS pixels. */
  free: [number, number, number, number];
}

const DESKTOP: Viewport = { name: "desktop", w: 1440, h: 900, free: [470, 70, 1300, 880] };
const MOBILE: Viewport = { name: "mobile", w: 390, h: 844, free: [8, 150, 382, 500] };

/**
 * Scene 1: the memory card takes part of the screen (components/ui/MemoryCard.tsx). On desktop it sits in the left
 * column above the caption, outside the free area already; on mobile it takes the top of the free area, down to about
 * 345 px, and the scene 1 caption is short, so the sheet starts lower. The scanner card does the same in scene 5.
 */
function freeAt(j: number, vp: Viewport): Viewport["free"] {
  if (vp === MOBILE && j >= M.flashbackStart - 0.06 && j < M.flashbackEnd + 0.06) return [8, 350, 382, 600];
  // The scanner card (components/ui/ScannerCard.tsx) takes the top of the mobile free area while it is shown.
  if (vp === MOBILE && j >= M.atScanner - 0.08 && j < M.toShelf) return [8, 290, 382, 500];
  return vp.free;
}

function projector(j: number, vp: Viewport, override: OnlineOverride) {
  const aspect = vp.w / vp.h;
  const pose = poseAt(j, aspect, override);
  const cam = new PerspectiveCamera(pose.fov, aspect, 0.1, 500);
  if (aspect < MOBILE_FRAMING.aspectBelow) cam.setViewOffset(vp.w, vp.h, 0, vp.h * VIEW_SHIFT.mobileY, vp.w, vp.h);
  else cam.setViewOffset(vp.w, vp.h, -vp.w * VIEW_SHIFT.desktopX, 0, vp.w, vp.h);
  cam.position.copy(pose.position);
  cam.lookAt(pose.target);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  return (p: Vector3) => {
    const v = p.clone().project(cam);
    return { x: ((v.x + 1) / 2) * vp.w, y: ((1 - v.y) / 2) * vp.h, behind: v.z > 1 };
  };
}

const inside = (pt: { x: number; y: number; behind: boolean }, [x0, y0, x1, y1]: Viewport["free"]) =>
  !pt.behind && pt.x >= x0 && pt.x <= x1 && pt.y >= y0 && pt.y <= y1;

/**
 * Where the message is not the subject: after the read receipt the camera looks at your phone's blue ticks while the
 * message stays on your friend's phone; the overview looks at the whole route. The flashback is no exception any more:
 * the camera stays on the message while the memory card plays (DECISIONS.md D-39).
 */
function subjectIsMessage(j: number): boolean {
  return !(j >= M.read && j < 10) && j < 10;
}

/** "2.05:54,936 2.06:…" → "2.05–2.44 (54,936 … 293,458)" for readable failures. */
function ranges(misses: string[]): string {
  const out: string[] = [];
  let start: string | null = null;
  let prev = -1;
  let first = "";
  let last = "";
  const flush = () => start && out.push(`${start}–${prev.toFixed(2)} (${first} … ${last})`);
  for (const m of misses) {
    const [jj, at] = m.split(":") as [string, string];
    const j = parseFloat(jj);
    const tag = jj.replace(/[\d.]/g, "");
    if (start && Math.abs(j - prev - 0.01) < 0.001 && start.endsWith(tag)) {
      prev = j;
      last = at;
      continue;
    }
    flush();
    start = jj;
    prev = j;
    first = at;
    last = at;
  }
  flush();
  return out.join(" | ");
}

describe("framing", () => {
  for (const vp of [DESKTOP, MOBILE]) {
    it(`keeps the message in the free area on ${vp.name}`, () => {
      const misses: string[] = [];
      for (const override of [null, true] as const) {
        for (let j = 0; j < 10; j += 0.01) {
          if (!subjectIsMessage(j)) continue;
          const pt = projector(j, vp, override)(messagePosition(j, override));
          if (!inside(pt, freeAt(j, vp))) misses.push(`${j.toFixed(2)}${override ? "on" : ""}:${Math.round(pt.x)},${Math.round(pt.y)}`);
        }
      }
      expect(misses, ranges(misses)).toEqual([]);
    });

    it(`shows both phones in the wide shots on ${vp.name}`, () => {
      const misses: string[] = [];
      for (const j of [2.4, 7.55, 9.45, 10.7, 11]) {
        const project = projector(j, vp, null);
        for (const p of [WORLD.yourPhone, WORLD.friendPhone]) {
          const pt = project(new Vector3(p[0], 0.5, p[2]));
          if (!inside(pt, vp.free)) misses.push(`${j}:${p[0]}@${Math.round(pt.x)},${Math.round(pt.y)}`);
        }
      }
      expect(misses, misses.join(" ")).toEqual([]);
    });
  }
});
