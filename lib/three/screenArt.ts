import { meaning, neutral } from "@/config/tokens";
import { SCREEN_TEXT } from "@/content/ui";
import { graphemes } from "@/lib/crypto/demo";
import { canvasFonts } from "@/lib/fonts";
import type { Ticks } from "@/lib/state/machine";

/**
 * What the two phone screens show, drawn into 2D canvases (DECISIONS.md D-27): an original chat interface, never
 * WhatsApp's (no brand green, no wallpaper, our own tick marks). Drawn only when what they show changes, never every
 * frame. Drawing uses a 512 × 1088 layout scaled onto the real canvas, which matches the display's aspect exactly.
 */
export const SCREEN_PX = { w: 768, h: 1632 } as const;
const W = 512;
const H = 1088;
const S = SCREEN_PX.w / W;

const C = {
  bg: "#f8f7f3",
  bar: "#efeeea",
  faint: "#b9bec3",
  hair: "#e2e3e0",
  avatarYours: neutral.clay,
  avatarFriend: neutral.card,
} as const;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function begin(ctx: CanvasRenderingContext2D) {
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.textBaseline = "alphabetic";
  ctx.shadowBlur = 0;
}

/** Status bar: time on the left, signal and battery on the right; the middle stays clear for the camera hole. */
function statusBar(ctx: CanvasRenderingContext2D, ink: string) {
  ctx.fillStyle = ink;
  ctx.font = `600 21px ${canvasFonts.text}`;
  ctx.fillText(SCREEN_TEXT.time, 40, 44);
  for (let i = 0; i < 4; i++) {
    roundRect(ctx, 384 + i * 9, 40 - (6 + i * 4), 6, 6 + i * 4, 1.5);
    ctx.fill();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  roundRect(ctx, 428, 26, 34, 16, 4.5);
  ctx.stroke();
  roundRect(ctx, 431, 29, 22, 10, 2.5);
  ctx.fill();
  roundRect(ctx, 464, 31, 3, 6, 1.5);
  ctx.fill();
}

function chatChrome(ctx: CanvasRenderingContext2D, title: string, avatar: string) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.bar;
  ctx.fillRect(0, 0, W, 150);
  ctx.fillStyle = C.hair;
  ctx.fillRect(0, 150, W, 2);
  statusBar(ctx, neutral.ink);
  // Back chevron, avatar and the chat's name.
  ctx.strokeStyle = neutral.ink;
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(44, 92);
  ctx.lineTo(32, 106);
  ctx.lineTo(44, 120);
  ctx.stroke();
  ctx.fillStyle = avatar;
  ctx.beginPath();
  ctx.arc(92, 106, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = neutral.ink;
  ctx.font = `600 25px ${canvasFonts.text}`;
  ctx.fillText(title, 132, 115);
  // Composer: a pill with a placeholder and a round send button.
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, 24, H - 118, W - 112, 62, 31);
  ctx.fill();
  ctx.strokeStyle = C.hair;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = C.faint;
  ctx.font = `400 23px ${canvasFonts.text}`;
  ctx.fillText(SCREEN_TEXT.input, 52, H - 79);
  ctx.fillStyle = neutral.graphite;
  ctx.beginPath();
  ctx.arc(W - 55, H - 87, 31, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(W - 55, H - 74);
  ctx.lineTo(W - 55, H - 100);
  ctx.moveTo(W - 66, H - 89);
  ctx.lineTo(W - 55, H - 100);
  ctx.lineTo(W - 44, H - 89);
  ctx.stroke();
  // Home indicator.
  ctx.fillStyle = "#c9cdd0";
  roundRect(ctx, W / 2 - 70, H - 26, 140, 7, 3.5);
  ctx.fill();
}

/** Original tick marks, as in the interface (components/ui/icons.tsx), scaled for the screen. */
export function drawTicks(ctx: CanvasRenderingContext2D, ticks: Ticks, x: number, y: number, s: number) {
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

/** Wraps the message into at most two lines that fit `maxW`, with an ellipsis if it runs over. */
function bubbleLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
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
  return lines;
}

/** A message bubble: readable text, so amber with dark ink. Sent bubbles sit right with ticks; received ones left. */
function bubble(ctx: CanvasRenderingContext2D, text: string, side: "sent" | "received", ticks: Ticks | null) {
  ctx.font = `600 29px ${canvasFonts.text}`;
  const lines = bubbleLines(ctx, text, W - 170);
  const bw = Math.min(W - 64, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 64);
  const bh = 34 + lines.length * 38 + 40;
  const bx = side === "sent" ? W - 26 - bw : 26;
  const by = 190;
  ctx.fillStyle = meaning.amber;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, side === "sent" ? [26, 26, 8, 26] : [26, 26, 26, 8]);
  ctx.fill();
  ctx.fillStyle = meaning.amberInk;
  ctx.textBaseline = "top";
  lines.forEach((l, i) => ctx.fillText(l, bx + 24, by + 22 + i * 38));
  ctx.textBaseline = "alphabetic";
  ctx.globalAlpha = 0.7;
  ctx.font = `500 18px ${canvasFonts.text}`;
  const tw = ctx.measureText(SCREEN_TEXT.time).width;
  ctx.fillText(SCREEN_TEXT.time, bx + bw - (ticks ? 64 : 24) - tw, by + bh - 16);
  ctx.globalAlpha = 1;
  if (ticks) drawTicks(ctx, ticks, bx + bw - 56, by + bh - 40, 2.2);
}

