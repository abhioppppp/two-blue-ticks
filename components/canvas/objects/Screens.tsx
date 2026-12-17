"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, Mesh, MeshStandardMaterial, SRGBColorSpace } from "three";
import { MILESTONES as M } from "@/config/journey";
import { meaning, neutral } from "@/config/tokens";
import { PHONE, WORLD } from "@/config/world";
import { canvasFonts } from "@/lib/fonts";
import { graphemes } from "@/lib/crypto/demo";
import { journey } from "@/lib/journey/runtime";
import { ramp, smooth, type Ticks } from "@/lib/state/machine";
import { useJourneyStore } from "@/stores/journey";
import { useMessageStore } from "@/stores/message";
import { flashbackWeight } from "../environment/Daylight";

const W = 512;
const H = 1024;
const SCREEN_W = PHONE.width - 2 * PHONE.wall;
const SCREEN_L = PHONE.length - 2 * PHONE.wall;

function makeCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, ctx: canvas.getContext("2d")!, tex };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function chatChrome(ctx: CanvasRenderingContext2D, bg: string) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#e6e8e9";
  ctx.fillRect(0, 0, W, 118);
  ctx.fillStyle = neutral.line;
  ctx.beginPath();
  ctx.arc(66, 62, 30, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, 114, 48, 170, 26, 13);
  ctx.fill();
  ctx.strokeStyle = neutral.line;
  ctx.lineWidth = 4;
  roundRect(ctx, 28, H - 96, W - 56, 64, 32);
  ctx.stroke();
}

