import type { DiagramId } from "@/content/deeper";
import { DIAGRAMS } from "@/content/ui";
import { TickMark } from "./icons";

/**
 * Small diagrams in the Go deeper panels, drawn in HTML so every word is real text. Colours keep their meanings:
 * amber chips are readable words, violet chips are locked, blue is receipts only, keys are graphite. Each colour
 * also has a word or an icon, so nothing relies on colour alone.
 */
export function Diagram({ id }: { id: DiagramId }) {
  if (id === "flow") return <Flow />;
  if (id === "messageKey") return <MessageKey />;
  return <Layers />;
}

function Figure({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <figure className="my-5 rounded-md bg-plaster p-4 ring-1 ring-line/70">
      {children}
      <figcaption className="mt-3 text-sm text-ink-soft">{caption}</figcaption>
    </figure>
  );
}

function Lock() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.6" fill="currentColor" />
      <path d="M5.2 7 V5.2 a2.8 2.8 0 0 1 5.6 0 V7" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function Chip({ kind, children }: { kind: "readable" | "locked"; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-sm font-semibold ${
        kind === "locked" ? "bg-violet text-violet-ink" : "bg-amber text-amber-ink"
      }`}
    >
      {kind === "locked" && <Lock />}
      {children}
    </span>
  );
}

/** Scene 0: the whole trip as three stops, with the receipts coming back. */
function Flow() {
  const d = DIAGRAMS.flow;
  const rows: { place: string; content: React.ReactNode }[] = [
    {
      place: d.you,
      content: (
        <>
          <Chip kind="readable">{d.words}</Chip>
          <span aria-hidden="true">→</span>
          <Chip kind="locked">{d.locked}</Chip>
        </>
      ),
    },
    {
      place: d.server,
      content: (
        <>
          <Chip kind="locked">{d.stillLocked}</Chip>
          <span className="text-sm text-ink-soft">{d.serverNote}</span>
        </>
      ),
    },
    {
      place: d.friend,
      content: (
        <>
          <Chip kind="locked">{d.locked}</Chip>
          <span aria-hidden="true">→</span>
          <Chip kind="readable">{d.words}</Chip>
        </>
      ),
    },
  ];
  return (
    <Figure caption={d.caption}>
      <div className="grid grid-cols-[auto_1fr] gap-x-3">
        <ol className="contents">
          {rows.map((r, i) => (
            <li key={r.place} className="contents">
              <div className="flex flex-col items-center" aria-hidden="true">
                <span className="mt-1.5 h-3 w-3 rounded-pill bg-graphite" />
                {i < rows.length - 1 && <span className="w-0.5 flex-1 bg-line" />}
              </div>
              <div className={i < rows.length - 1 ? "pb-4" : ""}>
                <p className="text-sm font-semibold text-ink">{r.place}</p>
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-ink">{r.content}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-4 border-t border-line pt-3">
        <p className="text-sm font-semibold text-blue">{d.receipts}</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
          {(["sent", "delivered", "read"] as const).map((t) => (
            <li key={t} className="inline-flex items-center gap-1.5">
              <TickMark ticks={t} className="h-3.5 w-4.5" />
              <span className={t === "read" ? "font-semibold text-blue" : ""}>{d.ticks[t]}</span>
            </li>
          ))}
        </ul>
      </div>
    </Figure>
  );
}

/** Scene 3: one message key, 80 bytes, split into its three parts. */
function MessageKey() {
  const d = DIAGRAMS.messageKey;
  return (
    <Figure caption={d.caption}>
      <p className="text-sm font-semibold text-ink">{d.title}</p>
      <div className="mt-2 flex overflow-hidden rounded-md text-sm text-plaster" role="list">
        {d.parts.map((p) => (
          <div
            key={p.name}
            role="listitem"
            className="border-r-2 border-plaster bg-graphite px-2 py-2 last:border-r-0"
            style={{ width: `${(p.bytes / 80) * 100}%` }}
          >
            <span className="block font-mono text-xs opacity-80">{p.bytes} bytes</span>
            <span className="block leading-tight font-semibold">{p.name}</span>
          </div>
        ))}
      </div>
    </Figure>
  );
}

/** Scene 4: the end-to-end lock inside the transport tunnel. */
function Layers() {
  const d = DIAGRAMS.layers;
  return (
    <Figure caption={d.caption}>
      <div className="rounded-lg border-2 border-dashed border-graphite/60 p-3">
        <p className="text-sm font-semibold text-ink">{d.outer}</p>
        <p className="text-sm text-ink-soft">{d.outerNote}</p>
        <div className="mt-2.5 rounded-md bg-violet p-3 text-violet-ink">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <Lock />
            {d.inner}
          </p>
          <p className="text-sm opacity-90">{d.innerNote}</p>
        </div>
      </div>
    </Figure>
  );
}
