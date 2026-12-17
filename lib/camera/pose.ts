import { Vector3 } from "three";
import type { ExperimentId } from "@/config/experiments";
import { CAMERA_KEYS, EXPERIMENT_SHOTS, MOBILE_FRAMING, STILLS, type CameraKey, type Still } from "@/config/camera";
import type { OnlineOverride } from "@/lib/state/machine";
import { leaveAt, smooth } from "@/lib/state/machine";
import { messagePosition } from "@/lib/world/path";

export interface Pose {
  position: Vector3;
  target: Vector3;
  /** Vertical field of view in degrees. */
  fov: number;
}

const msg = new Vector3();
const a: Pose = { position: new Vector3(), target: new Vector3(), fov: 40 };
const b: Pose = { position: new Vector3(), target: new Vector3(), fov: 40 };

function evalKey(key: CameraKey, j: number, override: OnlineOverride, out: Pose, portrait: boolean): Pose {
  const shot = portrait && key.mobile ? key.mobile : key;
  if ("follow" in shot) {
    messagePosition(j, override, msg);
    out.target.copy(msg);
    out.position.set(msg.x + shot.follow[0], msg.y + shot.follow[1], msg.z + shot.follow[2]);
  } else {
    out.position.set(...shot.pos);
    out.target.set(...shot.target);
  }
  out.fov = shot.fov;
  // Portrait screens without their own composition: pull back along the view line and widen the lens a little.
  if (portrait && !key.mobile) {
    out.position.sub(out.target).multiplyScalar(MOBILE_FRAMING.distance).add(out.target);
    out.fov += MOBILE_FRAMING.fovAdd;
  }
  return out;
}

/** The camera pose at journey progress `j` for a viewport `aspect` (width / height). Pure apart from `out`. */
export function poseAt(
  j: number,
  aspect: number,
  override: OnlineOverride,
  out: Pose = { position: new Vector3(), target: new Vector3(), fov: 40 },
  keys: readonly CameraKey[] = CAMERA_KEYS,
): Pose {
  const portrait = aspect < MOBILE_FRAMING.aspectBelow;
  const first = keys[0]!;
  const last = keys[keys.length - 1]!;
  if (j <= first.j) evalKey(first, j, override, out, portrait);
  else if (j >= last.j) evalKey(last, j, override, out, portrait);
  else {
    let i = 0;
    while (i < keys.length - 2 && j >= keys[i + 1]!.j) i++;
    const k0 = keys[i]!;
    const k1 = keys[i + 1]!;
    const t = smooth((j - k0.j) / (k1.j - k0.j));
    evalKey(k0, j, override, a, portrait);
    evalKey(k1, j, override, b, portrait);
    out.position.lerpVectors(a.position, b.position, t);
    out.target.lerpVectors(a.target, b.target, t);
    out.fov = a.fov + (b.fov - a.fov) * t;
  }
  return out;
}

/** The camera pose for a running experiment (config/camera.ts EXPERIMENT_SHOTS). Pure apart from `out`. */
export function experimentPose(id: ExperimentId, aspect: number, out: Pose = { position: new Vector3(), target: new Vector3(), fov: 40 }): Pose {
  const s = EXPERIMENT_SHOTS[id];
  const shot = aspect < MOBILE_FRAMING.aspectBelow ? s.mobile : s;
  out.position.set(...shot.pos);
  out.target.set(...shot.target);
  out.fov = shot.fov;
  return out;
}

/** Reduced motion: which still (config/camera.ts STILLS) holds at progress `j`. */
export function stillIndexAt(j: number, override: OnlineOverride, stills: readonly Still[] = STILLS): number {
  let i = 0;
  for (let k = 1; k < stills.length; k++) {
    const from = stills[k]!.from;
    if (j >= (from === "leave" ? leaveAt(override) : from)) i = k;
  }
  return i;
}

/** Reduced motion: the pose of still `index` for a viewport `aspect`. Pure apart from `out`. */
export function stillPose(
  index: number,
  aspect: number,
  out: Pose = { position: new Vector3(), target: new Vector3(), fov: 40 },
  stills: readonly Still[] = STILLS,
): Pose {
  const s = stills[Math.min(stills.length - 1, Math.max(0, index))]!.shot;
  const portrait = aspect < MOBILE_FRAMING.aspectBelow;
  const shot = portrait && s.mobile ? s.mobile : s;
  out.position.set(...shot.pos);
  out.target.set(...shot.target);
  out.fov = shot.fov;
  if (portrait && !s.mobile) {
    out.position.sub(out.target).multiplyScalar(MOBILE_FRAMING.distance).add(out.target);
    out.fov += MOBILE_FRAMING.fovAdd;
  }
  return out;
}
