/**
 * Sound (brief §9: off by default, with a clear toggle). Every sound is made here with the Web Audio API from
 * oscillators and noise: no audio files, nothing downloaded, nothing to license. The AudioContext is created only
 * when the visitor turns sound on (a click, so the browser allows it), and suspended while the tab is hidden.
 */
export type SoundName = "send" | "seal" | "scan" | "sent" | "delivered" | "unlock" | "read" | "cut" | "retry" | "on";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let enabled = false;
const lastPlayed = new Map<SoundName, number>();
let lastAny = 0;

/** Master volume: sounds sit under the story, never over it. */
const VOLUME = 0.5;

function context(): AudioContext | null {
  if (!enabled) return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
    master = ctx.createGain();
    master.gain.value = VOLUME;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.5), ctx.sampleRate);
    const data = noise.getChannelData(0);
    // A fixed pseudo-random sequence: the same texture every time, no Math.random needed.
    let x = 0x2545f491;
    for (let i = 0; i < data.length; i++) {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      data[i] = ((x >>> 0) / 0xffffffff) * 2 - 1;
    }
  }
  if (ctx.state === "suspended" && !document.hidden) void ctx.resume();
  return ctx;
}

/** Whether an AudioContext exists (for tests: none until sound is turned on). */
export function audioStarted(): boolean {
  return ctx !== null;
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  if (on) context();
  else if (ctx && ctx.state === "running") void ctx.suspend();
}

export function onVisibility(hidden: boolean): void {
  if (!ctx) return;
  if (hidden) void ctx.suspend();
  else if (enabled) void ctx.resume();
}

/** A pitched note with a quick attack and an exponential fade. */
function tone(c: AudioContext, out: AudioNode, at: number, freq: number, dur: number, gain: number, type: OscillatorType = "sine", toFreq?: number) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + dur + 0.02);
}

/** Filtered noise: a click (short, high) or a whoosh (longer, swept). */
function hiss(c: AudioContext, out: AudioNode, at: number, dur: number, gain: number, from: number, to = from, q = 1.2) {
  if (!noise) return;
  const src = c.createBufferSource();
  src.buffer = noise;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = q;
  f.frequency.setValueAtTime(from, at);
  if (to !== from) f.frequency.exponentialRampToValueAtTime(to, at + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.02, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f).connect(g).connect(out);
  src.start(at);
  src.stop(at + dur + 0.02);
}

/** The same sound twice within this long is one sound (fast scrolling back and forth). */
const REPEAT_MS = 180;

export function play(name: SoundName): void {
  const c = context();
  if (!c || !master || c.state !== "running") return;
  const now = performance.now();
  if (now - (lastPlayed.get(name) ?? -Infinity) < REPEAT_MS || now - lastAny < 50) return;
  lastPlayed.set(name, now);
  lastAny = now;
  const t = c.currentTime + 0.01;
  const m = master;
  switch (name) {
    case "on":
      tone(c, m, t, 660, 0.12, 0.12);
      tone(c, m, t + 0.07, 990, 0.16, 0.1);
      break;
    case "send":
      // Off it goes: a soft rising whoosh.
      hiss(c, m, t, 0.32, 0.16, 500, 2600, 0.9);
      break;
    case "seal":
      // The vault closing: a low thump, then the latch.
      tone(c, m, t, 120, 0.3, 0.5, "sine", 52);
      hiss(c, m, t, 0.08, 0.12, 900);
      hiss(c, m, t + 0.16, 0.035, 0.22, 3800, 3800, 2);
      tone(c, m, t + 0.16, 1700, 0.05, 0.08, "triangle");
      break;
    case "scan":
      // The scanner reads: a quiet sweep.
      tone(c, m, t, 420, 0.42, 0.07, "sine", 760);
      tone(c, m, t + 0.02, 840, 0.38, 0.03, "sine", 1520);
      break;
    case "sent":
      tone(c, m, t, 2000, 0.05, 0.18, "triangle");
      hiss(c, m, t, 0.025, 0.08, 5000, 5000, 3);
      break;
    case "delivered":
      tone(c, m, t, 2000, 0.05, 0.18, "triangle");
      tone(c, m, t + 0.08, 2240, 0.05, 0.16, "triangle");
      break;
    case "unlock":
      hiss(c, m, t, 0.035, 0.18, 3400, 3400, 2);
      tone(c, m, t + 0.05, 523, 0.3, 0.12);
      tone(c, m, t + 0.13, 784, 0.4, 0.11);
      break;
    case "read":
      tone(c, m, t, 880, 0.45, 0.13);
      tone(c, m, t + 0.1, 1319, 0.6, 0.11);
      break;
    case "cut":
      tone(c, m, t, 150, 0.22, 0.16, "sawtooth", 80);
      break;
    case "retry":
      tone(c, m, t, 1250, 0.045, 0.07, "triangle");
      break;
  }
}