/** Original tick marks, as in the interface (components/ui/icons.tsx), scaled for the screen. */
function drawTicks(ctx: CanvasRenderingContext2D, ticks: Ticks, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 1.9;
  if (ticks === "clock") {
    ctx.strokeStyle = neutral.tickGrey;
    ctx.beginPath();
    ctx.arc(8, 8, 5.6, 0, Math.PI * 2);
    ctx.moveTo(8, 4.8);
    ctx.lineTo(8, 8);
    ctx.lineTo(10.2, 9.4);
    ctx.stroke();
  } else if (ticks !== "none") {
    ctx.strokeStyle = ticks === "read" ? meaning.blue : neutral.tickGrey;
    ctx.beginPath();
    ctx.moveTo(2.2, 8.6);
    ctx.lineTo(5.4, 11.6);
    ctx.lineTo(12.6, 3.6);
    if (ticks !== "sent") {
      ctx.moveTo(7.6, 11.2);
      ctx.lineTo(8.2, 11.6);
      ctx.lineTo(15.4, 3.6);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawYours(ctx: CanvasRenderingContext2D, text: string | null, ticks: Ticks) {
  chatChrome(ctx, "#fbfaf7");
  if (ticks === "none" || !text) return;
  // Your sent message: readable text, so amber with dark ink.
  ctx.font = `600 30px ${canvasFonts.text}`;
  const maxW = W - 150;
  const lines: string[] = [];
  let line = "";
  for (const g of graphemes(text)) {
    if (ctx.measureText(line + g).width > maxW) {
      lines.push(line);
      line = g;
      if (lines.length === 2) break;
    } else line += g;
  }
  if (lines.length < 2 && line) lines.push(line);
  else if (lines.length === 2 && line && lines.join("").length < text.length) lines[1] = `${lines[1]!.slice(0, -1)}…`;
  const bw = Math.min(W - 60, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 110);
  const bh = 40 + lines.length * 40 + 8;
  const bx = W - 30 - bw;
  const by = 160;
  ctx.fillStyle = meaning.amber;
  roundRect(ctx, bx, by, bw, bh, 26);
  ctx.fill();
  ctx.fillStyle = meaning.amberInk;
  ctx.textBaseline = "top";
  lines.forEach((l, i) => ctx.fillText(l, bx + 24, by + 22 + i * 40));
  drawTicks(ctx, ticks, bx + bw - 64, by + bh - 50, 2.6);
}

function drawFriend(ctx: CanvasRenderingContext2D, online: boolean, notified: boolean) {
  if (!online) {
    // Asleep: a dimmed (not dark) screen.
    ctx.fillStyle = "#d4d8dc";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#c3c8cd";
    roundRect(ctx, W / 2 - 60, 200, 120, 26, 13);
    ctx.fill();
    return;
  }
  chatChrome(ctx, "#fbfaf7");
  if (notified) {
    // The notification says only that something arrived: the words are still locked.
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(74,79,85,0.25)";
    ctx.shadowBlur = 18;
    roundRect(ctx, 28, 150, W - 56, 120, 22);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = neutral.line;
    ctx.beginPath();
    ctx.arc(84, 210, 26, 0, Math.PI * 2);
    ctx.fill();
    roundRect(ctx, 130, 184, 200, 20, 10);
    ctx.fill();
    roundRect(ctx, 130, 220, 280, 20, 10);
    ctx.fill();
  }
}

function useScreen() {
  const s = useMemo(() => makeCanvas(), []);
  useEffect(() => () => s.tex.dispose(), [s]);
  return s;
}

/**
 * The two phone screens: canvas textures drawn only when what they show changes, never every frame. Your screen
 * shows the sent bubble with the ticks your phone knows about; your friend's wakes when they come online. The glass
 * turns see-through when the camera looks inside (scene 1 on your phone, scene 8 on your friend's).
 */
export function Screens() {
  const yours = useScreen();
  const friend = useScreen();
  const yourMesh = useRef<Mesh>(null);
  const friendMesh = useRef<Mesh>(null);
  const friendKey = useRef("");

  useEffect(() => {
    const redraw = () => {
      const { ticks } = useJourneyStore.getState().snap;
      drawYours(yours.ctx, useMessageStore.getState().sentText, ticks);
      yours.tex.needsUpdate = true;
    };
    redraw();
    const a = useJourneyStore.subscribe((s, p) => s.snap.ticks !== p.snap.ticks && redraw());
    const b = useMessageStore.subscribe((s, p) => s.sentText !== p.sentText && redraw());
    void document.fonts?.ready.then(() => {
      redraw();
      friendKey.current = "";
    });
    return () => {
      a();
      b();
    };
  }, [yours]);

  useFrame(() => {
    const j = journey.j;
    const override = useMessageStore.getState().override;
    const online = override === true || j >= M.friendOnline;
    const notified = override !== true && j >= M.notifyArrive && j < M.readOpen;
    const key = `${online}|${notified}`;
    if (key !== friendKey.current) {
      friendKey.current = key;
      drawFriend(friend.ctx, online, notified);
      friend.tex.needsUpdate = true;
    }
    const ym = yourMesh.current?.material as MeshStandardMaterial | undefined;
    if (ym) ym.opacity = 1 - 0.78 * flashbackWeight(j);
    const fm = friendMesh.current?.material as MeshStandardMaterial | undefined;
    if (fm) fm.opacity = 1 - 0.8 * smooth(ramp(j, M.glassFade - 0.15, M.glassFade)) * (1 - smooth(ramp(j, M.readOpen - 0.1, M.readOpen)));
  });

  const y = PHONE.thickness + 0.003;
  return (
    <>
      <mesh ref={yourMesh} position={[WORLD.yourPhone[0], y, WORLD.yourPhone[2]]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[SCREEN_W, SCREEN_L]} />
        <meshStandardMaterial map={yours.tex} roughness={0.35} transparent />
      </mesh>
      <mesh ref={friendMesh} position={[WORLD.friendPhone[0], y, WORLD.friendPhone[2]]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[SCREEN_W, SCREEN_L]} />
        <meshStandardMaterial map={friend.tex} roughness={0.35} transparent />
      </mesh>
    </>
  );
}
