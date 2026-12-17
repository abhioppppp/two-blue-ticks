import { CatmullRomCurve3, Vector3 } from "three";
import { EXP_SCALE, EXP_WORLD } from "@/config/experiments";
import { ANCHORS, LEG1, LEG2_TAIL, type Vec3 } from "@/config/world";
import { travel } from "@/lib/motion/still";
import { ramp, smooth } from "@/lib/state/machine";

/**
 * Routes for the experiments, built from the journey's own route (config/world.ts), so experiment pieces travel the
 * same roads: your phone, over the tower, through the fibre, into the hall, out to the phones.
 */
const v = (p: Vec3) => new Vector3(p[0], p[1], p[2]);
const curve = (pts: readonly Vec3[]) => new CatmullRomCurve3(pts.map(v), false, "centripetal");

/** How high an experiment capsule's centre sits above whatever it rests on. */
const LIFT = 0.43 * EXP_SCALE;

/** Resting places on the devices (centre of a capsule lying on the glass or keyboard). */
export const TOPS = {
  you: [0, 0.44 + LIFT, 0.5] as Vec3,
  friend: [34, 0.44 + LIFT, 0.5] as Vec3,
  member2: [EXP_WORLD.members[0]![0], 0.36 + LIFT, EXP_WORLD.members[0]![2] + 0.4] as Vec3,
  member3: [EXP_WORLD.members[1]![0], 0.36 + LIFT, EXP_WORLD.members[1]![2] + 0.4] as Vec3,
  yourLaptop: [EXP_WORLD.yourLaptop[0], 0.14 + LIFT, EXP_WORLD.yourLaptop[2] + 0.55] as Vec3,
  friendLaptop: [EXP_WORLD.friendLaptop[0], 0.14 + LIFT, EXP_WORLD.friendLaptop[2] + 0.55] as Vec3,
  fileStore: [EXP_WORLD.fileStore[0], 1.62 + 0.36 * EXP_SCALE, EXP_WORLD.fileStore[2]] as Vec3,
  scanner: ANCHORS.atScanner,
  shelf: ANCHORS.shelf,
} as const;

/** Above a device, where an opened (readable) message shows. */
export function above(p: Vec3, by = 1.1): Vec3 {
  return [p[0], p[1] + by, p[2]];
}

/** How far above a device an opened (readable) message hovers at the end of an experiment. */
export const OPENED_LIFT = 0.6;

/**
 * Where each experiment's payoff, the opened amber message, ends up. Shared by the scene and the framing test, which
 * checks that no label covers them.
 */
export const OPENED_AT = {
  network: [] as Vec3[],
  photo: [above(TOPS.friend, OPENED_LIFT)],
  group: [TOPS.friend, TOPS.member2, TOPS.member3].map((p) => above(p, OPENED_LIFT)),
  laptop: [TOPS.friend, TOPS.friendLaptop, TOPS.yourLaptop].map((p) => above(p, OPENED_LIFT)),
} as const;

/** Your phone to the server's scanner: the journey's first leg. */
export const toServer = curve([TOPS.you, ...LEG1.slice(1), ANCHORS.atScanner]);

/** From the scanner out of the hall to a device, over the table. */
export function fromScannerTo(dest: Vec3): CatmullRomCurve3 {
  const mid: Vec3 = [(ANCHORS.hallExit[0] + dest[0]) / 2 + 0.6, 3.6, (ANCHORS.hallExit[2] + dest[2]) / 2];
  return curve([ANCHORS.atScanner, ANCHORS.hallExit, mid, dest]);
}

/** The scanner to your friend's phone: the journey's second leg. */
export const toFriend = curve([ANCHORS.atScanner, ...LEG2_TAIL.slice(0, -1), TOPS.friend]);

/** Back from the scanner to your own laptop: out through the door, the fibre and over the tower. */
export const backToYourLaptop = curve([
  ANCHORS.atScanner,
  ...[...LEG1].reverse().slice(0, -1),
  [2.2, 4.4, -4.8],
  TOPS.yourLaptop,
]);

/** Group: the scanner to the waiting shelf, and from the shelf to friend 3. */
export const toShelf = curve([ANCHORS.atScanner, [22.2, 2.2, -1.4], ANCHORS.shelf]);
export const shelfToMember3 = curve([ANCHORS.shelf, [27.4, 2.8, -3.6], [33.6, 3.8, -6.2], TOPS.member3]);

/** Photo: your phone over the tower to the file store, and from the file store to your friend's phone. */
export const toFileStore = curve([TOPS.you, LEG1[1]!, LEG1[2]!, [14.2, 5.4, 4.0], TOPS.fileStore]);
export const fileStoreToFriend = curve([TOPS.fileStore, [24.5, 5.6, 5.4], [31.2, 3.8, 2.2], TOPS.friend]);

/** Where the network is cut: just past the furthest point a failed try reaches. */
export const CUT_POINT: Vec3 = (() => {
  const p = toServer.getPointAt(EXP_WORLD.cutAt + 0.016);
  return [p.x, p.y, p.z];
})();

/** Position along `c` between times `t0` and `t1`, eased; before and after, the ends. Reduced motion: it jumps
 *  to the end on arrival (lib/motion/still.ts). */
export function along(c: CatmullRomCurve3, t: number, t0: number, t1: number, out: Vector3): Vector3 {
  return c.getPointAt(smooth(travel(ramp(t, t0, t1))), out);
}

export function setVec(out: Vector3, p: Vec3): Vector3 {
  return out.set(p[0], p[1], p[2]);
}
