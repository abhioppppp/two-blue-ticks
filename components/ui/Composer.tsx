"use client";

import { useEffect, useId } from "react";
import { PRIVACY_NOTE } from "@/content/captions";
import { UI } from "@/content/ui";
import { DEFAULT_MESSAGE, graphemes, MAX_GRAPHEMES } from "@/lib/crypto/demo";
import { scrollToProgress } from "@/lib/animation/scroll";
import { ensureSealed, setDraft } from "@/lib/message/actions";
import { useJourneyStore } from "@/stores/journey";
import { useMessageStore } from "@/stores/message";

/**
 * Scene 0: type a message (80 characters, counted as a reader sees them) and press Send. The text stays in memory
 * and is shown as plain text only. The privacy note sits right under the input. On phones the sheet rides above
 * the on-screen keyboard (visualViewport), so the input is never covered.
 */
export function Composer() {
  const id = useId();
  const draft = useMessageStore((s) => s.draft);
  const sentText = useMessageStore((s) => s.sentText);
  const sent = useJourneyStore((s) => s.snap.ticks !== "none");
  const count = graphemes(draft).length;

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement;
    const update = () => {
      const covered = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      root.style.setProperty("--kb-offset", `${Math.round(covered)}px`);
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      root.style.setProperty("--kb-offset", "0px");
    };
  }, []);

  return (
    <form
      className="mt-4"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        ensureSealed();
        (document.activeElement as HTMLElement | null)?.blur();
        scrollToProgress(1.04);
      }}
    >
      <label htmlFor={`${id}-msg`} className="mb-1.5 block text-sm font-semibold text-ink">
        {UI.composerLabel}
      </label>
      <div className="flex items-stretch gap-2">
        <input
          id={`${id}-msg`}
          type="text"
          inputMode="text"
          enterKeyHint="send"
          autoCapitalize="sentences"
          autoCorrect="off"
          spellCheck={false}
          placeholder={DEFAULT_MESSAGE}
          value={sent ? (sentText ?? draft) : draft}
          readOnly={sent}
          onChange={(e) => setDraft(e.target.value)}
          aria-describedby={`${id}-count ${id}-privacy`}
          data-testid="composer-input"
          className="min-h-12 min-w-0 flex-1 rounded-md border border-line bg-glass px-3.5 text-base text-ink placeholder:text-ink-soft/80 read-only:bg-plaster focus:border-graphite focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-ink"
        />
        <button
          type="submit"
          disabled={sent}
          className="min-h-12 rounded-md bg-ink px-5 font-semibold text-plaster transition-opacity disabled:opacity-40"
          data-testid="composer-send"
        >
          {UI.send}
        </button>
      </div>
      <div className="mt-1.5 flex items-start justify-between gap-3 text-sm">
        <p id={`${id}-privacy`} className="text-ink-soft">
          {sent ? UI.sentNote : PRIVACY_NOTE}
        </p>
        <span id={`${id}-count`} className="shrink-0 text-ink-soft tabular-nums">
          <span className="sr-only">Characters used: </span>
          {count}/{MAX_GRAPHEMES}
        </span>
      </div>
    </form>
  );
}
