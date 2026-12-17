import type { Ticks } from "@/lib/state/machine";

/**
 * Original tick marks, drawn for this site: a short, slightly upturned check with rounded ends. The second check
 * sits offset to the right. Grey means sent or delivered; blue means read. A word always goes with them.
 */
const CHECK = "M2.2 8.6 L5.4 11.6 L12.6 3.6";
const CHECK_2 = "M7.6 11.2 L8.2 11.6 L15.4 3.6";

export function TickMark({ ticks, className = "h-4 w-6" }: { ticks: Ticks; className?: string }) {
  if (ticks === "none") return null;
  if (ticks === "clock") {
    return (
      <svg viewBox="0 0 18 16" className={className} aria-hidden="true" data-ticks="clock">
        <circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 4.8 V8 L10.2 9.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  const color = ticks === "read" ? "var(--color-blue)" : "var(--color-tick-grey)";
  return (
    <svg viewBox="0 0 18 16" className={className} aria-hidden="true" data-ticks={ticks} style={{ color }}>
      <path d={CHECK} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      {ticks !== "sent" && (
        <path d={CHECK_2} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

/** The route map marker: an amber slip while readable, a violet capsule while locked. */
export function CarrierMark({ carrier, className = "h-4 w-5" }: { carrier: "slip" | "capsule"; className?: string }) {
  return carrier === "slip" ? (
    <svg viewBox="0 0 20 16" className={className} aria-hidden="true">
      <rect x="2" y="3" width="16" height="10" rx="2" fill="var(--color-amber)" stroke="var(--color-amber-ink)" strokeWidth="1.2" />
      <path d="M5 7 H15 M5 9.8 H11" stroke="var(--color-amber-ink)" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 16" className={className} aria-hidden="true">
      <rect x="1.5" y="3" width="17" height="10" rx="5" fill="var(--color-violet)" />
      <path d="M10 3 V13" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" />
    </svg>
  );
}
