import { EXP_WORLD, type ExperimentId } from "@/config/experiments";
import type { Vec3 } from "@/config/world";
import { EXPERIMENT_UI } from "@/content/experiments";
import { CUT_POINT } from "./paths";

/**
 * Names in the experiments' shots (plain HTML labels, components/canvas/experiments/Experiments.tsx). Pure data, so
 * the framing test can check that every label lands in the free part of the screen.
 */
export interface ExperimentLabel {
  id: ExperimentId;
  at: Vec3;
  text: string;
  /** Only while the network is cut. */
  whileCut?: boolean;
  /**
   * Where it sits in the portrait shot, if not at `at`. The portrait shots look along the journey, so the far devices
   * crowd the top of the screen; these spots were found by search to keep every label clear of the devices, of the
   * opened messages and of each other (tests/unit/framing.test.ts checks them).
   */
  portrait?: Vec3;
}

/** The anchor for the current shot. */
export function labelAt(l: ExperimentLabel, portrait: boolean): Vec3 {
  return portrait && l.portrait ? l.portrait : l.at;
}

const P = EXPERIMENT_UI.places;
/** Phone labels sit low, in front of the phone, clear of where capsules land on the glass. */
const phoneLabel = (x: number): Vec3 => [x, 0.2, 4.1];
const laptopLabel = (p: Vec3): Vec3 => [p[0], 2.9, p[2] - 1.0];
const memberLabel = (p: Vec3): Vec3 => [p[0], 1.2, p[2] - 2.8];

export const EXPERIMENT_LABELS: readonly ExperimentLabel[] = [
  { id: "network", at: phoneLabel(0), text: P.yourPhone },
  { id: "network", at: [20.5, 3.4, 0], text: P.server },
  { id: "network", at: [CUT_POINT[0], CUT_POINT[1] + 1.15, CUT_POINT[2]], text: EXPERIMENT_UI.networkDown, whileCut: true },
  { id: "photo", at: phoneLabel(0), text: P.yourPhone, portrait: [-0.75, 0.2, 1.5] },
  { id: "photo", at: [EXP_WORLD.fileStore[0], 0.2, EXP_WORLD.fileStore[2] + 1.6], text: P.fileStore, portrait: [18.1, 0.2, 7.55] },
  { id: "photo", at: phoneLabel(34), text: P.friendPhoneLong, portrait: [29.25, 0.2, 0.5] },
  { id: "group", at: phoneLabel(0), text: P.yourPhone, portrait: [-1.25, 0.2, 1.75] },
  { id: "group", at: phoneLabel(34), text: P.friendPhone, portrait: [30.75, 0.2, 1.75] },
  { id: "group", at: memberLabel(EXP_WORLD.members[0]!), text: P.member2, portrait: [26.6, 0.2, -6.85] },
  { id: "group", at: memberLabel(EXP_WORLD.members[1]!), text: P.member3, portrait: [36.6, 0.2, -13.35] },
  { id: "laptop", at: phoneLabel(0), text: P.yourPhone, portrait: [-1.75, 0.2, 2] },
  { id: "laptop", at: laptopLabel(EXP_WORLD.yourLaptop), text: P.yourLaptop, portrait: [-2, 0.2, -6.95] },
  { id: "laptop", at: phoneLabel(34), text: P.friendPhoneLong, portrait: [30.5, 0.2, 5.25] },
  { id: "laptop", at: laptopLabel(EXP_WORLD.friendLaptop), text: P.friendLaptop, portrait: [29.5, 0.2, -9.45] },
];
