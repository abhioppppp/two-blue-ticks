"use client";

import { useEffect, useId, useRef, useState } from "react";
import { SETTINGS } from "@/content/ui";
import { play, setSoundEnabled } from "@/lib/audio/sound";
import { useEnvStore } from "@/stores/env";
import { useSettingsStore, type MotionChoice, type QualityChoice } from "@/stores/settings";

const QUALITY_CHOICES: readonly QualityChoice[] = ["auto", "high", "medium", "low", "illustrated"];
const MOTION_CHOICES: readonly MotionChoice[] = ["system", "reduce", "full"];

/** Sound, off by default (brief §9). A real toggle button: its state is in its name for screen readers. */
export function SoundToggle() {
  const on = useSettingsStore((s) => s.sound);
  return (
    <button
      type="button"
      aria-pressed={on}
      data-testid="sound-toggle"
      onClick={() => {
        const next = !on;
        useSettingsStore.setState({ sound: next });
        // Inside the click, so the browser lets the sound start.
        setSoundEnabled(next);
        if (next) play("on");
      }}
      className="press pointer-events-auto inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-pill bg-glass/90 px-2.5 text-sm font-semibold text-ink ring-1 ring-line hover:ring-graphite xl:px-3.5"
    >
      <SpeakerIcon on={on} />
      <span className="sr-only xl:not-sr-only">{on ? SETTINGS.soundOn : SETTINGS.soundOff}</span>
    </button>
  );
}

/**
 * Settings: picture quality and motion. A small panel under its button; Esc or a click outside closes it and focus
 * goes back to the button. Choices are saved in this browser (stores/settings.ts) and apply at once.
 */
export function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const quality = useSettingsStore((s) => s.quality);
  const motion = useSettingsStore((s) => s.motion);
  const now = useEnvStore((s) => s.quality);
  const engine = useEnvStore((s) => s.engine);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      button.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onDown, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onDown, true);
    };
  }, [open]);

  const no3d = engine === "unsupported" || engine === "error";

  return (
    <div className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        data-testid="settings-button"
        onClick={() => setOpen((o) => !o)}
        className="press pointer-events-auto inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-pill bg-glass/90 px-2.5 text-sm font-semibold text-ink ring-1 ring-line hover:ring-graphite xl:px-3.5"
      >
        <GearIcon />
        <span className="sr-only xl:not-sr-only">{SETTINGS.open}</span>
      </button>
      <div
        ref={panel}
        id={`${id}-panel`}
        role="dialog"
        aria-label={SETTINGS.heading}
        data-on={open}
        inert={!open}
        data-testid="settings-panel"
        className="fade pointer-events-auto absolute top-full right-0 z-40 mt-2 w-[min(20rem,calc(100vw-1.5rem))] origin-top-right rounded-lg bg-glass px-4 pt-3 pb-4 text-sm text-ink shadow-[0_18px_40px_-18px_rgb(74_79_85/0.55)] ring-1 ring-line data-[on=false]:-translate-y-1"
      >
        <fieldset>
          <legend className="font-semibold">{SETTINGS.quality}</legend>
          <div className="mt-1.5 grid gap-0.5">
            {QUALITY_CHOICES.map((q) => (
              <Choice
                key={q}
                name={`${id}-quality`}
                checked={quality === q}
                disabled={no3d && q !== "illustrated"}
                onChange={() => useSettingsStore.setState({ quality: q })}
                testId={`quality-${q}`}
              >
                {SETTINGS.qualityOptions[q]}
                {q === "auto" && quality === "auto" && engine === "ready" && (
                  <span className="text-ink-soft">
                    {" "}
                    ({SETTINGS.qualityNow} {SETTINGS.tierNames[now.tier]})
                  </span>
                )}
              </Choice>
            ))}
          </div>
          <p className="mt-1 text-xs text-ink-soft">{SETTINGS.qualityNote}</p>
        </fieldset>
        <fieldset className="mt-3">
          <legend className="font-semibold">{SETTINGS.motion}</legend>
          <div className="mt-1.5 grid gap-0.5">
            {MOTION_CHOICES.map((m) => (
              <Choice key={m} name={`${id}-motion`} checked={motion === m} onChange={() => useSettingsStore.setState({ motion: m })} testId={`motion-${m}`}>
                {SETTINGS.motionOptions[m]}
              </Choice>
            ))}
          </div>
          <p className="mt-1 text-xs text-ink-soft">{SETTINGS.motionNote}</p>
        </fieldset>
        <p className="mt-3 border-t border-line pt-2 text-xs text-ink-soft">{SETTINGS.saved}</p>
      </div>
    </div>
  );
}

function Choice({
  name,
  checked,
  disabled = false,
  onChange,
  testId,
  children,
}: {
  name: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  testId: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`flex min-h-9 items-center gap-2.5 rounded-md px-1.5 ${disabled ? "text-ink-soft/70" : "cursor-pointer hover:bg-plaster"}`}>
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onChange} data-testid={testId} className="h-4 w-4 accent-ink" />
      <span>{children}</span>
    </label>
  );
}

function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className="h-[1.1rem] w-[1.1rem]" aria-hidden="true">
      <path d="M3 7.5 H6 L10.5 4 V16 L6 12.5 H3 Z" fill="currentColor" />
      {on ? (
        <path d="M13 7.2 a4 4 0 0 1 0 5.6 M15.3 5 a7 7 0 0 1 0 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      ) : (
        <path d="M13.2 7.6 L17.6 12.4 M17.6 7.6 L13.2 12.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      )}
    </svg>
  );
}

function GearIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-[1.1rem] w-[1.1rem]" aria-hidden="true">
      <path
        d="M4 6 H16 M4 14 H16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="7.5" cy="6" r="2" fill="var(--color-glass)" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12.5" cy="14" r="2" fill="var(--color-glass)" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
