import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque, JetBrains_Mono, Noto_Sans_Devanagari, Noto_Sans_Tamil } from "next/font/google";

/**
 * Fonts, self-hosted by next/font at build time (no font CDN at runtime, which the CSP also forbids).
 * Atkinson Hyperlegible Next for reading, Bricolage Grotesque for headlines, JetBrains Mono only for ciphertext.
 * Noto Sans Devanagari and Tamil cover Hindi and Tamil messages; emoji use the system emoji font.
 */
export const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap", weight: "variable" });
export const text = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], variable: "--font-atkinson", display: "swap", weight: "variable" });
export const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap", weight: ["400", "600"] });
export const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-noto-deva", display: "swap", weight: ["400", "600"], preload: false });
export const taml = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-noto-taml", display: "swap", weight: ["400", "600"], preload: false });

export const fontVariables = [display, text, mono, deva, taml].map((f) => f.variable).join(" ");

/** Font stacks for canvas-drawn text (slip, ciphertext). The browser shapes Hindi, Tamil and emoji itself. */
export const canvasFonts = {
  text: `${text.style.fontFamily}, ${deva.style.fontFamily}, ${taml.style.fontFamily}, system-ui, sans-serif`,
  mono: `${mono.style.fontFamily}, ui-monospace, monospace`,
};
