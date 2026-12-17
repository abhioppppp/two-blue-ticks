import { J_MAX, MILESTONES as M, SCENE_IDS, type SceneId } from "@/config/journey";

/**
 * The single state machine (docs/BLUEPRINT.md §8). Pure: everything the interface and the 3D scene show about the
 * message is derived here from journey progress `j` and the online switch, so the ticks, the route map, the
 * "Who can read it?" indicator and the 3D object can never disagree.
 *
 * Order: draft → sealed → inTransit → onServer → (queued) → inTransit → delivered → decrypted → read.
 * `inTransit` appears twice: phone to server, then server to your friend's phone.
 */
export type MessageState = "draft" | "sealed" | "inTransit" | "onServer" | "queued" | "delivered" | "decrypted" | "read";

/** What your phone shows. Ticks are your phone's knowledge, so they change when a receipt arrives home. */
export type Ticks = "none" | "clock" | "sent" | "delivered" | "read";

export type Who = "you" | "nobody" | "both";

export type Carrier = "slip" | "capsule";

export interface Receipt {
  kind: "delivery" | "read";
  /** Position on the route, 0 = your phone, 1 = your friend's phone. Receipts travel from 1 towards 0. */
  at: number;
}

export interface Snapshot {
  j: number;
  sceneIndex: number;
  sceneId: SceneId;
  /** Progress within the scene, 0 to 1. */
  local: number;
  state: MessageState;
  ticks: Ticks;
  who: Who;
  carrier: Carrier;
  /** The message's place on the route: 0 = your phone, 0.5 = server, 1 = your friend's phone. */
  route: number;
  receipt: Receipt | null;
  friendOnline: boolean;
  /** The capsule is on the server's shelf (offline case). */
  onShelf: boolean;
}

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

/** 0 before `a`, 1 after `b`, linear between. */
export function ramp(j: number, a: number, b: number): number {
  return clamp01((j - a) / (b - a));
}

export function smooth(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

/**
 * The online switch. `null` (untouched): your friend is offline until the scripted moment in scene 6, so scrolling
 * on shows both cases. `true`: online now, so the capsule leaves without waiting on the shelf. `false`: switched
 * off, so your friend stays offline until late in scene 6; scrolling on still delivers the message.
 */
export type OnlineOverride = boolean | null;

/** When the capsule leaves the server for your friend's phone. */
export function leaveAt(override: OnlineOverride): number {
  if (override === true) return M.leaveOnline;
  return override === false ? M.leaveLate : M.leaveShelf;
}

/** Whether your friend's phone is online. The switch, the phone's screen and the shelf all read this. */
export function friendOnlineAt(j: number, override: OnlineOverride): boolean {
  if (override === true) return true;
  return j >= (override === false ? M.friendOnlineLate : M.friendOnline);
}

export function stateAt(j: number, override: OnlineOverride): MessageState {
  if (j < M.seal) return "draft";
  if (j < M.depart) return "sealed";
  if (j < M.serverReceived) return "inTransit";
  if (j < leaveAt(override)) return override !== true && j >= M.queued ? "queued" : "onServer";
  if (j < M.delivered) return "inTransit";
  if (j < M.decrypted) return "delivered";
  if (j < M.read) return "decrypted";
  return "read";
}

export function ticksAt(j: number): Ticks {
  if (j < M.send) return "none";
  if (j < M.serverReceived) return "clock";
  if (j < M.delivered) return "sent";
  if (j < M.read) return "delivered";
  return "read";
}

export function whoAt(j: number): Who {
  if (j < M.seal) return "you";
  if (j < M.decrypted) return "nobody";
  return "both";
}

export function routeAt(j: number, override: OnlineOverride): number {
  if (j < M.depart) return 0;
  if (j < M.arriveServer) return 0.5 * smooth(ramp(j, M.depart, M.arriveServer));
  const leave = leaveAt(override);
  if (j < leave) return 0.5;
  if (j < M.arriveFriend) return 0.5 + 0.5 * smooth(ramp(j, leave, M.arriveFriend));
  return 1;
}

export function receiptAt(j: number): Receipt | null {
  if (j >= M.arriveFriend && j < M.delivered) return { kind: "delivery", at: 1 - ramp(j, M.arriveFriend, M.delivered) };
  if (j >= M.readSend && j < M.read) return { kind: "read", at: 1 - ramp(j, M.readSend, M.read) };
  return null;
}

export function snapshot(jRaw: number, override: OnlineOverride): Snapshot {
  const j = Math.min(J_MAX, Math.max(0, jRaw));
  const sceneIndex = Math.min(SCENE_IDS.length - 1, Math.floor(j));
  const state = stateAt(j, override);
  return {
    j,
    sceneIndex,
    sceneId: SCENE_IDS[sceneIndex] ?? "type",
    local: j >= J_MAX ? 1 : j - sceneIndex,
    state,
    ticks: ticksAt(j),
    who: whoAt(j),
    carrier: j < M.seal || j >= M.decrypted ? "slip" : "capsule",
    route: routeAt(j, override),
    receipt: receiptAt(j),
    friendOnline: friendOnlineAt(j, override),
    onShelf: override !== true && j >= M.toShelf && j < leaveAt(override),
  };
}

/** The fields that change what the interface shows (used to skip React updates while scrolling). */
export function sameDiscrete(a: Snapshot, b: Snapshot): boolean {
  return (
    a.sceneIndex === b.sceneIndex &&
    a.state === b.state &&
    a.ticks === b.ticks &&
    a.who === b.who &&
    a.carrier === b.carrier &&
    a.friendOnline === b.friendOnline &&
    a.onShelf === b.onShelf
  );
}
