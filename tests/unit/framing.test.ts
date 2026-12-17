import { describe, expect, it } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { MOBILE_FRAMING, VIEW_SHIFT } from "@/config/camera";
import { EXP_WORLD, EXPERIMENT_IDS, type ExperimentId } from "@/config/experiments";
import { MILESTONES as M } from "@/config/journey";
import { WORLD } from "@/config/world";
import { experimentPose, poseAt, stillIndexAt, stillPose, type Pose } from "@/lib/camera/pose";
import { EXPERIMENT_LABELS, labelAt } from "@/lib/experiments/labels";
import { CUT_POINT, OPENED_AT, TOPS } from "@/lib/experiments/paths";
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
  return projectWith(poseAt(j, vp.w / vp.h, override), vp);
}

function projectWith(pose: Pose, vp: Viewport) {
  const aspect = vp.w / vp.h;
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

    it(`keeps the message in the free area of every reduced-motion still on ${vp.name}`, () => {
      const misses: string[] = [];
      for (const override of [null, true, false] as const) {
        for (let j = 0; j < 10; j += 0.01) {
          if (!subjectIsMessage(j)) continue;
          const pose = stillPose(stillIndexAt(j, override), vp.w / vp.h);
          const pt = projectWith(pose, vp)(messagePosition(j, override));
          const tag = override === null ? "" : override ? "on" : "off";
          if (!inside(pt, freeAt(j, vp))) misses.push(`${j.toFixed(2)}${tag}:${Math.round(pt.x)},${Math.round(pt.y)}`);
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

/**
 * Experiments: every device, store and stop in an experiment must be in the free area of its shot. On desktop the
 * route map steps aside during an experiment, so the right edge is free; on mobile the experiment card is about as
 * tall as a caption.
 */
const EXP_FREE: Record<string, Viewport["free"]> = { desktop: [16, 70, 1424, 884], mobile: [8, 145, 382, 565] };
/** The experiment card, lower left on desktop (on mobile it is below the free area). */
const EXP_CARD: Record<string, Viewport["free"] | null> = { desktop: [16, 610, 462, 900], mobile: null };
const overlaps = (a: Viewport["free"], b: Viewport["free"]) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

const v3 = (p: readonly [number, number, number], dy = 0) => new Vector3(p[0], p[1] + dy, p[2]);
const EXP_POINTS: Record<ExperimentId, Vector3[]> = {
  network: [v3(WORLD.yourPhone, 0.5), v3(CUT_POINT), v3(WORLD.tower.base, 7.6), v3([17.2, 0.9, 0]), v3(TOPS.scanner)],
  photo: [v3(WORLD.yourPhone, 0.5), v3(EXP_WORLD.fileStore, 1.6), v3(TOPS.scanner), v3(WORLD.friendPhone, 0.5)],
  group: [v3(WORLD.yourPhone, 0.5), v3(TOPS.scanner), v3(WORLD.friendPhone, 0.5), v3(EXP_WORLD.members[0]!, 0.4), v3(EXP_WORLD.members[1]!, 0.4)],
  laptop: [v3(WORLD.yourPhone, 0.5), v3(EXP_WORLD.yourLaptop, 1.2), v3(TOPS.scanner), v3(WORLD.friendPhone, 0.5), v3(EXP_WORLD.friendLaptop, 1.2)],
};

/** The devices' footprints (corners at the table and at their tops): a device must be whole on screen, not just its middle. */
const corners = (c: readonly number[], hx: number, hz: number, h: number) => {
  const out: Vector3[] = [];
  for (const dx of [-hx, hx]) for (const dz of [-hz, hz]) for (const y of [0, h]) out.push(new Vector3(c[0]! + dx, y, c[2]! + dz));
  return out;
};
const PHONE_BOX = (c: readonly number[]) => corners(c, 1.5, 3, 0.5);
const EXP_DEVICES: Record<ExperimentId, Vector3[][]> = {
  network: [PHONE_BOX(WORLD.yourPhone)],
  photo: [PHONE_BOX(WORLD.yourPhone), corners(EXP_WORLD.fileStore, 1.3, 1.3, 2.2), PHONE_BOX(WORLD.friendPhone)],
  group: [PHONE_BOX(WORLD.yourPhone), PHONE_BOX(WORLD.friendPhone), ...EXP_WORLD.members.map((m) => corners(m, 1.25, 2.5, 0.4))],
  laptop: [PHONE_BOX(WORLD.yourPhone), PHONE_BOX(WORLD.friendPhone), corners(EXP_WORLD.yourLaptop, 1.8, 1.3, 2.3), corners(EXP_WORLD.friendLaptop, 1.8, 1.3, 2.3)],
};

describe("experiment framing", () => {
  for (const vp of [DESKTOP, MOBILE]) {
    it(`shows every experiment's devices whole, and clear of the fog, on ${vp.name}`, () => {
      const misses: string[] = [];
      for (const id of EXPERIMENT_IDS) {
        const pose = experimentPose(id, vp.w / vp.h);
        const project = projectWith(pose, vp);
        EXP_DEVICES[id].forEach((box, i) => {
          const out = box.map(project).filter((pt) => !inside(pt, EXP_FREE[vp.name]!));
          if (out.length) misses.push(`${id} device ${i}: ${out.map((pt) => `${Math.round(pt.x)},${Math.round(pt.y)}`).join(" ")}`);
          // The fog starts at 70 (Daylight.tsx): a device much past it fades into the sky.
          const far = Math.max(...box.map((p) => p.distanceTo(pose.position)));
          if (far > 80) misses.push(`${id} device ${i}: ${Math.round(far)} away`);
        });
      }
      expect(misses, misses.join(" | ")).toEqual([]);
    });


    it(`keeps every experiment's stops in the free area on ${vp.name}`, () => {
      const misses: string[] = [];
      for (const id of EXPERIMENT_IDS) {
        const project = projectWith(experimentPose(id, vp.w / vp.h), vp);
        EXP_POINTS[id].forEach((p, i) => {
          const pt = project(p);
          const card = EXP_CARD[vp.name];
          const underCard = card && overlaps([pt.x - 20, pt.y - 20, pt.x + 20, pt.y + 20], card);
          if (!inside(pt, EXP_FREE[vp.name]!) || underCard) misses.push(`${id}#${i}@${Math.round(pt.x)},${Math.round(pt.y)}`);
        });
      }
      expect(misses, misses.join(" ")).toEqual([]);
    });

    it(`keeps every experiment label on screen and clear of the others on ${vp.name}`, () => {
      // A label is a pill about 8 px per character plus padding at 14 px text, and 30 px tall.
      const half = (text: string) => (text.length * 8 + 28) / 2;
      const [x0, y0, x1, y1] = EXP_FREE[vp.name]!;
      const misses: string[] = [];
      for (const id of EXPERIMENT_IDS) {
        const project = projectWith(experimentPose(id, vp.w / vp.h), vp);
        const boxes = EXPERIMENT_LABELS.filter((l) => l.id === id).map((l) => {
          const pt = project(v3(labelAt(l, vp.w / vp.h < MOBILE_FRAMING.aspectBelow)));
          return { text: l.text, l: pt.x - half(l.text), r: pt.x + half(l.text), t: pt.y - 15, b: pt.y + 15 };
        });
        const card = EXP_CARD[vp.name];
        // The payoff: no label may sit on an opened message (a token about 24 px across).
        for (const at of OPENED_AT[id]) {
          const pt = project(v3(at));
          const hit = boxes.find((b) => pt.x + 12 > b.l && pt.x - 12 < b.r && pt.y + 12 > b.t && pt.y - 12 < b.b);
          if (hit) misses.push(`${id} "${hit.text}" covers an opened message @${Math.round(pt.x)},${Math.round(pt.y)}`);
        }
        // Nor on the middle of a device or stop.
        for (const p of EXP_POINTS[id]) {
          const pt = project(p);
          const hit = boxes.find((b) => pt.x + 6 > b.l && pt.x - 6 < b.r && pt.y + 6 > b.t && pt.y - 6 < b.b);
          if (hit) misses.push(`${id} "${hit.text}" covers a stop @${Math.round(pt.x)},${Math.round(pt.y)}`);
        }
        for (const b of boxes) {
          const off = b.l < x0 - 4 || b.r > x1 + 4 || b.t < y0 || b.b > y1 || (card && overlaps([b.l, b.t, b.r, b.b], card));
          if (off) misses.push(`${id} "${b.text}" off (${Math.round(b.l)}–${Math.round(b.r)}, ${Math.round(b.t)})`);
        }
        for (let i = 0; i < boxes.length; i++) {
          for (let k = i + 1; k < boxes.length; k++) {
            const a = boxes[i]!;
            const c = boxes[k]!;
            if (a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b) misses.push(`${id} "${a.text}" overlaps "${c.text}"`);
          }
        }
      }
      expect(misses, misses.join(" | ")).toEqual([]);
    });
  }
});

