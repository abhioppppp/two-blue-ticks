"use client";

import { useEffect, useRef } from "react";
import { EXPERIMENT_IDS, type ExperimentId } from "@/config/experiments";
import { DEEPER, type Deeper, type DeeperId } from "@/content/deeper";
import { EXPERIMENTS } from "@/content/experiments";
import { FACTS, SOURCES, type FactId, type SourceKey } from "@/content/facts";
import { CLAIM_STATUS, UI } from "@/content/ui";
import { useJourneyStore } from "@/stores/journey";
import { Diagram } from "./Diagrams";

export function deeperFor(id: DeeperId): Deeper {
  return (EXPERIMENT_IDS as readonly string[]).includes(id) ? EXPERIMENTS[id as ExperimentId].deeper : DEEPER[id as keyof typeof DEEPER];
}

export type ClaimStatus = keyof typeof CLAIM_STATUS;

/** How sure a paragraph is: the weakest status among the facts it cites. Facts about this site's own code stand apart. */
export function paragraphStatus(facts: readonly FactId[]): ClaimStatus {
  if (facts.length > 0 && facts.every((f) => f.startsWith("demo."))) return "site";
  const statuses = facts.map((f) => FACTS[f].status as string);
  if (statuses.includes("general-knowledge")) return "general";
  if (statuses.includes("simplified")) return "simplified";
  return "documented";
}

/**
 * Go deeper: a modal <dialog> (side panel on desktop, bottom sheet on mobile). Opening it pauses the journey:
 * scrolling is locked (SmoothScroll) and the 3D view holds its last frame (render gate). Esc or Close shuts it and
 * focus returns to the button that opened it. Each paragraph says how sure it is (documented by WhatsApp,
 * simplified, or general practice); the notes and sources for its facts follow.
 */
export function DeeperPanel() {
  const scene = useJourneyStore((s) => s.deeper);
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (scene && !dialog.open) {
      opener.current = document.activeElement as HTMLElement | null;
      dialog.showModal();
    } else if (!scene && dialog.open) {
      dialog.close();
    }
  }, [scene]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const onClose = () => {
      useJourneyStore.setState({ deeper: null });
      opener.current?.focus({ preventScroll: true });
      opener.current = null;
    };
    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

  const content = scene ? deeperFor(scene) : null;
  const facts: FactId[] = content ? [...new Set(content.paragraphs.flatMap((p) => p.facts))] : [];
  const sources: SourceKey[] = [...new Set(facts.flatMap((f) => FACTS[f].sources))];
  const notes = [...new Set(facts.filter((f) => FACTS[f].status !== "documented").map((f) => (FACTS[f] as { note?: string }).note))].filter(
    (n): n is string => !!n,
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby="deeper-title"
      data-testid="deeper"
      className="deeper fixed m-0 mt-auto max-h-[85svh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-lg bg-glass p-0 text-ink shadow-2xl md:mt-0 md:ml-auto md:h-full md:max-h-none md:w-[30rem] md:rounded-t-none md:rounded-l-lg"
    >
      {content && (
        <div className="px-6 pt-5 pb-8 md:px-8 md:pt-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id="deeper-title" className="font-display text-2xl leading-tight font-semibold text-balance">
              {content.title}
            </h2>
            <form method="dialog">
              <button
                type="submit"
                className="min-h-10 shrink-0 rounded-pill px-3 text-sm font-semibold ring-1 ring-line hover:ring-graphite"
                data-testid="deeper-close"
              >
                {UI.close}
              </button>
            </form>
          </div>
          <div className="mt-4 space-y-4 text-base leading-relaxed">
            {content.paragraphs.map((p, i) => {
              const status = paragraphStatus(p.facts);
              return (
                <div key={p.text}>
                  <p>{p.text}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-soft" data-status={status}>
                    <StatusMark status={status} />
                    {CLAIM_STATUS[status]}
                  </p>
                  {i === 0 && content.diagram && <Diagram id={content.diagram} />}
                </div>
              );
            })}
          </div>
          {notes.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold">{UI.simplified}</h3>
              <ul className="mt-1.5 list-disc space-y-1.5 pl-4 text-sm text-ink-soft">
                {notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-6">
            <h3 className="text-sm font-semibold">{UI.sources}</h3>
            <ul className="mt-1.5 space-y-1.5 text-sm">
              {sources.map((s) => (
                <li key={s}>
                  <a
                    href={SOURCES[s].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-ink underline decoration-line underline-offset-3 hover:decoration-ink"
                  >
                    {SOURCES[s].label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </dialog>
  );
}

/** A shape per status, so the mark never relies on colour: filled dot, half dot, ring, square. */
function StatusMark({ status }: { status: ClaimStatus }) {
  return (
    <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0 text-graphite" aria-hidden="true">
      {status === "documented" && <circle cx="6" cy="6" r="4.2" fill="currentColor" />}
      {status === "simplified" && (
        <>
          <circle cx="6" cy="6" r="4" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M6 2 A4 4 0 0 1 6 10 Z" fill="currentColor" />
        </>
      )}
      {status === "general" && <circle cx="6" cy="6" r="4" fill="none" stroke="currentColor" strokeWidth="1.4" />}
      {status === "site" && <rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.4" />}
    </svg>
  );
}
