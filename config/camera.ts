import type { ExperimentId } from "./experiments";
import type { Vec3 } from "./world";

/**
 * The camera, as one ordered list of keys along journey progress. Between two keys the pose eases from one to the
 * other; a key either sits still or follows the message at an offset. Because every pose is evaluated from `j`
 * alone, the camera is continuous across scene boundaries and identical when scrolling backwards.
 */
export interface StaticShot {
  fov: number;
  pos: Vec3;
  target: Vec3;
}

/**
 * `mobile`: a separate composition for portrait screens (a different angle, not just a pull-back). Keys without it
 * use MOBILE_FRAMING on portrait screens.
 */
export type CameraKey =
  | { j: number; fov: number; pos: Vec3; target: Vec3; mobile?: StaticShot }
  | { j: number; fov: number; follow: Vec3; mobile?: { fov: number; follow: Vec3 } };

/**
 * Both phones and everything between: right of the caption on desktop. On portrait screens the camera looks along
 * the route from behind your phone, so the route runs up the screen instead of shrinking to a thin strip.
 */
const WIDE_ROUTE = {
  pos: [17.6, 35.2, 51.7] as Vec3,
  target: [17.6, 0.5, 0] as Vec3,
  mobile: { fov: 54, pos: [-28, 30, 10] as Vec3, target: [13, 0, 0] as Vec3 },
};
/** At the scanner. On portrait screens the capsule sits below the scanner card (components/ui/ScannerCard.tsx). */
const SCANNER = {
  pos: [23.4, 4.1, 6.2] as Vec3,
  target: [20.6, 1.1, 0] as Vec3,
  mobile: { fov: 46, pos: [23.2, 5.6, 9.0] as Vec3, target: [20.5, 1.7, -0.2] as Vec3 },
};
const SHELF = {
  pos: [25.8, 4.8, 6.2] as Vec3,
  target: [22.8, 1.4, -1.4] as Vec3,
  mobile: { fov: 52, pos: [23.4, 8.5, 10.5] as Vec3, target: [22.4, 1.2, -1.2] as Vec3 },
};
const FRIEND_CLOSE = {
  pos: [36.3, 4.9, 6.0] as Vec3,
  target: [34, 1.0, 0.4] as Vec3,
  mobile: { fov: 50, pos: [30.6, 8.2, 6.4] as Vec3, target: [34, 1.0, 0.2] as Vec3 },
};
const FRIEND_OPEN = {
  pos: [36.0, 5.0, 6.2] as Vec3,
  target: [34, 1.4, 0.2] as Vec3,
  mobile: { fov: 50, pos: [30.8, 8.6, 6.8] as Vec3, target: [34, 1.4, 0.0] as Vec3 },
};
/** Scene 1 on portrait screens: looking down onto your phone, framed low so the memory card fits above it. */
const MEMORY_HOLD_MOBILE: readonly [StaticShot, StaticShot] = [
  { fov: 44, pos: [2.4, 12.4, 7.6], target: [0, 0, -2.4] },
  { fov: 44, pos: [1.8, 12.2, 7.8], target: [0, 0, -2.4] },
];
/** Scene 3 on portrait screens: wide enough for the open halves (x ±2.3) and the key above the latch. */
const LOCK_MOBILE = {
  open: { fov: 54, pos: [0.9, 6.4, 9.2] as Vec3, target: [0, 1.4, 0] as Vec3 },
  closed: { fov: 56, pos: [-1.2, 6.6, 8.8] as Vec3, target: [0, 1.4, 0] as Vec3 },
};
/** Ends on your phone's sent bubble, where the ticks have just turned blue. */
const YOUR_CLOSE = { pos: [1.8, 5.4, 3.0] as Vec3, target: [0.2, 0.5, -1.5] as Vec3 };

