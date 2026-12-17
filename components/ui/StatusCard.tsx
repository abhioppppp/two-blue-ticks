"use client";

import { TICK_TEXT, WHO_GROUP, WHO_LABEL, WHO_TEXT } from "@/content/ui";
import { useExperimentStore } from "@/stores/experiment";
import { useJourneyStore } from "@/stores/journey";
import { TickMark } from "./icons";

/**
 * The most prominent interface element: who can read the message right now, and what your phone's ticks say.
 * Amber chip while the words are readable, violet while they are encrypted. Changes are announced politely.
 * While an experiment runs, it shows that experiment's message instead (lib/experiments/status.ts).
 */
export function StatusCard() {
  const journeyWho = useJourneyStore((s) => s.snap.who);
  const journeyTicks = useJourneyStore((s) => s.snap.ticks);
  const exp = useExperimentStore((s) => s.status);
  const who = exp ? exp.who : journeyWho;
  const ticks = exp ? exp.ticks : journeyTicks;
  const whoText = exp?.group && who === "both" ? WHO_GROUP : WHO_TEXT[who];
  const locked = who === "nobody";

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="status"
      data-who={who}
      data-ticks={ticks}
      data-source={exp ? "experiment" : "journey"}
      className="pointer-events-auto flex items-center gap-3 rounded-pill bg-glass/95 py-1.5 pr-4 pl-1.5 text-sm shadow-[0_6px_24px_-8px_rgb(74_79_85/0.35)] ring-1 ring-line/70 md:gap-4 md:text-base"
    >
      <span className="flex items-center gap-2">
        <span className="sr-only lg:not-sr-only lg:pl-3 lg:text-ink-soft">{WHO_LABEL}</span>
        <span
          key={whoText}
          className={`chip-swap inline-flex min-h-8 items-center gap-1.5 rounded-pill px-3 font-semibold transition-colors ${
            locked ? "bg-violet text-violet-ink" : "bg-amber text-amber-ink"
          }`}
        >
          <WhoIcon who={who} />
          {whoText}
        </span>
      </span>
      <span className="h-5 w-px bg-line" aria-hidden="true" />
      <span className="flex items-center gap-1.5 text-ink">
        <span className="sr-only">Your phone shows:</span>
        <span key={ticks} className="tick-land">
          <TickMark ticks={ticks} className="h-4 w-5" />
        </span>
        <span className={ticks === "read" ? "font-semibold text-blue" : "font-semibold"}>{TICK_TEXT[ticks]}</span>
      </span>
    </div>
  );
}

function WhoIcon({ who }: { who: "you" | "nobody" | "both" }) {
  if (who === "nobody") {
    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
        <rect x="3" y="7" width="10" height="7" rx="1.6" fill="currentColor" />
        <path d="M5.2 7 V5.2 a2.8 2.8 0 0 1 5.6 0 V7" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      <path d="M1.5 8 C3.5 4.2 12.5 4.2 14.5 8 C12.5 11.8 3.5 11.8 1.5 8 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="8" cy="8" r="2" fill="currentColor" />
    </svg>
  );
}
