import type { CSSProperties } from "react";
import { CanvasHost } from "@/components/canvas/CanvasHost";
import { Captions } from "@/components/ui/Captions";
import { Chrome } from "@/components/ui/Chrome";
import { DeeperPanel } from "@/components/ui/DeeperPanel";
import { EndFooter } from "@/components/ui/EndFooter";
import { ExperimentDriver } from "@/components/ui/ExperimentDriver";
import { JOURNEY_END_ID, JourneyScroll } from "@/components/ui/JourneyScroll";
import { MotionSync } from "@/components/ui/MotionSync";
import { RecordMode } from "@/components/ui/RecordMode";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
import { SoundSync } from "@/components/ui/SoundSync";
import { SCENES } from "@/config/journey";
import { CAPTIONS, DISCLAIMER } from "@/content/captions";
import { SITE } from "@/content/site";
import { ANNOUNCER_ID } from "@/lib/a11y/announce";
import { headingId } from "@/lib/animation/scroll";

/**
 * One page, one scroll. Each scene is a section whose height is its scroll length; its headline, sentence and a
 * plain description of the 3D view are in the section for screen readers. The visible interface is fixed over the
 * canvas and reads the same state.
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ record?: string | string[] }>;
}) {
  const params = await searchParams;
  const record = params.record === "1";
  return (
    <>
      <CanvasHost />
      <MotionSync />
      <SmoothScroll />
      <JourneyScroll />
      {record ? <RecordMode /> : null}
      <ExperimentDriver />
      <SoundSync />
      {record ? null : (
        <>
          <Chrome />
          <Captions />
          <DeeperPanel />
        </>
      )}
      <main className="pointer-events-none relative z-[1]">
        <h1 className="sr-only">
          {SITE.name}: what happens to a message between pressing Send and seeing two blue ticks. {DISCLAIMER}
        </h1>
        {SCENES.map((s) => {
          const c = CAPTIONS[s.id];
          return (
            <section
              key={s.id}
              id={s.id}
              className="scene"
              aria-labelledby={headingId(s.id)}
              style={{ "--len-d": s.length.desktop, "--len-m": s.length.mobile } as CSSProperties}
            >
              <div className="sr-only">
                <h2 id={headingId(s.id)} tabIndex={-1}>
                  {c.headline}
                </h2>
                <p>{c.sentence}</p>
                <p>{c.describe}</p>
              </div>
            </section>
          );
        })}
        {/* Run-up after the last scene, so it gets its full scroll length before the footer arrives. */}
        <div aria-hidden="true" className="h-[100vh] max-md:h-[100svh]" />
      </main>
      <div id={JOURNEY_END_ID}>
        <EndFooter />
      </div>
      <div id={ANNOUNCER_ID} aria-live="polite" className="sr-only" />
    </>
  );
}
