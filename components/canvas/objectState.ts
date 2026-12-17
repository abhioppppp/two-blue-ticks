/**
 * What the 3D message object is doing, written by the Message component every frame it draws. Tests compare it
 * with the interface (status card, route map) to prove they never disagree. Numbers and flags only, never text.
 */
export const objectState = {
  carrier: "slip" as "slip" | "capsule",
  slipVisible: true,
  capsuleVisible: false,
  /** 0 = closed, 1 = fully open. */
  capsuleOpen: 1,
  x: 0,
  y: 0,
  z: 0,
};
