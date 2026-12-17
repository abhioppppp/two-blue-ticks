"use client";

import { DISCLAIMER } from "@/content/captions";
import { SITE } from "@/content/site";
import { UI } from "@/content/ui";
import { announce } from "@/lib/a11y/announce";
import { scrollToProgress } from "@/lib/animation/scroll";
import { resetMessage } from "@/lib/message/actions";

/**
 * The end of the page, after the journey (j = 11): Replay, a link to share (the site address only, never the
 * message), credits and the disclaimer.
 */
export function EndFooter() {
  const replay = () => {
    resetMessage();
    scrollToProgress(0, { immediate: true });
    window.setTimeout(() => document.querySelector<HTMLInputElement>("[data-testid=composer-input]")?.focus({ preventScroll: true }), 50);
  };
  const copy = async () => {
    const url = `${window.location.origin}/`;
    try {
      await navigator.clipboard.writeText(url);
      announce(UI.linkCopied);
    } catch {
      announce(url);
    }
  };

  return (
    <footer className="relative z-30 rounded-t-[1.75rem] bg-plaster px-6 pt-10 pb-12 text-ink shadow-[0_-18px_40px_-24px_rgb(74_79_85/0.5)] md:px-12 md:pt-14">
      <div className="mx-auto max-w-3xl">
        <h2 className="font-display text-3xl leading-tight font-semibold text-balance md:text-4xl">{UI.endHeading}</h2>
        <p className="mt-3 max-w-xl text-lg text-pretty text-ink-soft">{UI.endBody}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={replay}
            data-testid="replay"
            className="min-h-12 rounded-md bg-ink px-5 font-semibold text-plaster"
          >
            {UI.replay}
          </button>
          <button type="button" onClick={copy} className="min-h-12 rounded-md px-5 font-semibold ring-1 ring-line hover:ring-graphite">
            {UI.copyLink}
          </button>
        </div>
        <p className="mt-10 text-base">
          {UI.madeBy} {SITE.author}.{" "}
          {Object.values(SITE.links).map((l, i) => (
            <span key={l.href}>
              {i > 0 && ", "}
              <a href={l.href} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-4 hover:decoration-ink">
                {l.label}
              </a>
            </span>
          ))}
          .
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          No accounts, no tracking. The message you typed never left this tab. Built with three.js, React Three Fiber, GSAP
          and Lenis.
        </p>
        <p className="mt-6 border-t border-line pt-4 text-sm text-ink-soft" data-testid="disclaimer">
          {DISCLAIMER}
        </p>
      </div>
    </footer>
  );
}
