"use client";

import { useEffect, useRef } from "react";
import { MILESTONES as M } from "@/config/journey";
import { SERVER_ILLUSTRATION_NOTE } from "@/content/captions";
import { gsap } from "@/lib/animation/gsap";
import { journey } from "@/lib/journey/runtime";
import { useMessageStore } from "@/stores/message";

/**
 * Scene 5: what the server's scanner can read. The delivery label is readable; the contents are not. A fixed card in
 * the free part of the picture (top centre), shown while the capsule is at the scanner. Driven from the ticker, so
 * it appears and disappears at exact progress values without React state per frame.
 */
export function ScannerCard() {
  const box = useRef<HTMLDivElement>(null);
  const cipher = useMessageStore((s) => s.cipherB64);

  useEffect(() => {
    let last: boolean | null = null;
    const tick = () => {
      const on = journey.j >= M.atScanner - 0.08 && journey.j < M.toShelf;
      if (on === last || !box.current) return;
      last = on;
      box.current.dataset.on = String(on);
      box.current.inert = !on;
    };
    tick();
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  return (
    <div
      ref={box}
      data-on="false"
      data-testid="scanner-readout"
      className="fade pointer-events-none fixed top-[9.6rem] left-1/2 z-10 w-[min(19rem,calc(100vw-2rem))] -translate-x-1/2 rounded-md bg-glass/95 px-3.5 py-2.5 text-sm leading-snug text-ink shadow-md ring-1 ring-line md:top-24 md:left-[calc(50%+5rem)]"
    >
      <p className="text-xs text-ink-soft">What the server&apos;s scanner reads</p>
      <p className="mt-0.5 font-semibold">Delivery label: to your friend&apos;s phone</p>
      <p className="mt-1 flex items-center gap-1.5">
        <span className="shrink-0">Contents:</span>
        <span aria-hidden="true" className="truncate rounded bg-violet px-1.5 font-mono text-xs text-violet-ink">
          {(cipher ?? "").slice(0, 18) || "…"}
        </span>
        <span className="sr-only">scrambled, unreadable</span>
      </p>
      <p className="mt-1 text-xs text-ink-soft">{SERVER_ILLUSTRATION_NOTE}</p>
    </div>
  );
}
