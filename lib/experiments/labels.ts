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
   * Where it sits in the portrait shot, if not at `at`. These spots were found by search, with the portrait shots, to
   * keep every label beside its device and clear of the devices, of the opened messages and of each other
   * (tests/unit/framing.test.ts checks them).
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
  { id: "network", at: phoneLabel(0), text: P.yourPhone, portrait: [3, 0.2, 3.35] },
  { id: "network", at: [20.5, 3.4, 0], text: P.server, portrait: [20.5, 0.2, 2.5] },
  {
    id: "network",
    at: [CUT_POINT[0], CUT_POINT[1] + 1.15, CUT_POINT[2]],
    text: EXPERIMENT_UI.networkDown,
    whileCut: true,
    portrait: [0.07, CUT_POINT[1] + 1.15, -3.08],
  },
  { id: "photo", at: phoneLabel(0), text: P.yourPhone, portrait: [1, 0.2, 6.1] },
  { id: "photo", at: [EXP_WORLD.fileStore[0], 0.2, EXP_WORLD.fileStore[2] + 1.6], text: P.fileStore, portrait: [14.85, 0.2, 7.65] },
  { id: "photo", at: phoneLabel(34), text: P.friendPhoneLong, portrait: [28.5, 0.2, 1.1] },
  { id: "group", at: phoneLabel(0), text: P.yourPhone, portrait: [3.75, 0.2, -1.15] },
  { id: "group", at: phoneLabel(34), text: P.friendPhone, portrait: [28.75, 0.2, 2.6] },
  { id: "group", at: memberLabel(EXP_WORLD.members[0]!), text: P.member2, portrait: [25.6, 0.2, -5.9] },
  { id: "group", at: memberLabel(EXP_WORLD.members[1]!), text: P.member3, portrait: [35.35, 0.2, -14.15] },
  { id: "laptop", at: phoneLabel(0), text: P.yourPhone, portrait: [-3.5, 0.2, -1.9] },
  { id: "laptop", at: laptopLabel(EXP_WORLD.yourLaptop), text: P.yourLaptop, portrait: [-3.5, 0.2, -8.2] },
  { id: "laptop", at: phoneLabel(34), text: P.friendPhoneLong, portrait: [30, 0.2, 8.6] },
  { id: "laptop", at: laptopLabel(EXP_WORLD.friendLaptop), text: P.friendLaptop, portrait: [27.5, 0.2, -5.95] },
];
