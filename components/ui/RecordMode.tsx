"use client";

import { useEffect } from "react";
import { gsap } from "@/lib/animation/gsap";
import { layout, scrollToOffset } from "@/lib/animation/scroll";
import { ensureOpened, ensureSealed, setDraft } from "@/lib/message/actions";

const CUT_MESSAGE = "Reached home safe?";

/** A URL-only recording cut. The message stays in memory, while scroll and j drive the same state machine. */
export function RecordMode() {
  useEffect(() => {
    document.documentElement.dataset.record = "true";
    setDraft(CUT_MESSAGE);
    ensureSealed();

    const proxy = { j: 0 };
    const timeline = gsap.timeline();
    timeline.to(proxy, {
      j: 9.65,
      duration: 25,
      ease: "none",
      onUpdate: () => {
        if (proxy.j >= 8.6) ensureOpened();
        if (!layout.sections.length) return;
        const i = Math.min(layout.sections.length - 1, Math.floor(proxy.j));
        const start = layout.sections[i]?.top ?? 0;
        const end = i + 1 < layout.sections.length
          ? layout.sections[i + 1]!.top
          : layout.scrollEnd;
        scrollToOffset(start + (end - start) * (proxy.j - i), { immediate: true });
      },
    });
    return () => {
      timeline.kill();
      delete document.documentElement.dataset.record;
    };
  }, []);

  return null;
}
