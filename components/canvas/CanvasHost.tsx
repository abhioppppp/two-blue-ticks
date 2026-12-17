"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, type ReactNode } from "react";
import { useEnvStore } from "@/stores/env";
import { labelLayer } from "./labelLayer";

const Experience = dynamic(() => import("./Experience"), { ssr: false });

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

/**
 * Hosts the persistent canvas behind the page. Server render: the daylight background only. After mount, if WebGL2
 * is available, the engine chunk loads (`ssr: false`) and fades in on its first frame. Without it the story still
 * works in HTML (the full illustrated no-WebGL version is a later phase).
 */
export function CanvasHost() {
  const engine = useEnvStore((s) => s.engine);
  const canvasKey = useEnvStore((s) => s.canvasKey);

  useEffect(() => {
    useEnvStore.setState(hasWebGL2() ? { engine: "loading" } : { engine: "unsupported" });
  }, []);

  useEffect(() => {
    document.documentElement.dataset.engine = engine;
  }, [engine]);

  const mounted = engine === "loading" || engine === "ready" || engine === "lost";
  return (
    <section
      aria-label="3D view of the journey"
      className="pointer-events-none fixed inset-0 z-0 bg-sky-morning"
      data-engine-status={engine}
    >
      {mounted && (
        <div className="absolute inset-0 transition-opacity duration-500" style={{ opacity: engine === "ready" || engine === "lost" ? 1 : 0 }}>
          <CanvasErrorBoundary key={canvasKey}>
            <Experience key={canvasKey} />
          </CanvasErrorBoundary>
        </div>
      )}
      <div ref={(el) => void (labelLayer.current = el)} className="absolute inset-0 overflow-hidden" />
    </section>
  );
}
