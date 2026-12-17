import { MILESTONES as M } from "@/config/journey";
import { ramp, smooth } from "@/lib/state/machine";

/**
 * The illustrated version (no WebGL, brief §9): one drawing of the same miniature as the 3D view, seen from the
 * side, with the same stops left to right. Its "camera" is the SVG viewBox, chosen from journey progress `j` like
 * the 3D camera (config/camera.ts), so the drawing follows the same story beats. Units are drawing units; the table
 * top is at y = TABLE.
 */
export const DRAWING = { w: 1600, h: 720 } as const;
export const TABLE = 560;

export type Pt = readonly [number, number];
export type View = readonly [x: number, y: number, w: number, h: number];

/** Where things are. Phones stand upright so their screens face you. */
export const SPOTS = {
  you: { x: 110, y: 190, w: 180, h: 360 },
  friend: { x: 1300, y: 190, w: 180, h: 360 },
  router: { x: 340, y: 520 },
  tower: { x: 520, top: 190 },
  conduit: { x0: 600, x1: 830, y: 525 },
  hall: { x0: 840, x1: 1185, top: 410 },
  scannerX: 960,
  shelf: { x0: 1050, x1: 1135, y: 440 },
  keyStore: { x: 1140, y: 372 },
} as const;

/** The message's stops (centre of the slip or capsule). */
export const STOPS = {
  you: [200, 380] as Pt,
  door: [866, 500] as Pt,
  scanner: [960, 482] as Pt,
  shelf: [1092, 414] as Pt,
  exit: [1168, 482] as Pt,
  friend: [1390, 380] as Pt,
  friendRise: [1390, 300] as Pt,
  /** The shared secret over each phone (scenes 2 and 8). */
  secretYours: [200, 128] as Pt,
  secretFriend: [1390, 128] as Pt,
  /** Your friend's public halves on the server (scene 2). */
  keyStore: [1160, 360] as Pt,
} as const;

/** Paths the message and receipts follow. Drawn too, as the faint route line. */
export const PATHS = {
  /** Your phone, up over the cell tower, down into the fibre conduit, to the hall door. */
  leg1: "M200 380 C 214 250 330 150 470 146 C 560 144 586 300 612 470 C 618 512 634 525 664 525 L 824 525 C 842 525 852 506 866 500",
  toShelf: "M960 482 C 1004 474 1048 414 1092 414",
  leg2FromScanner: "M960 482 L 1168 482 C 1236 482 1252 262 1324 256 C 1376 252 1390 320 1390 380",
  leg2FromShelf: "M1092 414 C 1124 414 1150 470 1168 482 C 1236 482 1252 262 1324 256 C 1376 252 1390 320 1390 380",
  /** The whole way, for receipts (0 = your phone, 1 = your friend's phone). */
  route:
    "M200 380 C 214 250 330 150 470 146 C 560 144 586 300 612 470 C 618 512 634 525 664 525 L 824 525 C 842 525 852 506 866 500 L 960 482 L 1168 482 C 1236 482 1252 262 1324 256 C 1376 252 1390 320 1390 380",
  /** The notification card: from the hall to the top of your friend's phone (scene 6). */
  notify: "M1010 400 C 1120 250 1300 170 1390 214",
} as const;

export const VIEWS = {
  you: [20, 92, 360, 500],
  wide: [40, 70, 1520, 560],
  leg1: [50, 80, 960, 520],
  hall: [800, 300, 480, 300],
  hallToFriend: [800, 120, 770, 480],
  friend: [1210, 92, 360, 500],
} as const satisfies Record<string, View>;

/** Views along the journey. Between two keys the view eases from one to the next. */
export const VIEW_KEYS: readonly { j: number; view: View }[] = [
  { j: 0, view: VIEWS.you },
  { j: 2.08, view: VIEWS.you },
  { j: 2.24, view: VIEWS.wide },
  { j: 2.76, view: VIEWS.wide },
  { j: 2.95, view: VIEWS.you },
  { j: 3.92, view: VIEWS.you },
  { j: 4.12, view: VIEWS.leg1 },
  { j: 4.98, view: VIEWS.leg1 },
  { j: 5.2, view: VIEWS.hall },
  { j: 5.94, view: VIEWS.hall },
  { j: 6.08, view: VIEWS.hallToFriend },
  { j: 6.36, view: VIEWS.hallToFriend },
  { j: 6.5, view: VIEWS.wide },
  { j: 7.72, view: VIEWS.wide },
  { j: 7.95, view: VIEWS.friend },
  { j: 9.08, view: VIEWS.friend },
  { j: 9.24, view: VIEWS.wide },
  { j: 9.68, view: VIEWS.wide },
  { j: 9.86, view: VIEWS.you },
  { j: 10.1, view: VIEWS.you },
  { j: 10.4, view: VIEWS.wide },
];

/**
 * The view at progress `j`. With reduced motion there are no moves: each transition switches at its midpoint (the
 * drawing fades across the switch instead).
 */
export function viewAt(j: number, reduced: boolean, keys: readonly { j: number; view: View }[] = VIEW_KEYS): View {
  if (j <= keys[0]!.j) return keys[0]!.view;
  for (let i = 0; i + 1 < keys.length; i++) {
    const a = keys[i]!;
    const b = keys[i + 1]!;
    if (j >= b.j) continue;
    const t = (j - a.j) / (b.j - a.j);
    if (reduced) return t < 0.5 ? a.view : b.view;
    const s = smooth(t);
    return [0, 1, 2, 3].map((k) => a.view[k]! + (b.view[k]! - a.view[k]!) * s) as unknown as View;
  }
  return keys[keys.length - 1]!.view;
}

/** Which view a reduced-motion visitor sees: changes only at the switch points (for the fade). */
export function viewIndexAt(j: number): number {
  let i = 0;
  for (let k = 1; k < VIEW_KEYS.length; k++) {
    const a = VIEW_KEYS[k - 1]!;
    const b = VIEW_KEYS[k]!;
    if (a.view === b.view) continue;
    if (j >= (a.j + b.j) / 2) i = k;
  }
  return i;
}

/** Eased fraction of the way through [a, b]. */
export function phase(j: number, a: number, b: number): number {
  return smooth(ramp(j, a, b));
}

/** Lock: how closed the capsule is (0 open, 1 closed), and how rolled the slip is. */
export function lockAt(j: number): { halves: number; closed: number; roll: number } {
  return {
    halves: phase(j, M.halvesIn - 0.08, M.halvesIn + 0.1),
    closed: phase(j, M.closeStart, M.seal),
    roll: phase(j, M.rollStart, M.closeStart + 0.06),
  };
}
