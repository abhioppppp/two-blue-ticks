"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { MILESTONES as M } from "@/config/journey";
import { daylight, meaning, neutral } from "@/config/tokens";
import { ILLUSTRATION, PLACE_NAMES, SCREEN_TEXT } from "@/content/ui";
import { gsap } from "@/lib/animation/gsap";
import { effectiveMessage, graphemes } from "@/lib/crypto/demo";
import { DRAWING, PATHS, phase, SPOTS, STOPS, TABLE, lockAt, viewAt, viewIndexAt, type Pt, type View } from "@/lib/illustration/layout";
import { journey } from "@/lib/journey/runtime";
import { leaveAt, ramp, receiptAt, smooth, type OnlineOverride } from "@/lib/state/machine";
import { useEnvStore } from "@/stores/env";
import { useJourneyStore } from "@/stores/journey";
import { useMessageStore } from "@/stores/message";
import { TickMark } from "../ui/icons";

/**
 * The illustrated version (brief §9): the whole story without WebGL, as one SVG drawing of the same miniature. Shown
 * when WebGL2 is missing, when the 3D view fails, or when the visitor picks "Illustrations" in Settings. The status
 * card, route map, captions, Go deeper, the real encryption and the experiments' cards are the same HTML as always;
 * this replaces only the picture. Like the 3D view it reads journey progress every tick and writes straight to the
 * DOM, so there is no React state per frame. The picture is decorative: each scene's section describes it in words.
 */

type Paths = Record<"leg1" | "toShelf" | "leg2FromScanner" | "leg2FromShelf" | "route" | "notify", SVGPathElement | null>;

interface Els {
  token?: SVGGElement;
  slip?: SVGGElement;
  slipText?: HTMLDivElement;
  left?: SVGGElement;
  right?: SVGGElement;
  tunnel?: SVGRectElement;
  key?: SVGGElement;
  secret?: SVGGElement;
  piece0?: SVGPathElement;
  piece1?: SVGPathElement;
  piece2?: SVGPathElement;
  piece3?: SVGPathElement;
  ghost?: SVGGElement;
  ghostFill?: SVGGElement;
  beam?: SVGRectElement;
  copy?: SVGGElement;
  notify?: SVGGElement;
  ring?: SVGCircleElement;
  pulse?: SVGCircleElement;
  labels?: SVGGElement;
}

const PIECE_KEYS = ["piece0", "piece1", "piece2", "piece3"] as const;

const HALF_W = 62;
const HALF_H = 30;

function lerpPt(a: Pt, b: Pt, t: number): [number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function at(path: SVGPathElement | null, t: number): [number, number] {
  if (!path) return [0, 0];
  const p = path.getPointAtLength(Math.min(1, Math.max(0, t)) * path.getTotalLength());
  return [p.x, p.y];
}

/** The message's place in the drawing, mirroring lib/world/path.ts messagePosition. */
function messageAt(j: number, override: OnlineOverride, paths: Paths): [number, number] {
  if (j < M.depart) return [...STOPS.you];
  if (j < M.arriveServer) return at(paths.leg1, phase(j, M.depart, M.arriveServer));
  if (j < M.atScanner) return lerpPt(STOPS.door, STOPS.scanner, phase(j, M.arriveServer, M.atScanner));
  const leave = leaveAt(override);
  const offline = override !== true;
  if (j < leave) {
    if (offline && j >= M.toShelf) return at(paths.toShelf, phase(j, M.toShelf, M.toShelf + 0.25));
    return [...STOPS.scanner];
  }
  if (j < M.arriveFriend) return at(offline ? paths.leg2FromShelf : paths.leg2FromScanner, phase(j, leave, M.arriveFriend));
  if (j < M.openStart) return [...STOPS.friend];
  if (j < 9.05) return lerpPt(STOPS.friend, STOPS.friendRise, phase(j, M.openStart, M.decrypted));
  return lerpPt(STOPS.friendRise, STOPS.friend, phase(j, 9.05, M.readOpen));
}

function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) + (((pb >> shift) & 255) - ((pa >> shift) & 255)) * t);
  return `rgb(${ch(16)} ${ch(8)} ${ch(0)})`;
}

function show(el: Element | null | undefined, on: boolean, opacity = 1): void {
  if (!el) return;
  const s = (el as SVGElement).style;
  s.display = on ? "" : "none";
  if (on) s.opacity = String(opacity);
}

