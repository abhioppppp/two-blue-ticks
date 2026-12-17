"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace } from "three";
import { MILESTONES as M } from "@/config/journey";
import { WORLD } from "@/config/world";
import { journey } from "@/lib/journey/runtime";
import { friendOnlineAt, ramp, smooth } from "@/lib/state/machine";
import { drawFriend, drawYours, SCREEN_PX } from "@/lib/three/screenArt";
import { experiment } from "@/lib/experiments/runtime";
import { useExperimentStore } from "@/stores/experiment";
import { useJourneyStore } from "@/stores/journey";
import { useMessageStore } from "@/stores/message";
import { Phone } from "./Phone";

export function makeScreenCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = SCREEN_PX.w;
  canvas.height = SCREEN_PX.h;
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return { canvas, ctx: canvas.getContext("2d")!, tex };
}

function useScreen() {
  const s = useMemo(() => makeScreenCanvas(), []);
  useEffect(() => () => s.tex.dispose(), [s]);
  return s;
}

/**
 * The two phones on the table. Their screens are canvas textures drawn only when what they show changes, never every
 * frame: yours shows the sent bubble with the ticks your phone knows about; your friend's wakes when they come online.
 * Your friend's glass fades in scene 8 so the camera can look inside.
 */
export function Phones() {
  const yours = useScreen();
  const friend = useScreen();
  const friendGlass = useRef(1);
  const friendKey = useRef("");

  useEffect(() => {
    // During an experiment your phone shows an empty chat: its own message is not the subject, and the journey's
    // blue ticks would disagree with the experiment's status card.
    const redraw = () => {
      const { ticks } = useJourneyStore.getState().snap;
      const quiet = useExperimentStore.getState().active !== null;
      drawYours(yours.ctx, quiet ? null : useMessageStore.getState().sentText, ticks);
      yours.tex.needsUpdate = true;
    };
    redraw();
    const a = useJourneyStore.subscribe((s, p) => s.snap.ticks !== p.snap.ticks && redraw());
    const b = useMessageStore.subscribe((s, p) => s.sentText !== p.sentText && redraw());
    const c = useExperimentStore.subscribe((s, p) => s.active !== p.active && redraw());
    void document.fonts?.ready.then(() => {
      redraw();
      friendKey.current = "";
    });
    return () => {
      a();
      b();
      c();
    };
  }, [yours]);

  useFrame(() => {
    const j = journey.j;
    const override = useMessageStore.getState().override;
    const online = friendOnlineAt(j, override);
    const notified = override !== true && j >= M.notifyArrive && j < M.readOpen;
    // Scene 9: the chat opens and shows your words (readable now, so amber).
    const m = useMessageStore.getState();
    // Only what the real decryption gave back (or the labelled sample); a rejected capsule shows nothing.
    const decrypted = m.openStatus === "opened" || m.openStatus === "sample" ? m.opened : null;
    const quiet = experiment.id !== null;
    const received = j >= M.readOpen && !quiet ? decrypted : null;
    const key = `${online}|${notified}|${received ?? ""}`;
    if (key !== friendKey.current) {
      friendKey.current = key;
      drawFriend(friend.ctx, online, notified, received);
      friend.tex.needsUpdate = true;
    }
    friendGlass.current = 1 - 0.8 * smooth(ramp(j, M.glassFade - 0.15, M.glassFade)) * (1 - smooth(ramp(j, M.readOpen - 0.1, M.readOpen)));
  });

  return (
    // Small parts may be skipped in wide shots on lower quality (lib/three/shadowDetail.ts).
    <group userData={{ detail: true }}>
      <Phone at={WORLD.yourPhone} finish="yours" screen={yours.tex} />
      <Phone at={WORLD.friendPhone} finish="friend" screen={friend.tex} glass={friendGlass} />
    </group>
  );
}
