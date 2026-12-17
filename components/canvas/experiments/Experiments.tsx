"use client";

import { useRef, type RefObject } from "react";
import { Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Group, Mesh, Vector3 } from "three";
import { EXP_SCALE, EXP_WORLD, GROUP, LAPTOP, NET, PHOTO, type ExperimentId } from "@/config/experiments";
import { experiment, networkUp } from "@/lib/experiments/runtime";
import { still, travel } from "@/lib/motion/still";
import {
  above,
  along,
  backToYourLaptop,
  CUT_POINT,
  fileStoreToFriend,
  fromScannerTo,
  setVec,
  shelfToMember3,
  OPENED_AT,
  TOPS,
  toFileStore,
  toFriend,
  toServer,
  toShelf,
} from "@/lib/experiments/paths";
import { EXPERIMENT_LABELS, labelAt } from "@/lib/experiments/labels";
import { MOBILE_FRAMING } from "@/config/camera";
import { networkAt } from "@/lib/experiments/status";
import { ramp, smooth } from "@/lib/state/machine";
import { labelLayer } from "../labelLayer";
import {
  CapsulePiece,
  CutMark,
  FilePiece,
  FileStorePiece,
  LaptopPiece,
  MiniPhone,
  PhotoPiece,
  SlipPiece,
  useExperimentKit,
  type Kit,
} from "./kit";

/**
 * "Try to break it" in 3D: the four experiments on the overview miniature (docs/BLUEPRINT.md §6). Each one is a
 * function of its own clock, `experiment.t` (lib/experiments/runtime.ts), so pausing, replaying or jumping to a step
 * always gives the same picture. Only the running experiment's pieces are visible.
 */
export function Experiments() {
  const kit = useExperimentKit();
  return (
    <>
      <NetworkRun kit={kit} />
      <PhotoRun kit={kit} />
      <GroupRun kit={kit} />
      <LaptopRun kit={kit} />
      <ExperimentLabels />
    </>
  );
}

const tmp = new Vector3();
const off = new Vector3();
const THREE = [0, 1, 2] as const;
/** Opened, readable messages are the payoff of each experiment: larger than the capsules, hovering over the device. */
const OPENED_SCALE = 1.9;
/** A capsule shrinks away before its opened message grows in its place: never both at once (draw calls, D-75). */
const HANDOFF = 0.35;

/** Shows a piece at `p` with a scale (0 hides it). */
function place(g: Group | null, p: Vector3, scale: number): void {
  if (!g) return;
  g.visible = scale > 0.002;
  g.position.copy(p);
  g.scale.setScalar(Math.max(0.002, scale));
}

/** Grows in over [a, a + d]. */
const grow = (t: number, a: number, d = 0.35) => smooth(ramp(t, a, a + d));
/** Shrinks away over [a, a + d]. */
const shrink = (t: number, a: number, d = 0.35) => 1 - smooth(ramp(t, a, a + d));

function useRun(id: ExperimentId) {
  const root = useRef<Group>(null);
  const isOn = () => {
    const on = experiment.id === id;
    if (root.current) root.current.visible = on;
    return on;
  };
  return { root, isOn };
}

