"use client";

import { useEffect, useRef } from "react";
import { DEEPER } from "@/content/deeper";
import { FACTS, SOURCES, type FactId, type SourceKey } from "@/content/facts";
import { UI } from "@/content/ui";
import { useJourneyStore } from "@/stores/journey";

/**
 * Go deeper: a modal <dialog> (side panel on desktop, bottom sheet on mobile). Opening it pauses the journey:
 * scrolling is locked (SmoothScroll) and the 3D view holds its last frame (render gate). Esc or Close shuts it and
 * focus returns to the button that opened it. Every paragraph's facts are listed with their sources.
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

  const content = scene ? DEEPER[scene] : null;
  const facts: FactId[] = content ? [...new Set(content.paragraphs.flatMap((p) => p.facts))] : [];
  const sources: SourceKey[] = [...new Set(facts.flatMap((f) => FACTS[f].sources))];
  const simplified = facts.filter((f) => FACTS[f].status === "simplified" && "note" in FACTS[f]);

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
            {content.paragraphs.map((p) => (
              <p key={p.text}>{p.text}</p>
            ))}
          </div>
          {simplified.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold">{UI.simplified}</h3>
              <ul className="mt-1.5 space-y-1.5 text-sm text-ink-soft">
                {simplified.map((f) => {
                  const fact = FACTS[f] as { note?: string };
                  return <li key={f}>{fact.note}</li>;
                })}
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