export default function Illustrated() {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);


  const snap = useJourneyStore((s) => s.snap);
  const unsupported = useEnvStore((s) => s.engine === "unsupported");

  useEffect(() => {
    let lastView = "";
    let lastIndex = -1;
    let lastText = "";
    let lastLabelScale = -1;
    const root = svg.current;
    if (!root) return;
    // The drawing's moving parts, found once by their data-el names, written to every tick.
    const r = {} as Els;
    root.querySelectorAll<SVGElement | HTMLElement>("[data-el]").forEach((n) => {
      (r as Record<string, Element>)[n.dataset.el!] = n;
    });
    const path = (k: string) => root.querySelector<SVGPathElement>(`[data-path="${k}"]`);
    const p: Paths = {
      leg1: path("leg1"),
      toShelf: path("toShelf"),
      leg2FromScanner: path("leg2FromScanner"),
      leg2FromShelf: path("leg2FromShelf"),
      route: path("route"),
      notify: path("notify"),
    };
    const tick = () => {
      const j = journey.j;
      const msg = useMessageStore.getState();
      const override = msg.override;
      const reduced = useEnvStore.getState().reducedMotion;

      // The view, and a quick fade where reduced motion switches it instead of moving.
      const view: View = viewAt(j, reduced);
      const key = view.map((n) => n.toFixed(1)).join(" ");
      if (key !== lastView && svg.current) {
        svg.current.setAttribute("viewBox", key);
        lastView = key;
      }
      const index = viewIndexAt(j);
      if (reduced && lastIndex !== -1 && index !== lastIndex) svg.current?.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 300, easing: "linear" });
      lastIndex = index;
      if (box.current) {
        const t = smooth(j / 11);
        box.current.style.setProperty("--sky", mixHex(daylight.skyMorning, daylight.skyAfternoon, t));
        box.current.style.setProperty("--ground", mixHex(daylight.groundMorning, daylight.groundAfternoon, t));
      }

      // The message: slip, capsule halves, the outer tunnel, the key.
      const [x, y] = messageAt(j, override, p);
      r.token?.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      const rejected = msg.openStatus === "rejected";
      const lock = lockAt(j);
      const open = rejected ? 0 : phase(j, M.openStart, M.decrypted);
      let halvesDx = 0;
      let halvesOn = false;
      let halvesOpacity = 1;
      let slipOn = true;
      let slipScale = 1;
      if (j < M.seal) {
        halvesOn = lock.halves > 0.01;
        halvesOpacity = lock.halves;
        halvesDx = 74 * (1 - lock.closed) + 40 * (1 - lock.halves);
        slipScale = 1 - 0.58 * lock.roll;
      } else if (j < M.openStart || rejected) {
        halvesOn = true;
        slipOn = false;
      } else {
        halvesOn = open < 0.99;
        halvesDx = 86 * open;
        halvesOpacity = 1 - open;
        slipScale = 0.42 + 0.58 * open;
      }
      show(r.left, halvesOn, halvesOpacity);
      show(r.right, halvesOn, halvesOpacity);
      r.left?.setAttribute("transform", `translate(${-halvesDx} 0)`);
      r.right?.setAttribute("transform", `translate(${halvesDx} 0)`);
      show(r.slip, slipOn);
      r.slip?.setAttribute("transform", `scale(${slipScale.toFixed(3)} ${Math.max(0.3, slipScale).toFixed(3)})`);
      const tunnel = phase(j, M.tunnelClose - 0.05, M.tunnelClose + 0.03) * (1 - phase(j, M.tunnelOpen - 0.03, M.tunnelOpen + 0.05));
      show(r.tunnel, tunnel > 0.01, tunnel);
      const lockKey = j >= M.keyDrop - 0.04 && j < M.keyGone;
      const unlockKey = !rejected && j >= M.secretComplete && j < M.openStart + 0.08;
      show(r.key, lockKey || unlockKey, lockKey ? 1 - phase(j, M.keyLock + 0.06, M.keyGone) : 1 - phase(j, M.openStart, M.openStart + 0.08));
      const turned = lockKey ? phase(j, M.seal, M.keyLock + 0.04) : phase(j, M.keyTurn - 0.04, M.keyTurn + 0.04);
      r.key?.setAttribute("transform", `translate(${HALF_W + 18} -40) rotate(${(-90 * turned).toFixed(1)})`);

      // The words on the slip: yours, scrambling into the real ciphertext in scene 3, your friend's decryption from scene 8.
      let text: string;
      const plain = msg.sentText ?? effectiveMessage(msg.draft);
      const cipher = msg.cipherB64 ?? "";
      if (j >= M.openStart) text = msg.opened ?? "";
      else if (j < M.scrambleStart || !cipher) text = plain;
      else {
        const g = graphemes(plain);
        const n = Math.round(g.length * ramp(j, M.scrambleStart, M.scrambleEnd));
        text = cipher.slice(0, n) + g.slice(n).join("");
      }
      if (text !== lastText && r.slipText) {
        r.slipText.textContent = text;
        lastText = text;
      }

      // Scene 2: four pieces of the shared secret meet over your phone. Scene 8: your friend's outline fills.
      const fetch = phase(j, M.secretFetch - 0.12, M.secretBuilt);
      const secretOn = j >= 2.1 && j < 3.3;
      show(r.secret, secretOn, secretOn ? 1 - phase(j, 3.12, 3.3) : 0);
      const from: Pt[] = [[200, 300], [200, 300], STOPS.keyStore, STOPS.keyStore];
      [r.piece0, r.piece1, r.piece2, r.piece3].forEach((piece, i) => {
        const [px, py] = lerpPt([from[i]![0] - STOPS.secretYours[0], from[i]![1] - STOPS.secretYours[1]], [0, 0], i < 2 ? phase(j, 2.12, M.secretFetch) : fetch);
        piece?.setAttribute("transform", `translate(${px.toFixed(1)} ${py.toFixed(1)})`);
      });
      show(r.ghost, j >= 2.18 && j < 8.62, 1 - phase(j, 8.45, 8.62));
      show(r.ghostFill, j >= 8.08, phase(j, 8.08, M.secretComplete));

      // Scene 5: the scanner's light sweeps the capsule.
      const scanOn = j >= M.scanStart - 0.02 && j < M.scanEnd + 0.03;
      show(r.beam, scanOn, 0.8);
      r.beam?.setAttribute("x", String(SPOTS.scannerX - 60 + 100 * ramp(j, M.scanStart, M.scanEnd)));

      // The server's waiting copy, until the delivery receipt deletes it.
      const leave = leaveAt(override);
      const copyOn = j >= leave && j < M.copyGone;
      show(r.copy, copyOn, 0.55 * (1 - phase(j, M.delivered, M.copyGone)));
      const copyAt = override === true ? STOPS.scanner : STOPS.shelf;
      r.copy?.setAttribute("transform", `translate(${copyAt[0]} ${copyAt[1]})`);

      // Scene 6: the notification card wakes your friend's phone (offline case).
      const notifyOn = override !== true && j >= M.notifySent && j < M.notifyArrive + 0.08;
      const [nx, ny] = at(p.notify, phase(j, M.notifySent, M.notifyArrive));
      show(r.notify, notifyOn, 1 - phase(j, M.notifyArrive, M.notifyArrive + 0.08));
      r.notify?.setAttribute("transform", `translate(${nx.toFixed(1)} ${ny.toFixed(1)})`);

      // Receipts run home: a hollow ring when delivered, a filled pulse when read.
      const receipt = receiptAt(j);
      const [rx, ry] = receipt ? at(p.route, receipt.at) : [0, 0];
      show(r.ring, receipt?.kind === "delivery");
      show(r.pulse, receipt?.kind === "read");
      for (const el of [r.ring, r.pulse]) {
        el?.setAttribute("cx", rx.toFixed(1));
        el?.setAttribute("cy", ry.toFixed(1));
      }

      // Overview names: a constant size on screen, whatever the view.
      const labelsOn = j >= 10.2;
      show(r.labels, labelsOn, phase(j, 10.2, 10.45));
      if (labelsOn && box.current) {
        const unit = Math.min(box.current.clientWidth / view[2], box.current.clientHeight / view[3]);
        const scale = Math.round((14 / 22 / unit) * 100) / 100;
        if (scale !== lastLabelScale) {
          lastLabelScale = scale;
          // The drawing is centred in its box: keep each name inside what is visible (a narrow screen shows less).
          const seen = box.current.clientWidth / unit;
          const left = view[0] + (view[2] - seen) / 2;
          const margin = 6 / unit;
          r.labels?.querySelectorAll<SVGGElement>("[data-label]").forEach((g) => {
            const half = (Number(g.dataset.w) / 2) * scale;
            const x = Math.min(Math.max(Number(g.dataset.x), left + half + margin), left + seen - half - margin);
            g.setAttribute("transform", `translate(${x} ${g.dataset.y}) scale(${scale})`);
          });
        }
      }
    };
    tick();
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  const asleep = !snap.friendOnline;
  const sentBubble = snap.state !== "draft" && snap.state !== "sealed";

  return (
    <div
      ref={box}
      data-testid="illustrated"
      aria-hidden="true"
      className="pointer-events-none fixed top-[9.4rem] right-2 left-2 h-[min(22rem,44svh)] overflow-hidden rounded-[1.4rem] md:top-[4.6rem] md:right-[9.5vw] md:bottom-4 md:left-[32.5vw] md:h-auto"
      style={{ background: "linear-gradient(var(--sky) 0 72%, var(--ground) 72% 100%)" }}
    >
      <svg ref={svg} viewBox="20 92 360 500" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
        <defs>
          <path data-path="toShelf" d={PATHS.toShelf} />
          <path data-path="leg2FromScanner" d={PATHS.leg2FromScanner} />
          <path data-path="leg2FromShelf" d={PATHS.leg2FromShelf} />
          <path data-path="notify" d={PATHS.notify} />
          <path data-path="leg1" d={PATHS.leg1} />
          <linearGradient id="ill-hall" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* The table */}
        <rect x={-400} y={TABLE} width={DRAWING.w + 800} height={400} fill="var(--ground)" />
        <rect x={-400} y={TABLE} width={DRAWING.w + 800} height={3} fill={neutral.line} opacity={0.7} />

        {/* The route, faint and dashed */}
        <path data-path="route" d={PATHS.route} fill="none" stroke={neutral.graphite} strokeOpacity={0.28} strokeWidth={3} strokeDasharray="10 9" />

        <Router />
        <Tower />
        <Conduit />
        <Hall />

        <Phone spot={SPOTS.you} frame="#e9ecee" title={SCREEN_TEXT.yourChat}>
          {sentBubble && (
            <g>
              <rect x={168} y={300} width={104} height={46} rx={12} fill={neutral.card} />
              <rect x={180} y={314} width={70} height={7} rx={3.5} fill={neutral.line} />
              <rect x={180} y={327} width={44} height={7} rx={3.5} fill={neutral.line} />
              <foreignObject x={226} y={348} width={48} height={22}>
                <div className="flex justify-end">
                  <TickMark ticks={snap.ticks} className="h-4 w-6" />
                </div>
              </foreignObject>
            </g>
          )}
        </Phone>
        <Phone spot={SPOTS.friend} frame={neutral.clay} title={SCREEN_TEXT.friendChat} asleep={asleep} />

        {/* Your friend's outline of the shared secret, and its filling-in in scene 8 */}
        <g data-el="ghost" transform={`translate(${STOPS.secretFriend[0]} ${STOPS.secretFriend[1]})`} style={{ display: "none" }}>
          <path d={hexagon(44)} fill="none" stroke={neutral.graphite} strokeWidth={3} strokeDasharray="8 7" />
          <g data-el="ghostFill" style={{ display: "none" }}>
            {QUARTERS.map((d, i) => (
              <path key={i} d={d} fill={neutral.graphite} stroke={neutral.plaster} strokeWidth={2.5} />
            ))}
          </g>
        </g>

        {/* Your phone's half of the secret: four pieces, two from your phone, two from your friend's public keys */}
        <g data-el="secret" transform={`translate(${STOPS.secretYours[0]} ${STOPS.secretYours[1]})`} style={{ display: "none" }}>
          {QUARTERS.map((d, i) => (
            <path key={i} data-el={PIECE_KEYS[i]} d={d} fill={i < 2 ? neutral.graphite : "#7d848b"} stroke={neutral.plaster} strokeWidth={2.5} />
          ))}
        </g>


        {/* The waiting copy on the server */}
        <g data-el="copy" style={{ display: "none" }}>
          <Capsule />
        </g>

        {/* The notification card */}
        <g data-el="notify" style={{ display: "none" }}>
          <rect x={-46} y={-20} width={92} height={40} rx={10} fill="#ffffff" stroke={neutral.line} strokeWidth={2} />
          <circle cx={-26} cy={0} r={9} fill={neutral.card} />
          <rect x={-10} y={-8} width={44} height={6} rx={3} fill={neutral.line} />
          <rect x={-10} y={3} width={30} height={6} rx={3} fill={neutral.line} />
        </g>

        {/* The message */}
        <g data-el="token">
          <rect data-el="tunnel" x={-96} y={-52} width={192} height={104} rx={52} fill="#ffffff" fillOpacity={0.35} stroke={neutral.graphite} strokeOpacity={0.45} strokeWidth={3} strokeDasharray="12 8" style={{ display: "none" }} />
          <g data-el="slip">
            <rect x={-70} y={-46} width={140} height={92} rx={12} fill={meaning.amber} stroke={meaning.amberInk} strokeOpacity={0.25} strokeWidth={2} />
            <foreignObject x={-62} y={-40} width={124} height={80}>
              <div data-el="slipText" className="line-clamp-4 font-display text-[15px] leading-[1.2] font-semibold break-words text-amber-ink" />
            </foreignObject>
          </g>
          <g data-el="left" style={{ display: "none" }}>
            <path d={`M0 ${-HALF_H} H${-HALF_W + HALF_H} A${HALF_H} ${HALF_H} 0 0 0 ${-HALF_W + HALF_H} ${HALF_H} H0 Z`} fill={meaning.violet} />
            <rect x={-6} y={-HALF_H} width={6} height={HALF_H * 2} fill="#3d2299" />
            <LockGlyph x={-30} />
          </g>
          <g data-el="right" style={{ display: "none" }}>
            <path d={`M0 ${-HALF_H} H${HALF_W - HALF_H} A${HALF_H} ${HALF_H} 0 0 1 ${HALF_W - HALF_H} ${HALF_H} H0 Z`} fill={meaning.violet} />
            <rect x={0} y={-HALF_H} width={6} height={HALF_H * 2} fill="#3d2299" />
          </g>
          <g data-el="key" style={{ display: "none" }}>
            <circle cx={0} cy={0} r={11} fill="none" stroke={neutral.graphite} strokeWidth={6} />
            <path d="M0 11 V40 M0 30 H9 M0 38 H7" stroke={neutral.graphite} strokeWidth={6} strokeLinecap="round" />
          </g>
        </g>

        {/* The scanner's light, over the capsule it reads */}
        <rect data-el="beam" x={SPOTS.scannerX - 60} y={446} width={18} height={84} rx={6} fill="#ffffff" stroke={neutral.line} strokeWidth={1.5} style={{ display: "none" }} />

        {/* Receipts */}
        <circle data-el="ring" r={17} fill="none" stroke={meaning.blue} strokeWidth={7} style={{ display: "none" }} />
        <circle data-el="pulse" r={17} fill={meaning.blue} style={{ display: "none" }} />

        {/* Overview names */}
        <g data-el="labels" style={{ display: "none" }}>
          <Label x={200} y={590} text={PLACE_NAMES.you} />
          <Label x={370} y={470} text={PLACE_NAMES.router} />
          <Label x={520} y={160} text={PLACE_NAMES.tower} />
          <Label x={715} y={590} text={PLACE_NAMES.fibre} />
          <Label x={930} y={380} text={PLACE_NAMES.hall} />
          <Label x={1092} y={470} text={PLACE_NAMES.shelf} />
          <Label x={1390} y={590} text={PLACE_NAMES.friend} />
        </g>
      </svg>
      <p className="absolute top-2 left-3 rounded-pill bg-glass/80 px-2.5 py-0.5 text-xs text-ink-soft md:top-auto md:right-3 md:bottom-2 md:left-auto">{unsupported ? ILLUSTRATION.noteNo3d : ILLUSTRATION.note}</p>
    </div>
  );
}