/** Cut the network: the capsule sets off; a cut catches it (it fades) and your phone's copy waits and tries again. */
function NetworkRun({ kit }: { kit: Kit }) {
  const { root, isOn } = useRun("network");
  const cap = useRef<Group>(null);
  const ghost = useRef<Group>(null);
  const mark = useRef<Group>(null);

  useFrame(({ camera }) => {
    if (!isOn()) return;
    const t = experiment.t;
    const s = networkAt(t, experiment.cuts);
    const S = EXP_SCALE;
    const sinceLost = s.lost ? t - s.lost.at : Infinity;

    if (s.phase === "ready") place(cap.current, setVec(tmp, TOPS.you), S * grow(t, 0, 0.4));
    else if (s.phase === "sending") place(cap.current, toServer.getPointAt(smooth(travel(s.progress)), tmp), S);
    else if (s.phase === "arrived") place(cap.current, setVec(tmp, TOPS.scanner), S);
    else {
      // Waiting on your phone: back in after a loss; out to the break and back on each failed try.
      const u = s.hop !== null && !still.reduced ? EXP_WORLD.cutAt * Math.sin(Math.PI * s.hop) : 0;
      place(cap.current, u > 0 ? toServer.getPointAt(u, tmp) : setVec(tmp, TOPS.you), S * (sinceLost < NET.lostFade ? smooth(sinceLost / NET.lostFade) : 1));
    }
    // The capsule that was on its way when the network was cut: it never arrives.
    if (s.lost && sinceLost < NET.lostFade) place(ghost.current, toServer.getPointAt(smooth(s.lost.progress), tmp), S * (1 - smooth(sinceLost / NET.lostFade)));
    else place(ghost.current, tmp, 0);

    const cut = experiment.cuts.find((c) => t >= c.at && (c.until === null || t < c.until));
    const m = mark.current;
    if (m) {
      place(m, setVec(tmp, CUT_POINT), cut ? 1.1 * grow(t, cut.at, 0.25) : 0);
      m.lookAt(camera.position);
    }
  });

  return (
    <group ref={root} visible={false}>
      <CapsulePiece kit={kit} group={cap} />
      <CapsulePiece kit={kit} group={ghost} />
      <CutMark kit={kit} group={mark} />
    </group>
  );
}

/** Send a photo: locked into a file that goes to a file store; a message carries the keys; your friend fetches it. */
function PhotoRun({ kit }: { kit: Kit }) {
  const { root, isOn } = useRun("photo");
  const store = useRef<Group>(null);
  const photo = useRef<Group>(null);
  const file = useRef<Group>(null);
  const msg = useRef<Group>(null);
  const photo2 = useRef<Group>(null);
  const P = PHOTO;

  useFrame(() => {
    if (!isOn()) return;
    const t = experiment.t;
    const S = EXP_SCALE;
    place(store.current, setVec(tmp, EXP_WORLD.fileStore), grow(t, 0, 0.5));
    const hover = above(TOPS.you, 0.2);

    place(photo.current, setVec(tmp, hover), S * grow(t, P.appear[0], 0.6) * shrink(t, P.lock[0], 0.45));
    photo.current?.rotation.set(0, Math.PI * 0.5 * smooth(ramp(t, P.lock[0], P.lock[0] + 0.45)), 0);

    if (t < P.upload[0]) setVec(tmp, hover);
    else if (t < P.upload[1]) along(toFileStore, t, P.upload[0], P.upload[1], tmp);
    else if (t < P.fetch[0]) setVec(tmp, TOPS.fileStore);
    else along(fileStoreToFriend, t, P.fetch[0], P.fetch[1], tmp);
    place(file.current, tmp, t < P.lock[0] + 0.35 ? 0 : S * grow(t, P.lock[0] + 0.35, 0.45) * shrink(t, P.open[0], 0.4));

    if (t < P.message[0]) setVec(tmp, TOPS.you);
    else if (t < P.message[1]) along(toServer, t, P.message[0], P.message[1], tmp);
    else along(toFriend, t, P.message[1], P.message[2], tmp);
    place(msg.current, tmp, t < P.message[0] - 0.4 ? 0 : S * grow(t, P.message[0] - 0.4, 0.4) * shrink(t, P.message[2] + 0.25, 0.35));

    place(photo2.current, setVec(tmp, OPENED_AT.photo[0]!), OPENED_SCALE * grow(t, P.open[0] + 0.3, P.open[1] - P.open[0] - 0.3));
  });

  return (
    <group ref={root} visible={false}>
      <FileStorePiece kit={kit} group={store} />
      <PhotoPiece kit={kit} group={photo} />
      <FilePiece kit={kit} group={file} />
      <CapsulePiece kit={kit} group={msg} />
      <PhotoPiece kit={kit} group={photo2} />
    </group>
  );
}

const keyRoutes = [toFriend, fromScannerTo(TOPS.member2), fromScannerTo(TOPS.member3)];
const toMember2 = fromScannerTo(TOPS.member2);

