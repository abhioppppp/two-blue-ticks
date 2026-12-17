"use client";

import { useEffect, useState } from "react";
import { CanvasHost } from "@/components/canvas/CanvasHost";
import { wakeEngine } from "@/components/canvas/engine/TickerBridge";
import { Captions } from "@/components/ui/Captions";
import { DeeperPanel } from "@/components/ui/DeeperPanel";
import { MotionSync } from "@/components/ui/MotionSync";
import { StatusCard } from "@/components/ui/StatusCard";
import { SCENE_IDS, type SceneId } from "@/config/journey";
import { setOnline } from "@/lib/message/actions";
import { setProgress } from "@/lib/journey/runtime";
import { useMessageStore } from "@/stores/message";

/** Drives one scene from a slider instead of the scroll: same state machine, camera and objects. */
export function DevScene({ id }: { id: SceneId }) {
  const i = SCENE_IDS.indexOf(id);
  const [local, setLocal] = useState(0.5);
  const online = useMessageStore((s) => s.override === true);

  useEffect(() => {
    setProgress(i + local);
    wakeEngine();
  }, [i, local]);

  return (
    <>
      <CanvasHost />
      <MotionSync />
      <Captions />
      <DeeperPanel />
      <div className="fixed inset-x-0 top-0 z-30 flex flex-wrap items-center gap-4 bg-glass/90 px-4 py-2 text-sm">
        <strong>
          Scene {i}: {id}
        </strong>
        <label className="flex items-center gap-2">
          Progress
          <input
            type="range"
            min={0}
            max={0.999}
            step={0.001}
            value={local}
            onChange={(e) => setLocal(Number(e.target.value))}
            className="w-72"
          />
          <span className="tabular-nums">{(i + local).toFixed(3)}</span>
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={online} onChange={(e) => setOnline(e.target.checked)} />
          Friend online
        </label>
        <StatusCard />
      </div>
    </>
  );
}