/** A rounded hexagon's outline, and its four pieces (one per Diffie-Hellman result, D-59). */
function hexagon(rad: number): string {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${(rad * Math.cos(a)).toFixed(1)} ${(rad * Math.sin(a)).toFixed(1)}`;
  });
  return `M${pts.join(" L")} Z`;
}

const QUARTERS: readonly string[] = (() => {
  const R = 44;
  const c = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(R * Math.cos(a)).toFixed(1)} ${(R * Math.sin(a)).toFixed(1)}`;
  };
  const h = (R * Math.sqrt(3)) / 2;
  // Corners at 30°, 90°, 150°, 210°, 270°, 330°; cut by the two axes.
  return [
    `M0 0 L${h.toFixed(1)} 0 L${c(330)} L0 ${-R} Z`,
    `M0 0 L0 ${-R} L${c(210)} L${(-h).toFixed(1)} 0 Z`,
    `M0 0 L${(-h).toFixed(1)} 0 L${c(150)} L0 ${R} Z`,
    `M0 0 L0 ${R} L${c(30)} L${h.toFixed(1)} 0 Z`,
  ];
})();

function LockGlyph({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 2)`} fill="#ffffff">
      <rect x={-9} y={-4} width={18} height={14} rx={3} />
      <path d="M-5.5 -4 V-8 a5.5 5.5 0 0 1 11 0 V-4" fill="none" stroke="#ffffff" strokeWidth={3} />
    </g>
  );
}

function Capsule() {
  return (
    <g>
      <rect x={-HALF_W} y={-HALF_H} width={HALF_W * 2} height={HALF_H * 2} rx={HALF_H} fill={meaning.violet} />
      <rect x={-3} y={-HALF_H} width={6} height={HALF_H * 2} fill="#3d2299" />
      <LockGlyph x={-30} />
    </g>
  );
}

function Phone({
  spot,
  frame,
  title,
  asleep = false,
  children,
}: {
  spot: { x: number; y: number; w: number; h: number };
  frame: string;
  title: string;
  asleep?: boolean;
  children?: ReactNode;
}) {
  const { x, y, w, h } = spot;
  return (
    <g>
      <ellipse cx={x + w / 2} cy={TABLE + 4} rx={w * 0.62} ry={10} fill={neutral.graphite} opacity={0.16} />
      <rect x={x} y={y} width={w} height={h} rx={30} fill={frame} stroke="#b9bfc4" strokeWidth={2} />
      <rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} rx={22} fill="#fbfaf7" />
      <rect x={x + 10} y={y + 10} width={w - 20} height={48} rx={22} fill="#eceae4" />
      <rect x={x + 10} y={y + 40} width={w - 20} height={18} fill="#eceae4" />
      <circle cx={x + 36} cy={y + 36} r={10} fill={neutral.card} />
      <text x={x + 54} y={y + 41} fontSize={14} fontWeight={600} fill={neutral.ink} className="font-sans">
        {title}
      </text>
      <circle cx={x + w / 2} cy={y + 20} r={4} fill="#2b3036" />
      <rect x={x + 22} y={y + h - 48} width={w - 44} height={26} rx={13} fill="#ffffff" stroke={neutral.line} strokeWidth={1.5} />
      {children}
      <rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} rx={22} fill={neutral.graphite} opacity={asleep ? 0.42 : 0} style={{ transition: "opacity 300ms" }} />
    </g>
  );
}

function Router() {
  const { x, y } = SPOTS.router;
  return (
    <g>
      <rect x={x} y={y} width={64} height={24} rx={8} fill="#f3f2ee" stroke="#b9bfc4" strokeWidth={2} />
      <path d={`M${x + 12} ${y} V${y - 26} M${x + 52} ${y} V${y - 26}`} stroke="#b9bfc4" strokeWidth={4} strokeLinecap="round" />
      <circle cx={x + 32} cy={y + 12} r={3} fill={neutral.graphite} opacity={0.5} />
    </g>
  );
}

function Tower() {
  const { x, top } = SPOTS.tower;
  const legs: string[] = [];
  const steps = 7;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const yA = TABLE - (TABLE - top) * t0;
    const yB = TABLE - (TABLE - top) * t1;
    const wA = 46 - 34 * t0;
    const wB = 46 - 34 * t1;
    legs.push(`M${x - wA} ${yA} L${x + wB} ${yB} M${x + wA} ${yA} L${x - wB} ${yB} M${x - wB} ${yB} H${x + wB}`);
  }
  return (
    <g stroke="#a9b0b6" strokeWidth={3} fill="none">
      <path d={`M${x - 46} ${TABLE} L${x - 12} ${top} M${x + 46} ${TABLE} L${x + 12} ${top}`} strokeWidth={4} />
      <path d={legs.join(" ")} />
      <rect x={x - 26} y={top - 30} width={12} height={34} rx={3} fill="#f3f2ee" />
      <rect x={x + 14} y={top - 30} width={12} height={34} rx={3} fill="#f3f2ee" />
      <rect x={x - 6} y={top - 40} width={12} height={36} rx={3} fill="#f3f2ee" />
    </g>
  );
}

function Conduit() {
  const { x0, x1, y } = SPOTS.conduit;
  return (
    <g>
      <path d={`M${x0} ${y - 22} V${TABLE - 2} H${x1} V${y - 22}`} fill="#f3f2ee" fillOpacity={0.7} stroke="#b9bfc4" strokeWidth={3} />
      <path d={`M${x0 + 6} ${TABLE - 10} H${x1 - 6} M${x0 + 6} ${TABLE - 16} H${x1 - 6}`} stroke="#c9cdd0" strokeWidth={2} />
    </g>
  );
}

function Hall() {
  const { x0, x1, top } = SPOTS.hall;
  const racks = [];
  for (let i = 0; i < 6; i++) racks.push(<rect key={i} x={x0 + 18 + i * 54} y={top + 28} width={40} height={TABLE - top - 30} rx={4} fill="#e4e6e7" stroke="#c9cdd0" strokeWidth={1.5} />);
  const rollers = [];
  for (let xx = x0 + 14; xx < x1 - 6; xx += 22) rollers.push(<circle key={xx} cx={xx} cy={508} r={4} fill="#c9cdd0" />);
  const sx = SPOTS.scannerX;
  const { x0: s0, x1: s1, y: sy } = SPOTS.shelf;
  const ks = SPOTS.keyStore;
  return (
    <g>
      {/* Back wall: frosted, open-topped */}
      <rect x={x0} y={top} width={x1 - x0} height={TABLE - top} fill="url(#ill-hall)" stroke="#c9cdd0" strokeWidth={2} />
      {racks}
      {/* Conveyor */}
      <rect x={x0 + 6} y={502} width={x1 - x0 - 12} height={12} rx={6} fill="#eceef0" stroke="#b9bfc4" strokeWidth={1.5} />
      {rollers}
      <path d={`M${x0 + 20} 514 V${TABLE} M${x1 - 20} 514 V${TABLE}`} stroke="#b9bfc4" strokeWidth={4} />
      {/* Scanner gantry */}
      <path d={`M${sx - 44} ${TABLE} V436 H${sx + 44} V${TABLE}`} fill="none" stroke="#a9b0b6" strokeWidth={6} strokeLinejoin="round" />
      <rect x={sx - 22} y={434} width={44} height={16} rx={5} fill="#f3f2ee" stroke="#a9b0b6" strokeWidth={2} />
      {/* Waiting shelf */}
      <rect x={s0} y={sy} width={s1 - s0} height={8} rx={3} fill="#f3f2ee" stroke="#a9b0b6" strokeWidth={2} />
      <path d={`M${s0 + 8} ${sy + 8} V${TABLE} M${s1 - 8} ${sy + 8} V${TABLE}`} stroke="#a9b0b6" strokeWidth={4} />
      {/* Public key store: your public half (white) and your friend's (clay) */}
      <rect x={ks.x - 4} y={ks.y - 4} width={52} height={34} rx={6} fill="#f3f2ee" stroke="#a9b0b6" strokeWidth={2} />
      <rect x={ks.x + 4} y={ks.y + 4} width={16} height={18} rx={3} fill="#ffffff" stroke="#a9b0b6" strokeWidth={1.5} />
      <rect x={ks.x + 24} y={ks.y + 4} width={16} height={18} rx={3} fill={neutral.clay} stroke="#a9b0b6" strokeWidth={1.5} />
      {/* Front edge: low glass */}
      <rect x={x0} y={TABLE - 34} width={x1 - x0} height={34} fill="#ffffff" fillOpacity={0.25} stroke="#c9cdd0" strokeWidth={1.5} />
    </g>
  );
}

function Label({ x, y, text }: { x: number; y: number; text: string }) {
  const w = text.length * 11 + 28;
  return (
    <g data-label="" data-x={x} data-y={y} data-w={w} transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y={-17} width={w} height={34} rx={17} fill="#ffffff" stroke={neutral.line} strokeWidth={1.5} />
      <text x={0} y={7} textAnchor="middle" fontSize={20} fontWeight={600} fill={neutral.ink} className="font-sans">
        {text}
      </text>
    </g>
  );
}
