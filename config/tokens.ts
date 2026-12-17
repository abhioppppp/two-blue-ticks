/**
 * Design tokens: the one source for DOM styling and 3D materials (docs/BLUEPRINT.md §5, direction A).
 * `npm run tokens` writes styles/tokens.css from this file; a unit test fails if the two drift.
 * No imports, so the generator script can load it directly with Node.
 */

/** Colours that carry meaning. Never used as decoration. */
export const meaning = {
  /** Readable text. Always a fill with `amberInk` on it; never a text colour (2.0:1 on white). */
  amber: "#f4a62a",
  amberInk: "#2a1b06",
  /** Darker amber for outlines on light surfaces (input focus ring of the message), 3.9:1 on white. */
  amberDeep: "#b86e00",
  /** Encrypted, unreadable. White on it: 7.5:1. */
  violet: "#5634d0",
  violetInk: "#ffffff",
  /** Receipts coming back. White on it 5.5:1; as text on plaster 5.0:1. */
  blue: "#1662db",
} as const;

/** The set and the interface: pale, matte, never competing with the meaning colours. */
export const neutral = {
  plaster: "#f5f4f0",
  card: "#dcdfe0",
  clay: "#e8d5c6",
  graphite: "#4a4f55",
  ink: "#1d2329",
  inkSoft: "#525b64",
  line: "#c9cdd0",
  glass: "#ffffff",
  tickGrey: "#6f7680",
} as const;

/** Daylight: softly tinted, from cool morning (scene 0) to golden afternoon (scene 10). */
export const daylight = {
  skyMorning: "#dfe8f0",
  skyAfternoon: "#f6e3cc",
  groundMorning: "#dbe4ec",
  groundAfternoon: "#f2dfcb",
  sunMorning: "#fff6e8",
  sunAfternoon: "#ffd9a8",
  shadeMorning: "#b9c8d8",
  shadeAfternoon: "#d8b89a",
  /** Scene 1 flashback: cooler, slightly desaturated light. */
  flashback: "#cfd9e6",
} as const;

/** Major-third scale in rem; body text is 17 px. */
export const typeScale = {
  xs: 0.75,
  sm: 0.875,
  base: 1.0625,
  lg: 1.25,
  xl: 1.563,
  "2xl": 1.953,
  "3xl": 2.441,
  "4xl": 3.052,
} as const;

export const radii = { sm: 0.5, md: 0.875, lg: 1.125, pill: 999 } as const;

export const breakpoints = { md: 768, lg: 1024, xl: 1440 } as const;

/** `ease` names are GSAP eases; `css` is the closest cubic-bezier for DOM transitions. */
export const motion = {
  micro: { ms: 150, ease: "power2.out", css: "cubic-bezier(0.25, 0.46, 0.45, 0.94)" },
  ui: { ms: 250, ease: "power2.out", css: "cubic-bezier(0.25, 0.46, 0.45, 0.94)" },
  sheet: { ms: 350, ease: "power3.out", css: "cubic-bezier(0.215, 0.61, 0.355, 1)" },
} as const;

export const tokens = { meaning, neutral, daylight, typeScale, radii, breakpoints, motion } as const;
export type DesignTokens = typeof tokens;
