"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { UI } from "@/content/ui";
import { gsap } from "@/lib/animation/gsap";
import { journey } from "@/lib/journey/runtime";
import { crossfade } from "@/lib/motion/still";
import { showsIllustrations, useEnvStore } from "@/stores/env";
import { useSettingsStore } from "@/stores/settings";
import { labelLayer } from "./labelLayer";

const Experience = dynamic(() => import("./Experience"), { ssr: false });
const Illustrated = dynamic(() => import("../fallback/Illustrated"), { ssr: false });

class CanvasErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(error: unknown) {
    console.error("[engine] 3D view failed", error);
    useEnvStore.setState({ engine: "error", engineNote: "The 3D view couldn't start." });
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

function hasWebGL2(): boolean {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

/** The poster is the 3D view's first frame (scene 0), so it only fits while the visitor is still at the start. */
const POSTER_UNTIL_J = 0.9;

/**
 * Hosts the persistent canvas behind the page. The loading sequence: the server render has the interface (usable at
 * once) over a still of scene 0's first frame (the poster); the 3D engine chunk then loads (`ssr: false`) and fades
 * in over the poster on its first frame. Without WebGL2, after an error, or when the visitor picks them in Settings,
 * the illustrated version takes the canvas's place (components/fallback/Illustrated.tsx).
 */
export function CanvasHost() {
  const engine = useEnvStore((s) => s.engine);
  const canvasKey = useEnvStore((s) => s.canvasKey);
  const choice = useSettingsStore((s) => s.quality);
  const [poster, setPoster] = useState(true);
  const posterImg = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (choice === "illustrated") {
      useEnvStore.setState({ engine: "off", engineNote: null });
      return;
    }
    const now = useEnvStore.getState().engine;
    if (now === "checking" || now === "off") useEnvStore.setState(hasWebGL2() ? { engine: "loading" } : { engine: "unsupported" });
  }, [choice]);

  useEffect(() => {
    document.documentElement.dataset.engine = engine;
    if (engine !== "checking" && engine !== "loading") {
      // Keep the poster for its fade, then take it out of the page.
      const t = window.setTimeout(() => setPoster(false), 700);
      return () => window.clearTimeout(t);
    }
    // While waiting, the poster shows only near the start (a refresh halfway lands elsewhere).
    const tick = () => {
      if (posterImg.current) posterImg.current.style.opacity = journey.j < POSTER_UNTIL_J ? "1" : "0";
    };
    tick();
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [engine]);

  const mounted = engine === "loading" || engine === "ready" || engine === "lost";
  const illustrated = showsIllustrations(engine);
  const waiting = engine === "checking" || engine === "loading";
  return (
    <section
      aria-label="3D view of the journey"
      className="pointer-events-none fixed inset-0 z-0 bg-sky-morning"
      data-engine-status={engine}
    >
      {poster && (
        <picture>
          <source media="(max-width: 767px)" srcSet="/poster-mobile.webp" />
          {/* Decorative: the scene's section describes it. Same frame as the 3D view's first, so the fade is seamless. */}
          <img
            ref={posterImg}
            src="/poster-desktop.webp"
            alt=""
            fetchPriority="high"
            decoding="async"
            data-testid="poster"
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
            style={waiting ? undefined : { opacity: 0 }}
          />
        </picture>
      )}
      {mounted && (
        <div className="absolute inset-0 transition-opacity duration-500" style={{ opacity: engine === "ready" || engine === "lost" ? 1 : 0 }}>
          <CanvasErrorBoundary key={canvasKey}>
            <Experience key={canvasKey} />
          </CanvasErrorBoundary>
        </div>
      )}
      {illustrated && <Illustrated />}
      {/* Reduced motion: the previous frame, faded out over the new one when the still changes (lib/motion/still.ts). */}
      <canvas ref={(el) => void (crossfade.el = el)} aria-hidden="true" data-testid="crossfade" className="absolute inset-0 h-full w-full" style={{ opacity: 0 }} />
      <div ref={(el) => void (labelLayer.current = el)} className="absolute inset-0 overflow-hidden" />
      <p
        role="status"
        data-on={engine === "loading"}
        data-testid="loading"
        className="fade absolute top-[8.9rem] left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-pill bg-glass/90 py-1.5 pr-3.5 pl-3 text-sm text-ink-soft shadow-sm ring-1 ring-line md:top-[5.2rem]"
      >
        <span className="loading-dot" aria-hidden="true" />
        {engine === "loading" ? UI.loading : ""}
      </p>
    </section>
  );
}
