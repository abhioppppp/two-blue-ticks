"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, Group, Mesh, MeshPhysicalMaterial, SRGBColorSpace, Vector3 } from "three";
import { MILESTONES as M } from "@/config/journey";
import { meaning, neutral } from "@/config/tokens";
import { ANCHORS } from "@/config/world";
import { effectiveMessage } from "@/lib/crypto/demo";
import { canvasFonts } from "@/lib/fonts";
import { journey } from "@/lib/journey/runtime";
import { ramp, smooth } from "@/lib/state/machine";
import { drawSlip, layoutSlip, type SlipLayout } from "@/lib/three/slipText";
import { messagePosition } from "@/lib/world/path";
import { useMessageStore } from "@/stores/message";
import { objectState } from "../objectState";

const SLIP = { w: 2.3, h: 0.04, d: 1.25 };
const CAP = { r: 0.42, half: 0.62 };

/** 0 = capsule closed, 1 = open. Closes in scene 3, opens again in scene 8. */
function openness(j: number): number {
  if (j < M.openStart) return 1 - smooth(ramp(j, M.closeStart, M.seal));
  return smooth(ramp(j, M.openStart, M.decrypted));
}

/** How visible the capsule is (scale): appears around the slip in scene 3, falls away after scene 8. */
function capsulePresence(j: number): number {
  return smooth(ramp(j, 3.0, 3.12)) * (1 - smooth(ramp(j, M.decrypted + 0.1, M.decrypted + 0.35)));
}

/** Fraction of the slip's characters shown as ciphertext. */
function scrambleAt(j: number): number {
  if (j < M.openStart) return smooth(ramp(j, M.scrambleStart, M.seal));
  return 1 - smooth(ramp(j, M.openStart + 0.05, M.decrypted));
}

/** The slip rolls up to fit the capsule, and unrolls after. */
function slipRoll(j: number): number {
  if (j < M.openStart) return smooth(ramp(j, M.closeStart, M.closeStart + 0.25));
  return 1 - smooth(ramp(j, M.openStart, M.decrypted));
}

/**
 * The message: an amber slip (readable) that is sealed into a violet capsule (encrypted) in scene 3 and comes out
 * again in scene 8, plus the message key and the transport tunnel. Everything is evaluated from journey progress
 * each frame, so it is identical when scrolling backwards or after a jump. Phase 1 stand-in shapes (§13).
 */
