import type { Vec3 } from "./world";

/**
 * "Try to break it": four experiments on the overview miniature, after scene 10 (docs/BLUEPRINT.md §6). They run on
 * their own clock, in seconds, not on scroll: the visitor starts one from the overview and it plays on the same set.
 * Every time here is illustrative (docs/FACTS.md: never invent latency figures).
 */
export const EXPERIMENT_IDS = ["network", "photo", "group", "laptop"] as const;
export type ExperimentId = (typeof EXPERIMENT_IDS)[number];

/** Cut the network: a simulation driven by when the visitor cuts and reconnects. */
export const NET = {
  /** The message sets off this long after the experiment starts. */
  start: 0.7,
  /** Your phone to the server's scanner. */
  travel: 4.6,
  /** While the network is down, your phone tries again this often. */
  retryEvery: 2.6,
  /** A failed try: out to the break and back. */
  hop: 1.0,
  /** After reconnecting, the next try goes this soon. */
  resendDelay: 0.45,
  /** A capsule caught on the way fades out; your phone's copy is back in this long. */
  lostFade: 0.45,
  /** How long "Cut" stays the caption after a capsule is lost. */
  lostNote: 1.8,
  /** After arriving, the clock keeps running this long (the tick lands, then everything rests). */
  settle: 1.2,
} as const;

/** Send a photo. Seconds from the start. */
export const PHOTO = {
  steps: [0, 2.0, 3.4, 6.8, 10.4, 12.8],
  appear: [0, 0.6],
  lock: [2.2, 3.0],
  locked: 2.6,
  upload: [3.4, 6.4],
  message: [6.8, 8.6, 10.2],
  delivered: 10.5,
  fetch: [10.4, 12.6],
  open: [12.9, 13.6],
  opened: 13.3,
  end: 15.0,
} as const;

/** Send to a group. Three members: your friend and two more. */
export const GROUP = {
  steps: [0, 1.6, 6.4, 8.8, 11.4, 14.2],
  appear: [0, 0.8],
  /** Sender Key capsules leave your phone at these times; each takes `toServer` then `toMember`. */
  keyDepart: [1.8, 2.15, 2.5],
  toServer: 1.8,
  toMember: 1.6,
  message: [6.6, 8.4],
  split: [8.8, 9.1],
  /** Copies leave the scanner: to your friend, to friend 2, and to the shelf for friend 3, who is offline. */
  copyDepart: [9.1, 9.25, 9.4],
  shelf: 0.6,
  member3Online: 11.6,
  fromShelf: [11.8, 13.6],
  delivered: 13.9,
  open: [14.3, 14.8],
  opened: 14.5,
  end: 16.0,
} as const;

/** Add a laptop: your phone, your laptop, your friend's phone and your friend's laptop. */
export const LAPTOP = {
  steps: [0, 1.8, 3.4, 5.9, 8.8],
  appear: [0, 0.8],
  /** Three copies pop up on your phone, one for each other device. */
  copyAppear: [1.9, 2.15, 2.4],
  depart: [3.4, 3.65, 3.9],
  toServer: 1.8,
  onServer: 5.7,
  /** From the scanner to: your friend's phone, your friend's laptop, your laptop (back the way it came). */
  deliverDepart: [6.0, 6.2, 6.4],
  toFriend: 1.6,
  toYours: 2.2,
  delivered: 7.8,
  open: [8.9, 9.4],
  opened: 9.1,
  end: 10.6,
} as const;

/** Where the experiments' extra pieces stand on the table. */
export const EXP_WORLD = {
  /** The photo's file store: an illustration, like the hall. */
  fileStore: [18.6, 0, 6.8] as Vec3,
  /** Group members two and three (your friend's phone is the first). */
  members: [
    [30.6, 0, -7.6],
    [37.6, 0, -7.6],
  ] as readonly Vec3[],
  /** Behind each phone, so they stand apart in both the landscape and the portrait shots. */
  yourLaptop: [0, 0, -7.2] as Vec3,
  friendLaptop: [34, 0, -7.2] as Vec3,
  /** Where the network is cut: on the way from your phone, before the tower (curve parameter on the way to the server). */
  cutAt: 0.075,
} as const;

/** Experiment pieces are drawn larger so they read in the wide shots (like the receipts, D-63). */
export const EXP_SCALE = 1.35;
