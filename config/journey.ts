/**
 * The journey: eleven scenes on one scroll. Journey progress `j` runs from 0 to SCENES.length; scene i owns
 * [i, i + 1), and its local progress is `j - i`. Every milestone is a value of `j`, so state is always derived from
 * scroll position and is correct after fast scrolling, jumping, reversing or a refresh (docs/BLUEPRINT.md §6, §8).
 */

export const SCENE_IDS = [
  "type",
  "keys",
  "secret",
  "lock",
  "travel",
  "server",
  "offline",
  "delivered",
  "unlock",
  "read",
  "journey",
] as const;

export type SceneId = (typeof SCENE_IDS)[number];

export interface SceneConfig {
  id: SceneId;
  /** Scroll length in vh on desktop and svh on mobile. */
  length: { desktop: number; mobile: number };
}

export const SCENES: readonly SceneConfig[] = [
  { id: "type", length: { desktop: 100, mobile: 90 } },
  { id: "keys", length: { desktop: 150, mobile: 120 } },
  { id: "secret", length: { desktop: 150, mobile: 120 } },
  { id: "lock", length: { desktop: 200, mobile: 150 } },
  { id: "travel", length: { desktop: 150, mobile: 120 } },
  { id: "server", length: { desktop: 200, mobile: 150 } },
  { id: "offline", length: { desktop: 150, mobile: 120 } },
  { id: "delivered", length: { desktop: 150, mobile: 120 } },
  { id: "unlock", length: { desktop: 200, mobile: 150 } },
  { id: "read", length: { desktop: 120, mobile: 100 } },
  { id: "journey", length: { desktop: 150, mobile: 120 } },
];

export const J_MAX = SCENES.length;

export function sceneIndex(id: SceneId): number {
  return SCENE_IDS.indexOf(id);
}

/** Where things happen, in journey progress. Names describe what the visitor sees. */
export const MILESTONES = {
  /** Past this the message counts as sent: the clock appears. Pressing Send scrolls here. */
  send: 0.85,
  /** Scene 1 flashback span: cooler light and the "Earlier" label. */
  flashbackStart: 1.02,
  flashbackEnd: 1.96,
  /** Scene 2: friend's public pieces arrive, your phone assembles its half of the secret. */
  secretFetch: 2.25,
  secretBuilt: 2.6,
  /** Scene 3: the message key drops in, the halves close, letters scramble. */
  keyDrop: 3.15,
  closeStart: 3.3,
  scrambleStart: 3.4,
  seal: 3.7,
  /** Scene 4: the outer tunnel closes around the capsule and it leaves your phone. */
  tunnelClose: 3.95,
  depart: 4.05,
  arriveServer: 5.0,
  tunnelOpen: 5.15,
  /** Scene 5: to the scanner, the failed read, then one tick. */
  atScanner: 5.3,
  serverReceived: 5.6,
  /** Scene 6: offline (default) moves the capsule to the shelf and sends a notification. */
  toShelf: 6.0,
  queued: 6.3,
  notifySent: 6.3,
  notifyArrive: 6.6,
  friendOnline: 6.7,
  leaveShelf: 6.75,
  /** Scene 6 with the switch set to online: leaves without waiting. */
  leaveOnline: 6.4,
  /** Scene 7: lands in your friend's phone; the delivery receipt runs home; second tick. */
  arriveFriend: 7.4,
  delivered: 7.6,
  copyGone: 7.75,
  /** Scene 8: glass fades, secret completes, key turns, capsule opens, words return. */
  glassFade: 8.05,
  secretComplete: 8.25,
  keyTurn: 8.35,
  openStart: 8.4,
  decrypted: 8.6,
  /** Scene 9: the chat opens, the read receipt runs home, blue ticks. */
  readOpen: 9.2,
  readSend: 9.3,
  read: 9.6,
} as const;
