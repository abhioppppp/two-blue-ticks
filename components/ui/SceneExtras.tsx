"use client";

import { SCENE_IDS } from "@/config/journey";
import { CAPTIONS, SERVER_ILLUSTRATION_NOTE } from "@/content/captions";
import { UI } from "@/content/ui";
import { SAMPLE_LABEL, SIMULATION_LABEL } from "@/lib/crypto/demo";
import { scrollToScene } from "@/lib/animation/scroll";
import { setOnline } from "@/lib/message/actions";
import { useJourneyStore } from "@/stores/journey";
import { useMessageStore } from "@/stores/message";

/** Scenes 3 and 5: the real ciphertext of the visitor's message, in violet, with the simulation label. */
export function CipherBlock({ note }: { note?: boolean }) {
  const cipher = useMessageStore((s) => s.cipherB64);
  const status = useMessageStore((s) => s.sealStatus);
  return (
    <div className="mt-3">
      <p className="mb-1 text-sm font-semibold text-ink">{UI.cipherHeading}</p>
      <p className="sr-only">Shown as scrambled letters and numbers.</p>
      <p
        aria-hidden="true"
        data-testid="cipher"
        className="line-clamp-3 rounded-md bg-violet px-3 py-2 font-mono text-[0.8rem] leading-snug break-all text-violet-ink"
      >
        {cipher ?? "…"}
      </p>
      <p className="mt-1.5 text-xs text-ink-soft">{status === "sample" ? SAMPLE_LABEL : SIMULATION_LABEL}</p>
      {note && <p className="mt-1 text-xs text-ink-soft">{SERVER_ILLUSTRATION_NOTE}</p>}
    </div>
  );
}

/** Scene 6: what happens if your friend is offline, or online. */
export function OnlineSwitch() {
  const online = useMessageStore((s) => s.override === true);
  return (
    <div className="mt-3 flex items-start gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={online}
        onClick={() => setOnline(!online)}
        data-testid="online-switch"
        className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-pill transition-colors ${online ? "bg-graphite" : "bg-line"}`}
        aria-labelledby="online-label"
        aria-describedby="online-desc"
      >
        <span
          className={`absolute top-1 left-1 h-5 w-5 rounded-pill bg-glass shadow transition-transform ${online ? "translate-x-5" : ""}`}
          aria-hidden="true"
        />
      </button>
      <div className="text-sm">
        <p id="online-label" className="font-semibold text-ink">
          {UI.onlineLabel}: {online ? "on" : "off"}
        </p>
        <p id="online-desc" className="text-ink-soft">
          {online ? UI.onlineOn : UI.onlineOff}
        </p>
      </div>
    </div>
  );
}

/** Scene 8: the real verify-then-decrypt result, shown once the 3D capsule has opened. */
export function OpenResult() {
  const who = useJourneyStore((s) => s.snap.who);
  const status = useMessageStore((s) => s.openStatus);
  const opened = useMessageStore((s) => s.opened);
  const ready = who === "both";
  let line: string = UI.sealWaiting;
  if (ready && status === "verifying") line = UI.sealChecking;
  if (ready && status === "opened") line = UI.sealOk;
  if (ready && status === "sample") line = UI.sealSample;
  if (ready && status === "rejected") line = UI.sealRejected;
  return (
    <div className="mt-3" data-testid="open-result" data-status={ready ? status : "waiting"}>
      <p className="text-sm font-semibold text-ink">{line}</p>
      {ready && opened !== null && (status === "opened" || status === "sample") && (
        <p className="mt-1.5 rounded-md bg-amber px-3 py-2 text-base break-words text-amber-ink">{opened}</p>
      )}
      <p className="mt-1.5 text-xs text-ink-soft">{SIMULATION_LABEL}</p>
    </div>
  );
}

/** Scene 10: every stop, to watch any part again. */
export function StopList() {
  return (
    <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Stops">
      {SCENE_IDS.slice(0, -1).map((id, i) => (
        <li key={id}>
          <button
            type="button"
            onClick={() => scrollToScene(id)}
            className="min-h-9 rounded-pill bg-plaster px-3 text-sm text-ink ring-1 ring-line hover:ring-graphite"
          >
            <span className="text-ink-soft">{i + 1}</span> {CAPTIONS[id].name}
          </button>
        </li>
      ))}
    </ul>
  );
}