export function drawYours(ctx: CanvasRenderingContext2D, text: string | null, ticks: Ticks) {
  begin(ctx);
  chatChrome(ctx, SCREEN_TEXT.yourChat, C.avatarYours);
  if (ticks === "none" || !text) return;
  bubble(ctx, text, "sent", ticks);
}

/** Your friend's screen: asleep, then awake with a notification that says nothing, then the chat with your words. */
export function drawFriend(ctx: CanvasRenderingContext2D, online: boolean, notified: boolean, received: string | null = null) {
  begin(ctx);
  if (!online) {
    // Asleep: a dimmed (not dark) lock screen.
    ctx.fillStyle = "#d6dadd";
    ctx.fillRect(0, 0, W, H);
    statusBar(ctx, "#9aa1a8");
    ctx.fillStyle = "#a9b0b6";
    ctx.font = `600 92px ${canvasFonts.text}`;
    const tw = ctx.measureText(SCREEN_TEXT.time).width;
    ctx.fillText(SCREEN_TEXT.time, W / 2 - tw / 2, 250);
    roundRect(ctx, W / 2 - 70, H - 26, 140, 7, 3.5);
    ctx.fill();
    return;
  }
  chatChrome(ctx, SCREEN_TEXT.friendChat, C.avatarFriend);
  if (received) {
    bubble(ctx, received, "received", null);
    return;
  }
  if (notified) {
    // The notification says only that something arrived: the words are still locked.
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(74,79,85,0.22)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    roundRect(ctx, 24, 172, W - 48, 118, 24);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = C.avatarYours;
    ctx.beginPath();
    ctx.arc(82, 231, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.hair;
    roundRect(ctx, 128, 206, 190, 18, 9);
    ctx.fill();
    roundRect(ctx, 128, 240, 290, 18, 9);
    ctx.fill();
  }
}

/** The screen's drawing layout (logical units), and where the install bar's track is, so a 3D fill can sit on it. */
export const SCREEN_LAYOUT = { w: W, h: H } as const;
export const INSTALL_BAR = { x: 96, y: 600, w: W - 192, h: 16 } as const;

/**
 * Scene 1's memory card: the app being installed. A plain rounded icon and an empty progress track; no words, no
 * brand. Drawn once: the growing fill is a thin 3D strip on the glass (MemoryInset.tsx), so the 768 × 1632 texture is
 * not re-uploaded every step (that cost 50 ms frames on Intel UHD 620).
 */
export function drawInstall(ctx: CanvasRenderingContext2D) {
  begin(ctx);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  statusBar(ctx, neutral.ink);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = C.hair;
  ctx.lineWidth = 3;
  roundRect(ctx, W / 2 - 74, 380, 148, 148, 38);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = neutral.card;
  ctx.beginPath();
  ctx.arc(W / 2, 454, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.hair;
  roundRect(ctx, INSTALL_BAR.x, INSTALL_BAR.y, INSTALL_BAR.w, INSTALL_BAR.h, INSTALL_BAR.h / 2);
  ctx.fill();
  ctx.fillStyle = "#c9cdd0";
  roundRect(ctx, W / 2 - 70, H - 26, 140, 7, 3.5);
  ctx.fill();
}
