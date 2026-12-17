import { graphemes } from "@/lib/crypto/demo";

/**
 * Draws message text into a 2D canvas for the 3D slip. The browser's own text shaping handles Hindi, Tamil and
 * emoji (no font CDN, no HTML parsing: the text is only ever passed to `fillText`). For the scramble in scenes 3
 * and 8, each character's box is kept from the plain layout and some characters are swapped for ciphertext
 * characters, so the words visibly turn into the real ciphertext in place.
 */
export interface Glyph {
  g: string;
  x: number;
  y: number;
  w: number;
}

export interface SlipLayout {
  text: string;
  size: number;
  lines: string[];
  lineY: number[];
  glyphs: Glyph[];
  /** Order in which characters scramble, deterministic per text. */
  order: number[];
  /** Left to right across the slip (all lines together): the order the message key's sweep scrambles them. */
  sweep: number[];
  /** Each glyph's centre across the slip, 0 (left edge) to 1 (right edge), in `sweep` order. */
  sweepAt: number[];
}

const PAD = 0.07;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const tryLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(tryLine).width <= maxW) {
      line = tryLine;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    // A word wider than the slip breaks between characters.
    if (ctx.measureText(word).width > maxW) {
      for (const g of graphemes(word)) {
        if (ctx.measureText(line + g).width > maxW && line) {
          lines.push(line);
          line = g;
        } else line += g;
      }
    } else line = word;
  }
  if (line) lines.push(line);
  return lines;
}

function shuffleOrder(n: number, seed: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  let s = seed || 1;
  for (let i = n - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const k = s % (i + 1);
    [order[i], order[k]] = [order[k]!, order[i]!];
  }
  return order;
}

export function layoutSlip(ctx: CanvasRenderingContext2D, text: string, family: string): SlipLayout {
  const { width: W, height: H } = ctx.canvas;
  const maxW = W * (1 - 2 * PAD);
  const maxH = H * (1 - 2 * PAD);
  let size = Math.round(H * 0.3);
  let lines: string[] = [];
  for (; size >= Math.round(H * 0.075); size -= 4) {
    ctx.font = `600 ${size}px ${family}`;
    lines = wrap(ctx, text, maxW);
    if (lines.length * size * 1.25 <= maxH) break;
  }
  const lh = size * 1.25;
  const top = (H - lines.length * lh) / 2 + lh / 2;
  const lineY = lines.map((_, i) => top + i * lh);
  const glyphs: Glyph[] = [];
  lines.forEach((line, li) => {
    const total = ctx.measureText(line).width;
    let x = (W - total) / 2;
    for (const g of graphemes(line)) {
      const w = ctx.measureText(g).width;
      glyphs.push({ g, x, y: lineY[li]!, w });
      x += w;
    }
  });
  let seed = 0;
  for (const c of text) seed = (seed * 31 + (c.codePointAt(0) ?? 0)) % 2147483647;
  const sweep = glyphs.map((_, i) => i).sort((a, b) => glyphs[a]!.x + glyphs[a]!.w / 2 - (glyphs[b]!.x + glyphs[b]!.w / 2));
  const sweepAt = sweep.map((i) => (glyphs[i]!.x + glyphs[i]!.w / 2) / W);
  return { text, size, lines, lineY, glyphs, order: shuffleOrder(glyphs.length, seed), sweep, sweepAt };
}

export const COLORS = { amber: "#f4a62a", ink: "#2a1b06", violet: "#5634d0" };

/** Draws the slip with `scrambled` characters replaced by ciphertext characters (0 = plain). */
export function drawSlip(
  ctx: CanvasRenderingContext2D,
  layout: SlipLayout,
  family: string,
  monoFamily: string,
  cipher: string,
  scrambled: number,
  order: readonly number[] = layout.order,
): void {
  const { width: W, height: H } = ctx.canvas;
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "middle";
  ctx.font = `600 ${layout.size}px ${family}`;
  ctx.fillStyle = COLORS.ink;
  if (scrambled <= 0) {
    ctx.textAlign = "center";
    layout.lines.forEach((line, i) => ctx.fillText(line, W / 2, layout.lineY[i]!));
    return;
  }
  const swap = new Set(order.slice(0, scrambled));
  // Two passes, one font each: switching `ctx.font` per glyph is what made each redraw slow.
  ctx.textAlign = "left";
  layout.glyphs.forEach((gl, i) => {
    if (!swap.has(i)) ctx.fillText(gl.g, gl.x, gl.y);
  });
  ctx.fillStyle = COLORS.violet;
  ctx.font = `600 ${Math.round(layout.size * 0.86)}px ${monoFamily}`;
  ctx.textAlign = "center";
  layout.glyphs.forEach((gl, i) => {
    if (swap.has(i)) ctx.fillText(cipher.length ? cipher[i % cipher.length]! : "#", gl.x + gl.w / 2, gl.y);
  });
}
