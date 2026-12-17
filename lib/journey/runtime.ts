import { J_MAX, MILESTONES as M } from "@/config/journey";
import { ensureOpened, ensureSealed } from "@/lib/message/actions";
import { sameDiscrete, snapshot } from "@/lib/state/machine";
import { useJourneyStore } from "@/stores/journey";
import { useMessageStore } from "@/stores/message";

/**
 * Continuous journey progress, written once per tick by the scroll rig (or the dev slider) and read inside
 * `useFrame` by the 3D scene and by the route map marker. A plain object: no React state per frame.
 */
export const journey = { j: 0 };

/** Sets progress and updates the discrete snapshot only if something visible changed. */
export function setProgress(jRaw: number): void {
  const j = Math.min(J_MAX, Math.max(0, jRaw));
  journey.j = j;
  publish();
  // State follows position: past Send the message must be sealed, from scene 8 it must be opened,
  // however the visitor got there (scrolling, a jump, a refresh).
  if (j >= M.send) ensureSealed();
  if (j >= 8) ensureOpened();
}

function publish(): void {
  const next = snapshot(journey.j, useMessageStore.getState().override);
  if (!sameDiscrete(useJourneyStore.getState().snap, next)) useJourneyStore.setState({ snap: next });
}

if (typeof window !== "undefined") {
  useMessageStore.subscribe((s, prev) => {
    if (s.override !== prev.override) publish();
  });
}
