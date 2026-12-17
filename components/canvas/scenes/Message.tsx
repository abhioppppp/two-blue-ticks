"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace, Vector3 } from "three";
import { MILESTONES as M } from "@/config/journey";
import { meaning } from "@/config/tokens";
import { ANCHORS } from "@/config/world";
import { effectiveMessage } from "@/lib/crypto/demo";
import { canvasFonts } from "@/lib/fonts";
import { experiment } from "@/lib/experiments/runtime";
import { journey } from "@/lib/journey/runtime";
import { ramp, smooth, type OnlineOverride } from "@/lib/state/machine";
import { createSlipGeometry, SLIP_SIZE } from "@/lib/three/slipGeometry";
import { drawSlip, layoutSlip, type SlipLayout } from "@/lib/three/slipText";
import { messagePosition } from "@/lib/world/path";
import { useMessageStore } from "@/stores/message";
import { CAPSULE, CapsuleModel } from "../objects/Capsule";
import { MessageKeyModel } from "../objects/MessageKey";
import { TunnelShellModel, useShellMaterial } from "../objects/TunnelShell";
import { objectState } from "../objectState";

/** Half-gap between the open halves, and how far they tilt. */
const OPEN_GAP = 1.2;
const OPEN_TILT = 0.35;
/** Height of the keyhole above the capsule's centre (radius, latch band, plate). */
const KEYHOLE_Y = CAPSULE.radius + 0.032 + 0.02;
/** How deep the key's tip goes into the keyhole. */
const KEY_DEPTH = 0.12;

/** 0 = capsule closed, 1 = open. Closes in scene 3 (after the slip is rolled), opens again in scene 8. */
function openness(j: number): number {
  if (j < M.openStart) return 1 - smooth(ramp(j, M.closeStart, M.seal));
  return smooth(ramp(j, M.openStart, M.decrypted));
}

/** Scene 3: the open halves fly in from either side; 1 = still far out, 0 = in place. */
function arrival(j: number): number {
  return 1 - smooth(ramp(j, M.halvesIn, M.halvesIn + 0.16));
}

/** How present the capsule is (scale): only its scene 8 exit uses this; scene 3 flies the halves in instead. */
function capsulePresence(j: number): number {
  return 1 - smooth(ramp(j, M.decrypted + 0.22, M.decrypted + 0.42));
}

/** Scene 8: once open, the empty halves fall away to either side, onto the glass, before they go. */
function fallAway(j: number): number {
  return smooth(ramp(j, M.decrypted - 0.05, M.decrypted + 0.2));
}

/** Where the message key's sweep is across the slip, 0 (left edge) to 1 (right edge). Scene 8 runs it backwards. */
function sweepAt(j: number): number {
  if (j < M.openStart) return smooth(ramp(j, M.scrambleStart, M.scrambleEnd));
  return 1 - smooth(ramp(j, M.openStart + 0.05, M.decrypted));
}

/** The slip rolls up to fit the capsule, and unrolls after. */
function slipRoll(j: number): number {
  if (j < M.openStart) return smooth(ramp(j, M.rollStart, M.closeStart + 0.06));
  return 1 - smooth(ramp(j, M.openStart, M.decrypted));
}

/** A soft rounded-corner mask for the slip (white = paper). */
function cornerMask(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 139;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(0.5, 0.5, c.width - 1, c.height - 1, 14);
  ctx.fill();
  return new CanvasTexture(c);
}

const keyTip = new Vector3();
const scrollCenter = new Vector3();

/** Seconds the capsule takes to glide to its new place when the online switch changes (no jumps). */
const SWITCH_GLIDE = 0.7;

/**
 * The message: an amber slip (readable) that becomes ciphertext under the message key, rolls up and is sealed into
 * the violet capsule (encrypted) in scene 3, then comes out again in scene 8; the key, the delivery label and the
 * transport tunnel. Every pose is a function of journey progress, so it is identical when scrolling backwards or after
 * a jump.
 */