export function Message() {
  const slip = useRef<Group>(null);
  const capsule = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const key = useRef<Group>(null);
  const shell = useRef<Mesh>(null);
  const pos = useMemo(() => new Vector3(), []);
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 556;
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return { canvas, ctx: canvas.getContext("2d")!, t };
  }, []);
  const drawn = useRef({ text: "", cipher: "", k: -1, layout: null as SlipLayout | null, fontsReady: 0 });

  useEffect(() => {
    void document.fonts?.ready.then(() => {
      drawn.current.layout = null;
      drawn.current.k = -1;
      drawn.current.fontsReady++;
    });
    return () => tex.t.dispose();
  }, [tex]);

  useFrame(() => {
    const j = journey.j;
    const m = useMessageStore.getState();
    messagePosition(j, m.override, pos);

    // Slip texture: redraw only when the text or the number of scrambled characters changes.
    const text = j < M.send ? effectiveMessage(m.draft) : (m.sentText ?? effectiveMessage(m.draft));
    const d = drawn.current;
    if (d.text !== text || !d.layout) {
      d.layout = layoutSlip(tex.ctx, text, canvasFonts.text);
      d.text = text;
      d.k = -1;
    }
    const cipher = m.cipherB64 ?? "";
    const k = Math.round(scrambleAt(j) * d.layout.glyphs.length);
    if (k !== d.k || cipher !== d.cipher) {
      drawSlip(tex.ctx, d.layout, canvasFonts.text, canvasFonts.mono, cipher, k);
      tex.t.needsUpdate = true;
      d.k = k;
      d.cipher = cipher;
    }

    const o = openness(j);
    const presence = capsulePresence(j);
    const sealedAway = j >= M.seal && j < M.openStart;
    const slipVisible = !sealedAway && !(j >= M.seal - 0.02 && j < M.openStart);
    const s = slip.current;
    if (s) {
      s.visible = slipVisible;
      s.position.copy(pos);
      const roll = slipRoll(j);
      s.scale.set(1 - 0.35 * roll, 1, 1 - 0.62 * roll);
    }

    // Capsule: sits at the message position, held at the friend's phone while the slip rises out.
    const c = capsule.current;
    if (c) {
      c.visible = presence > 0.001;
      if (j < M.depart) c.position.set(pos.x, Math.max(pos.y, ANCHORS.capsuleHome[1]), pos.z);
      else if (j >= M.openStart) c.position.set(...ANCHORS.friendHome);
      else c.position.copy(pos);
      c.scale.setScalar(Math.max(0.001, presence));
      const gap = o * 1.05;
      if (left.current) {
        left.current.position.x = -gap;
        left.current.rotation.z = o * 0.35;
      }
      if (right.current) {
        right.current.position.x = gap;
        right.current.rotation.z = -o * 0.35;
      }
    }

    // Message key: drops into the latch, sinks in as the capsule seals; turns again in scene 8.
    const kg = key.current;
    if (kg) {
      const inS3 = j >= M.keyDrop - 0.05 && j < M.seal;
      const inS8 = j >= M.secretComplete && j < M.decrypted;
      kg.visible = inS3 || inS8;
      const base = c ? c.position : pos;
      if (inS3) {
        const drop = smooth(ramp(j, M.keyDrop, M.closeStart));
        kg.position.set(base.x, base.y + 2.4 - drop * 1.75, base.z);
        kg.rotation.set(0, 0, 0);
        kg.scale.setScalar(1 - smooth(ramp(j, M.seal - 0.12, M.seal)));
      } else if (inS8) {
        kg.position.set(base.x, base.y + 0.65, base.z);
        kg.rotation.set(0, smooth(ramp(j, M.keyTurn, M.openStart)) * Math.PI * 0.5, 0);
        kg.scale.setScalar(smooth(ramp(j, M.secretComplete, M.keyTurn)) * (1 - smooth(ramp(j, M.openStart, M.decrypted))));
      }
    }

    // Transport tunnel: a clear outer shell that only the server can open.
    const sh = shell.current;
    if (sh) {
      const t = smooth(ramp(j, M.tunnelClose - 0.12, M.tunnelClose)) * (1 - smooth(ramp(j, M.arriveServer, M.tunnelOpen)));
      sh.visible = t > 0.001;
      sh.position.copy(pos);
      sh.scale.set(1.9 * t, 1.05 * t, 1.05 * t);
      const mat = sh.material as MeshPhysicalMaterial;
      mat.opacity = 0.32 * t;
    }

    objectState.carrier = j < M.seal || j >= M.decrypted ? "slip" : "capsule";
    objectState.slipVisible = slipVisible;
    objectState.capsuleVisible = presence > 0.001;
    objectState.capsuleOpen = o;
    objectState.x = pos.x;
    objectState.y = pos.y;
    objectState.z = pos.z;
  });

  const halfCapsule = (side: 1 | -1) => (
    <>
      <mesh position={[side * CAP.half * 0.5, 0, 0]} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[CAP.r, CAP.r, CAP.half, 28, 1]} />
        <meshPhysicalMaterial color={meaning.violet} roughness={0.28} clearcoat={0.8} clearcoatRoughness={0.2} />
      </mesh>
      <mesh position={[side * CAP.half, 0, 0]} rotation-z={(side * -Math.PI) / 2} castShadow>
        <sphereGeometry args={[CAP.r, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color={meaning.violet} roughness={0.28} clearcoat={0.8} clearcoatRoughness={0.2} />
      </mesh>
    </>
  );

  return (
    <>
      <group ref={slip}>
        <mesh castShadow>
          <boxGeometry args={[SLIP.w, SLIP.h, SLIP.d]} />
          <meshPhysicalMaterial color={meaning.amber} roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.25} />
        </mesh>
        <mesh position-y={SLIP.h / 2 + 0.002} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[SLIP.w, SLIP.d]} />
          <meshStandardMaterial map={tex.t} roughness={0.4} />
        </mesh>
      </group>
      <group ref={capsule} visible={false}>
        <group ref={left}>{halfCapsule(-1)}</group>
        <group ref={right}>{halfCapsule(1)}</group>
      </group>
      <group ref={key} visible={false}>
        <mesh position-y={0.32} rotation-x={Math.PI / 2} castShadow>
          <torusGeometry args={[0.16, 0.05, 10, 24]} />
          <meshStandardMaterial color={neutral.graphite} roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh castShadow>
          <boxGeometry args={[0.07, 0.42, 0.07]} />
          <meshStandardMaterial color={neutral.graphite} roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0.07, -0.13, 0]} castShadow>
          <boxGeometry args={[0.1, 0.06, 0.06]} />
          <meshStandardMaterial color={neutral.graphite} roughness={0.5} metalness={0.2} />
        </mesh>
      </group>
      <mesh ref={shell} visible={false}>
        <sphereGeometry args={[0.95, 32, 18]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.1} transparent opacity={0.3} depthWrite={false} clearcoat={1} />
      </mesh>
    </>
  );
}
