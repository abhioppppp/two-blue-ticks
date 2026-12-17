/**
 * The miniature set, in world units (y is up, the table is y = 0). Everything sits on one long table, left to right:
 * your phone, the cell tower, the fibre conduit, the data hall (an illustration), your friend's phone.
 * Phase 1 stand-ins use these sizes and anchors; the final objects (blueprint §13) keep them.
 */
export type Vec3 = readonly [number, number, number];

export const PHONE = { width: 3, thickness: 0.44, length: 6, wall: 0.12 } as const;

export const WORLD = {
  yourPhone: [0, 0, 0] as Vec3,
  friendPhone: [34, 0, 0] as Vec3,
  wifiRouter: [3.6, 0, -3.4] as Vec3,
  tower: { base: [9, 0, -3] as Vec3, height: 7.2 },
  conduit: { from: [11, 0, -2.2] as Vec3, to: [16.6, 0, -0.4] as Vec3 },
  hall: { center: [22, 0, 0] as Vec3, size: [10, 3, 7] as Vec3 },
  conveyor: { from: 16.4, to: 27.6, z: 0, top: 0.45 },
  scannerX: 20.5,
  shelf: { center: [24, 0, -2.6] as Vec3, top: 1.4 },
  /** Where the server keeps public keys (scenes 1 and 2). */
  keyStore: [25.5, 0, 2.2] as Vec3,
} as const;

/** Message anchors: where the slip or capsule sits at each stop. */
export const ANCHORS = {
  slipHome: [0, 0.48, 0.5] as Vec3,
  /** The capsule rests on the glass (y ≈ 0.43): radius 0.42 plus the latch band. */
  capsuleHome: [0, 0.89, 0.5] as Vec3,
  hallDoor: [17.2, 0.9, 0] as Vec3,
  atScanner: [20.5, 0.9, 0] as Vec3,
  shelf: [24, 1.85, -2.6] as Vec3,
  hallExit: [27.4, 0.9, 0] as Vec3,
  friendHome: [34, 0.89, 0.5] as Vec3,
  friendSlipRise: [34, 1.95, 0.5] as Vec3,
  friendSlipRest: [34, 0.48, 0.5] as Vec3,
  /** Your phone's secret shape (scene 2) and its ghost on your friend's phone. */
  secretYours: [0, 2.2, -1.2] as Vec3,
  secretFriend: [34, 2.2, -1.2] as Vec3,
} as const;

/** Leg 1: your phone, up over the cell tower, down into the conduit, to the hall door. */
export const LEG1: readonly Vec3[] = [
  ANCHORS.capsuleHome,
  [0.6, 3.4, -0.6],
  [9, 7.9, -3],
  [11.2, 2.4, -2.3],
  // Inside the conduit: high enough for the outer shell to clear its floor and walls.
  [12.4, 0.8, -1.75],
  [15.8, 0.8, -0.66],
  ANCHORS.hallDoor,
];

/** Leg 2 after the hall exit: up and over the table to your friend's phone. */
export const LEG2_TAIL: readonly Vec3[] = [ANCHORS.hallExit, [30.6, 3.6, 0.2], ANCHORS.friendHome];