export const CAMERA_KEYS: readonly CameraKey[] = [
  // 0 Type: high three-quarter view onto your phone; a slow push-in while you type.
  { j: 0, fov: 38, pos: [5.6, 11, 10.6], target: [0, 0, 0.6] },
  { j: 0.85, fov: 38, pos: [3.8, 8.4, 7.6], target: [0, 0.3, 0.6] },
  // 1 Keys (flashback): the camera stays on your phone and the message; the install moment plays in the memory card
  // (DECISIONS.md D-39). On mobile the card takes the top of the free area, so the phone sits below it.
  { j: 1.0, fov: 38, pos: [3.6, 8.0, 7.3], target: [0, 0.35, 0.4], mobile: MEMORY_HOLD_MOBILE[0] },
  { j: 1.95, fov: 38, pos: [2.7, 7.7, 7.5], target: [0, 0.35, 0.3], mobile: MEMORY_HOLD_MOBILE[1] },
  // 2 Shared secret: pull back to both phones and the server on one table, then return to your phone.
  { j: 2.22, fov: 40, ...WIDE_ROUTE },
  { j: 2.7, fov: 40, ...WIDE_ROUTE },
  { j: 3.0, fov: 40, pos: [3.0, 4.9, 5.7], target: [0, 0.7, 0.5], mobile: LOCK_MOBILE.open },
  // 3 Lock: close on the slip, a slow orbit while the capsule closes. On portrait screens the camera stands back
  // so the open halves and the key above the latch stay in the picture.
  { j: 3.3, fov: 40, pos: [2.6, 4.6, 6.2], target: [0, 1.05, 0.4], mobile: LOCK_MOBILE.open },
  { j: 3.8, fov: 40, pos: [-2.2, 4.4, 6.0], target: [0, 1.05, 0.4], mobile: LOCK_MOBILE.closed },
  // 4 Travel: follow the capsule out of the phone, over the tower, through the conduit, to the hall door.
  { j: 4.0, fov: 42, follow: [-1.6, 2.4, 3.6] },
  { j: 4.3, fov: 45, follow: [-4, 3.6, 9] },
  { j: 4.9, fov: 45, follow: [-4, 3.6, 9] },
  // 5 Server: wide on the open-roofed hall, then down to the scanner.
  { j: 5.12, fov: 42, pos: [24.5, 13, 19], target: [22, 0.5, 0] },
  { j: 5.3, fov: 40, ...SCANNER },
  { j: 5.9, fov: 40, pos: [22.8, 3.7, 5.3], target: [20.6, 1.1, 0], mobile: { fov: 44, pos: [22.9, 5.3, 8.4], target: [20.5, 1.7, -0.2] } },
  // 6 Online or offline: along the shelf.
  { j: 6.12, fov: 42, ...SHELF },
  { j: 6.7, fov: 42, ...SHELF },
  // 7 Delivered: follow the capsule to your friend's phone, rise to watch the receipt race home, go to their phone.
  { j: 6.95, fov: 44, follow: [-3, 3.2, 8] },
  { j: 7.38, fov: 44, follow: [-3, 3.2, 8] },
  { j: 7.48, fov: 40, ...WIDE_ROUTE },
  { j: 7.64, fov: 40, ...WIDE_ROUTE },
  { j: 8.0, fov: 40, ...FRIEND_CLOSE },
  // 8 Unlock: inside your friend's phone.
  { j: 8.6, fov: 40, ...FRIEND_OPEN },
  { j: 9.0, fov: 40, ...FRIEND_OPEN },
  // 9 Read: rise to see both phones while the read receipt goes home, then down to your phone's blue ticks.
  { j: 9.25, fov: 42, ...WIDE_ROUTE },
  { j: 9.6, fov: 42, ...WIDE_ROUTE },
  { j: 9.9, fov: 40, ...YOUR_CLOSE },
  { j: 10.0, fov: 40, ...YOUR_CLOSE },
  // 10 The whole journey: a long pull-back to the labelled miniature.
  { j: 10.5, fov: 40, pos: [17, 33, 47], target: [17, 0, -0.5], mobile: { fov: 56, pos: [-30, 33, 11], target: [13, 0, -0.5] } },
  { j: 11, fov: 40, pos: [17, 36, 51], target: [17, 0, -0.5], mobile: { fov: 56, pos: [-32, 36, 12], target: [13, 0, -0.5] } },
];

/** Portrait screens: pull the camera back along its view line and widen the lens a little. */
export const MOBILE_FRAMING = { aspectBelow: 0.8, distance: 1.32, fovAdd: 8 } as const;

/**
 * Shift the picture away from the interface (docs/BLUEPRINT.md §7): right of the caption on desktop, above the
 * bottom sheet on mobile. Fractions of the viewport.
 */
export const VIEW_SHIFT = { desktopX: 0.11, mobileY: 0.13 } as const;

export const CAMERA_DAMPING = { position: 6, target: 7, fov: 6, settle: 0.002 } as const;

/**
 * "Try to break it": each experiment has its own shot of the miniature, closer than the overview where it can be.
 * The camera flies there from wherever it is, with the same damping as the journey. The portrait shots were found by
 * searching for the largest picture that keeps every stop and label in the free area (tests/unit/framing.test.ts).
 */
export const EXPERIMENT_SHOTS: Record<ExperimentId, StaticShot & { mobile: StaticShot }> = {
  // Your phone, the break before the tower, and the hall door: the first leg only.
  network: {
    fov: 40,
    pos: [10.5, 19, 27.5],
    target: [10.5, 0.6, -1.0],
    mobile: { fov: 54, pos: [-16.5, 20, 13.3], target: [11.5, 0, -2.7] },
  },
  // Your phone, the file store in front of the hall, your friend's phone.
  photo: {
    fov: 40,
    pos: [17.5, 29.5, 42.5],
    target: [17.5, 0, 1.2],
    mobile: { fov: 58, pos: [-17.7, 20, 9.7], target: [16.3, 0, 1.7] },
  },
  // Your phone, the hall and the three members behind your friend's phone.
  group: {
    fov: 40,
    pos: [18.5, 31, 42.5],
    target: [18.5, 0, -2.8],
    mobile: { fov: 50, pos: [-25.5, 46, 23], target: [20.5, 0, -1] },
  },
  // Both phones with a laptop behind each. Portrait: high, so the laptops behind the phones stay apart.
  laptop: {
    fov: 40,
    pos: [17, 32, 44.5],
    target: [17, 0, -2.6],
    mobile: { fov: 58, pos: [-28.3, 46, 5.1], target: [17.7, 0, -2.9] },
  },
};