/** Send to a group: Sender Keys to each member once, then one locked copy that the server fans out. */
function GroupRun({ kit }: { kit: Kit }) {
  const { root, isOn } = useRun("group");
  const phones = useRef<(Group | null)[]>([]);
  const screen3 = useRef<Mesh>(null);
  const keys = useRef<(Group | null)[]>([]);
  const msg = useRef<Group>(null);
  const copies = useRef<(Group | null)[]>([]);
  const slips = useRef<(Group | null)[]>([]);
  const G = GROUP;

  useFrame(() => {
    if (!isOn()) return;
    const t = experiment.t;
    const S = EXP_SCALE;
    phones.current.forEach((g, i) => {
      place(g, setVec(tmp, EXP_WORLD.members[i]!), grow(t, G.appear[0] + i * 0.2, 0.6));
      g?.rotation.set(0, i === 0 ? 0.25 : -0.25, 0);
    });
    // Friend 3 is offline while the group message waits for them.
    if (screen3.current) {
      const asleep = t >= G.split[0] - 0.2 && t < G.member3Online;
      screen3.current.material = asleep ? kit.m.screenAsleep : kit.m.screen;
    }

    // One-time setup: each member gets your Sender Key, locked separately.
    keys.current.forEach((g, i) => {
      const d = G.keyDepart[i]!;
      const arrive = d + G.toServer + G.toMember;
      if (t < d) setVec(tmp, TOPS.you);
      else if (t < d + G.toServer) along(toServer, t, d, d + G.toServer, tmp);
      else along(keyRoutes[i]!, t, d + G.toServer, arrive, tmp);
      place(g, tmp, t < d - 0.3 ? 0 : 0.72 * S * grow(t, d - 0.3, 0.3) * shrink(t, arrive, 0.35));
    });

    // The message, locked once, to the server.
    if (t < G.message[0]) setVec(tmp, TOPS.you);
    else along(toServer, t, G.message[0], G.message[1], tmp);
    place(msg.current, tmp, t < G.message[0] - 0.3 || t >= G.split[1] ? 0 : S * grow(t, G.message[0] - 0.3, 0.3));

    // The server copies it: three copies leave the scanner. Friend 3's waits on the shelf until they are online.
    copies.current.forEach((g, i) => {
      const d = G.copyDepart[i]!;
      const spread = (i - 1) * 1.1 * smooth(ramp(t, G.split[0], G.split[1]));
      if (t < d) setVec(tmp, TOPS.scanner);
      else if (i === 0) along(toFriend, t, d, d + 1.6, tmp);
      else if (i === 1) along(toMember2, t, d, d + 1.6, tmp);
      else if (t < G.fromShelf[0]) along(toShelf, t, d, d + G.shelf, tmp);
      else along(shelfToMember3, t, G.fromShelf[0], G.fromShelf[1], tmp);
      off.set(0, 0, spread * (1 - smooth(ramp(t, d, d + 0.4))));
      tmp.add(off);
      place(g, tmp, t < G.split[0] ? 0 : S * (i === 1 ? 1 : grow(t, G.split[0], 0.3)) * shrink(t, G.open[0], HANDOFF));
    });

    // Each phone opens its own copy.
    slips.current.forEach((g, i) => place(g, setVec(tmp, OPENED_AT.group[i]!), OPENED_SCALE * grow(t, G.open[0] + HANDOFF, 0.4)));
  });

  return (
    <group ref={root} visible={false}>
      <MiniPhone kit={kit} group={(g) => void (phones.current[0] = g)} />
      <MiniPhone kit={kit} group={(g) => void (phones.current[1] = g)} screen={screen3} />
      {THREE.map((i) => (
        <CapsulePiece key={i} kit={kit} group={(g) => void (keys.current[i] = g)} withKey />
      ))}
      <CapsulePiece kit={kit} group={msg} />
      {THREE.map((i) => (
        <CapsulePiece key={i} kit={kit} group={(g) => void (copies.current[i] = g)} />
      ))}
      {THREE.map((i) => (
        <SlipPiece key={i} kit={kit} group={(g) => void (slips.current[i] = g)} />
      ))}
    </group>
  );
}

const toFriendLaptop = fromScannerTo(TOPS.friendLaptop);

