import { CatmullRomCurve3, Vector3 } from "three";
import { MILESTONES as M } from "@/config/journey";
import { ANCHORS, LEG1, LEG2_TAIL, type Vec3 } from "@/config/world";
import { leaveAt, ramp, smooth, type OnlineOverride } from "@/lib/state/machine";

const v = (p: Vec3) => new Vector3(p[0], p[1], p[2]);

const leg1 = new CatmullRomCurve3(LEG1.map(v), false, "centripetal");
const leg2FromScanner = new CatmullRomCurve3([v(ANCHORS.atScanner), ...LEG2_TAIL.map(v)], false, "centripetal");
const leg2FromShelf = new CatmullRomCurve3(
  [v(ANCHORS.shelf), v([26, 1.6, -1.2]), ...LEG2_TAIL.map(v)],
  false,
  "centripetal",
);
const toShelf = new CatmullRomCurve3(
  [v(ANCHORS.atScanner), v([22.2, 2.2, -1.4]), v(ANCHORS.shelf)],
  false,
  "centripetal",
);

function lerpInto(out: Vector3, a: Vec3, b: Vec3, t: number): Vector3 {
  return out.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
}

/**
 * Where the message object (slip or capsule) is at journey progress `j`. Pure apart from writing into `out`.
 * The camera follows it in the travel scenes, and the 3D object uses it directly.
 */
export function messagePosition(j: number, override: OnlineOverride, out = new Vector3()): Vector3 {
  if (j < M.rollStart) return lerpInto(out, ANCHORS.slipHome, ANCHORS.slipHome, 0);
  // The slip rolls up and rises into the open capsule, which then closes around it.
  if (j < M.depart) return lerpInto(out, ANCHORS.slipHome, ANCHORS.capsuleHome, smooth(ramp(j, M.rollStart, M.closeStart + 0.04)));
  if (j < M.arriveServer) return leg1.getPointAt(smooth(ramp(j, M.depart, M.arriveServer)), out);
  if (j < M.atScanner) return lerpInto(out, ANCHORS.hallDoor, ANCHORS.atScanner, smooth(ramp(j, M.arriveServer, M.atScanner)));
  const leave = leaveAt(override);
  const offline = override !== true;
  if (j < leave) {
    if (offline && j >= M.toShelf) return toShelf.getPointAt(smooth(ramp(j, M.toShelf, M.toShelf + 0.25)), out);
    return out.set(...ANCHORS.atScanner);
  }
  if (j < M.arriveFriend) {
    const curve = offline ? leg2FromShelf : leg2FromScanner;
    return curve.getPointAt(smooth(ramp(j, leave, M.arriveFriend)), out);
  }
  if (j < M.openStart) return out.set(...ANCHORS.friendHome);
  if (j < 9.05) return lerpInto(out, ANCHORS.friendHome, ANCHORS.friendSlipRise, smooth(ramp(j, M.openStart, M.decrypted)));
  return lerpInto(out, ANCHORS.friendSlipRise, ANCHORS.friendSlipRest, smooth(ramp(j, 9.05, M.readOpen)));
}

/** The server's waiting copy, shown after the capsule leaves and until the delivery receipt deletes it. */
export function waitingCopyAt(override: OnlineOverride): Vec3 {
  return override === true ? ANCHORS.atScanner : ANCHORS.shelf;
}

/** Points along the whole route, for the faint route line and the overview. */
export function routePoints(samples = 160): Vector3[] {
  const pts: Vector3[] = [];
  for (let i = 0; i <= samples; i++) pts.push(leg1.getPointAt(i / samples));
  pts.push(v(ANCHORS.atScanner));
  for (let i = 0; i <= samples / 2; i++) pts.push(leg2FromScanner.getPointAt(i / (samples / 2)));
  return pts;
}

/** Position on the route line for a receipt travelling home: `at` 1 = friend's phone, 0 = your phone. */
export function receiptPosition(at: number, out = new Vector3()): Vector3 {
  // Second half of the route (friend → hall) then the first half (hall → you).
  if (at >= 0.5) return leg2FromScanner.getPointAt((at - 0.5) * 2, out);
  if (at >= 0.45) return lerpInto(out, ANCHORS.hallDoor, ANCHORS.atScanner, (at - 0.45) / 0.05);
  return leg1.getPointAt(at / 0.45, out);
}