export function Message() {
  const slip = useRef<Group>(null);
  const capsule = useRef<Group>(null);
  const settle = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const label = useRef<Group>(null);
  const key = useRef<Group>(null);
  const shell = useRef<Group>(null);
  const shellL = useRef<Group>(null);
  const shellR = useRef<Group>(null);
  const shellGlass = useShellMaterial();
  const pos = useMemo(() => new Vector3(), []);
  const sheet = useMemo(() => createSlipGeometry(), []);
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 556;
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    return { canvas, ctx: canvas.getContext("2d")!, t };
  }, []);
  const mats = useMemo(() => {
    const mask = cornerMask();
    return {
      mask,
      top: new MeshPhysicalMaterial({ map: tex.t, alphaMap: mask, alphaTest: 0.5, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.22 }),
      back: new MeshPhysicalMaterial({ color: meaning.amber, alphaMap: mask, alphaTest: 0.5, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.22 }),
    };
  }, [tex]);
  const drawn = useRef({ text: "", cipher: "", k: -1, layout: null as SlipLayout | null });
  const glide = useRef({ override: undefined as OnlineOverride | undefined, from: new Vector3(), last: new Vector3(), start: -1 });

  useEffect(() => {
    void document.fonts?.ready.then(() => {
      drawn.current.layout = null;
      drawn.current.k = -1;
    });
    return () => {
      tex.t.dispose();
      mats.mask.dispose();
      mats.top.dispose();
      mats.back.dispose();
      sheet.top.dispose();
      sheet.back.dispose();
      shellGlass.dispose();
    };
  }, [tex, mats, sheet, shellGlass]);

  useFrame(({ clock }) => {
    const j = journey.j;
    const m = useMessageStore.getState();
    messagePosition(j, m.override, pos);
    // The online switch can change where the capsule should be: glide there from where it was.
    const g = glide.current;
    if (g.override !== m.override) {
      if (g.override !== undefined) {
        g.from.copy(g.last);
        g.start = clock.elapsedTime;
      }
      g.override = m.override;
    }
    if (g.start >= 0) {
      const t = (clock.elapsedTime - g.start) / SWITCH_GLIDE;
      if (t >= 1) g.start = -1;
      else pos.lerpVectors(g.from, pos, smooth(t));
    }
    g.last.copy(pos);

    // Slip texture: redraw only when the text or the number of scrambled characters changes. The scramble follows
    // the key's sweep, left to right.
    const text = j < M.send ? effectiveMessage(m.draft) : (m.sentText ?? effectiveMessage(m.draft));
    const d = drawn.current;
    if (d.text !== text || !d.layout) {
      d.layout = layoutSlip(tex.ctx, text, canvasFonts.text);
      d.text = text;
      d.k = -1;
    }
    const cipher = m.cipherB64 ?? "";
    const sweep = sweepAt(j);
    let k = 0;
    while (k < d.layout.sweepAt.length && d.layout.sweepAt[k]! < sweep * 1.04 - 0.02) k++;
    if (k !== d.k || cipher !== d.cipher) {
      drawSlip(tex.ctx, d.layout, canvasFonts.text, canvasFonts.mono, cipher, k, d.layout.sweep);
      tex.t.needsUpdate = true;
      d.k = k;
      d.cipher = cipher;
    }

    // Slip: flat on the screen, then rolled into a scroll whose axis lands on the message position.
    const o = openness(j);
    const roll = slipRoll(j);
    sheet.set(roll, scrollCenter);
    // During an experiment its own pieces are the subject; the journey's slip (resting on your friend's phone) steps aside.
    const slipVisible = !(j >= M.seal - 0.02 && j < M.openStart) && experiment.id === null;
    const s = slip.current;
    if (s) {
      s.visible = slipVisible;
      s.position.copy(pos).addScaledVector(scrollCenter, -roll);
    }

    // Capsule: the open halves fly in, close around the scroll with a settle, and sit on the message position.
    const c = capsule.current;
    const presence = capsulePresence(j);
    const visible = j >= M.halvesIn && presence > 0.001;
    if (c) {
      c.visible = visible;
      if (j < M.depart) c.position.set(pos.x, Math.max(pos.y, ANCHORS.capsuleHome[1]), pos.z);
      else if (j >= M.openStart) c.position.set(...ANCHORS.friendHome);
      else c.position.copy(pos);
      c.scale.setScalar(Math.max(0.001, presence));
      const a = j < M.openStart ? arrival(j) : 0;
      const f = j >= M.openStart ? fallAway(j) : 0;
      const gap = o * OPEN_GAP + a * 2.4 + f * 0.5;
      const tilt = o * o * OPEN_TILT + f * 0.9;
      const lift = a * 0.7 + o * 0.12 - f * 0.42;
      if (left.current) {
        left.current.position.set(-gap, lift, 0);
        left.current.rotation.z = tilt;
      }
      if (right.current) {
        right.current.position.set(gap, lift, 0);
        right.current.rotation.z = -tilt;
      }
    }
    // Weight: a small drop and squash as the halves meet.
    const st = settle.current;
    if (st) {
      const b = Math.sin(Math.PI * ramp(j, M.seal, M.seal + 0.06));
      st.position.y = -0.035 * b;
      st.scale.set(1 + 0.02 * b, 1 - 0.03 * b, 1 + 0.02 * b);
    }

    // Delivery label: goes on once sealed; lights up while the server's scanner reads it.
    const lb = label.current;
    if (lb) {
      const on = smooth(ramp(j, M.labelOn, M.labelOn + 0.06));
      lb.visible = on > 0.001 && j < M.openStart;
      lb.scale.setScalar(Math.max(0.001, on));
      const glow = Math.sin(Math.PI * ramp(j, M.scanStart, M.scanEnd));
      const paper = (lb.children[0] as Mesh).material as MeshStandardMaterial;
      paper.emissiveIntensity = 0.55 * glow;
    }

    // Message key. Scene 3: out of the secret, sweep over the slip, up to the latch, in, turn, gone. Scene 8: in and
    // turn on your friend's phone.
    const kg = key.current;
    const base = c ? c.position : pos;
    if (kg) {
      const inS3 = j >= M.keyDrop - 0.08 && j < M.keyGone;
      const inS8 = j >= M.secretComplete && j < M.decrypted;
      kg.visible = inS3 || inS8;
      if (inS3) {
        const slipY = ANCHORS.slipHome[1];
        const lockY = base.y + KEYHOLE_Y - KEY_DEPTH;
        // Tip positions along the way.
        const emerge = smooth(ramp(j, M.keyDrop - 0.08, M.scrambleStart));
        const rise = smooth(ramp(j, M.scrambleEnd, M.rollStart + 0.1));
        const insert = smooth(ramp(j, M.seal, M.keyLock));
        const turn = smooth(ramp(j, M.keyLock, M.keyLock + 0.06));
        const gone = smooth(ramp(j, M.keyLock + 0.08, M.keyGone));
        const sx = ANCHORS.slipHome[0] + (sweep - 0.5) * SLIP_SIZE.w;
        if (j < M.scrambleStart) {
          const [ax, ay, az] = ANCHORS.secretYours;
          keyTip.set(ax + (sx - ax) * emerge, ay + (slipY + 0.08 - ay) * emerge, az + (ANCHORS.slipHome[2] - az) * emerge);
        } else if (j < M.scrambleEnd) {
          keyTip.set(sx, slipY + 0.08, ANCHORS.slipHome[2]);
        } else {
          const hover = lockY + 0.45;
          keyTip.set(sx + (base.x - sx) * rise, slipY + 0.08 + (hover - slipY - 0.08) * rise, ANCHORS.slipHome[2] + (base.z - ANCHORS.slipHome[2]) * rise);
          keyTip.y -= (hover - lockY) * insert;
          keyTip.y += 0.25 * gone;
        }
        kg.position.copy(keyTip);
        kg.rotation.set(j < M.scrambleEnd ? -0.35 : -0.35 * (1 - rise), turn * Math.PI * 0.5, 0);
        kg.scale.setScalar(Math.max(0.001, emerge * (1 - gone)));
      } else if (inS8) {
        // The same key comes out of your friend's completed secret and goes into the latch.
        const lockY = base.y + KEYHOLE_Y - KEY_DEPTH;
        const insert = smooth(ramp(j, M.secretComplete, M.keyTurn));
        const [sx8, sy8, sz8] = ANCHORS.secretFriend;
        kg.position.set(sx8 + (base.x - sx8) * insert, sy8 + (lockY - sy8) * insert + Math.sin(Math.PI * insert) * 0.5, sz8 + (base.z - sz8) * insert);
        kg.rotation.set(0, smooth(ramp(j, M.keyTurn, M.openStart)) * Math.PI * 0.5, 0);
        kg.scale.setScalar(Math.max(0.001, smooth(ramp(j, M.secretComplete, M.keyTurn - 0.04)) * (1 - smooth(ramp(j, M.openStart, M.decrypted)))));
      }
    }

    // Transport tunnel: a clear outer shell closes round the capsule as it leaves; only the server opens it.
    const sh = shell.current;
    if (sh) {
      const close = smooth(ramp(j, M.tunnelClose - 0.12, M.tunnelClose));
      const open = smooth(ramp(j, M.arriveServer, M.tunnelOpen));
      sh.visible = close > 0.001 && open < 0.999;
      sh.position.copy(pos);
      const spread = (1 - close) * 1.6 + open * 1.3;
      if (shellL.current) shellL.current.position.x = -spread;
      if (shellR.current) shellR.current.position.x = spread;
      shellGlass.opacity = 0.3 * close * (1 - open);
    }

    objectState.carrier = j < M.seal || j >= M.decrypted ? "slip" : "capsule";
    objectState.slipVisible = slipVisible;
    objectState.capsuleVisible = visible;
    objectState.capsuleOpen = o;
    objectState.x = pos.x;
    objectState.y = pos.y;
    objectState.z = pos.z;
  });

  return (
    <>
      <group ref={slip}>
        <mesh geometry={sheet.top} material={mats.top} castShadow receiveShadow />
        <mesh geometry={sheet.back} material={mats.back} castShadow />
      </group>
      <group ref={capsule} visible={false}>
        <group ref={settle}>
          <CapsuleModel left={left} right={right} label={label} />
        </group>
      </group>
      <MessageKeyModel group={key} />
      <group ref={shell} visible={false}>
        <TunnelShellModel left={shellL} right={shellR} glass={shellGlass} />
      </group>
    </>
  );
}