/** Add a laptop: a separate copy for every other device, each locked with its own key. */
function LaptopRun({ kit }: { kit: Kit }) {
  const { root, isOn } = useRun("laptop");
  const yourLaptop = useRef<Group>(null);
  const friendLaptop = useRef<Group>(null);
  const copies = useRef<(Group | null)[]>([]);
  const slips = useRef<(Group | null)[]>([]);
  const L = LAPTOP;

  useFrame(() => {
    if (!isOn()) return;
    const t = experiment.t;
    const S = EXP_SCALE * 0.85;
    place(yourLaptop.current, setVec(tmp, EXP_WORLD.yourLaptop), grow(t, L.appear[0], 0.6));
    place(friendLaptop.current, setVec(tmp, EXP_WORLD.friendLaptop), grow(t, L.appear[0] + 0.2, 0.6));

    copies.current.forEach((g, i) => {
      const z = (i - 1) * 1.6;
      const d = L.depart[i]!;
      const atServer = d + L.toServer;
      const out = L.deliverDepart[i]!;
      const dur = i === 2 ? L.toYours : L.toFriend;
      if (t < d) {
        setVec(tmp, TOPS.you);
        tmp.z += z;
      } else if (t < atServer) {
        along(toServer, t, d, atServer, tmp);
        tmp.z += z * (1 - smooth(ramp(t, d, d + 0.4))) + z * 0.7 * smooth(ramp(t, atServer - 0.4, atServer));
      } else if (t < out) {
        setVec(tmp, TOPS.scanner);
        tmp.z += z * 0.7;
      } else {
        along(i === 0 ? toFriend : i === 1 ? toFriendLaptop : backToYourLaptop, t, out, out + dur, tmp);
        tmp.z += z * 0.7 * (1 - smooth(ramp(t, out, out + 0.4)));
      }
      place(g, tmp, S * grow(t, L.copyAppear[i]!, 0.3) * shrink(t, L.open[0], HANDOFF));
    });

    slips.current.forEach((g, i) => place(g, setVec(tmp, OPENED_AT.laptop[i]!), OPENED_SCALE * grow(t, L.open[0] + HANDOFF, 0.4)));
  });

  return (
    <group ref={root} visible={false}>
      <LaptopPiece kit={kit} group={yourLaptop} finish="yours" />
      <LaptopPiece kit={kit} group={friendLaptop} finish="friend" />
      {THREE.map((i) => (
        <CapsulePiece key={i} kit={kit} group={(g) => void (copies.current[i] = g)} />
      ))}
      {THREE.map((i) => (
        <SlipPiece key={i} kit={kit} group={(g) => void (slips.current[i] = g)} />
      ))}
    </group>
  );
}

/** Names in the experiments' shots: plain HTML labels (never buttons), shown only with their experiment. */
function ExperimentLabels() {
  const els = useRef<(HTMLElement | null)[]>([]);
  // The same test as experimentPose's portrait shot, so labels move with the camera.
  const portrait = useThree((s) => s.size.width / s.size.height < MOBILE_FRAMING.aspectBelow);
  useFrame(() => {
    EXPERIMENT_LABELS.forEach((l, i) => {
      const el = els.current[i];
      if (!el) return;
      const on = experiment.id === l.id && (!l.whileCut || !networkUp());
      const v = on ? "visible" : "hidden";
      if (el.style.visibility !== v) {
        el.style.visibility = v;
        el.style.opacity = on ? "1" : "0";
      }
    });
  });
  return (
    <>
      {EXPERIMENT_LABELS.map((l, i) => (
        <Html key={`${l.id}-${l.text}`} position={labelAt(l, portrait)} center zIndexRange={[6, 0]} portal={labelLayer as RefObject<HTMLElement>}>
          <span
            ref={(el) => void (els.current[i] = el)}
            aria-hidden="true"
            data-testid="exp-label"
            className="block rounded-pill bg-glass/95 px-3 py-1 text-sm font-semibold whitespace-nowrap text-ink shadow ring-1 ring-line transition-opacity duration-300"
            style={{ opacity: 0, visibility: "hidden" }}
          >
            {l.text}
          </span>
        </Html>
      ))}
    </>
  );
}
