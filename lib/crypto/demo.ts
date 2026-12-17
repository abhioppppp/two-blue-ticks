/**
 * The encryption demo (docs/BLUEPRINT.md §8, docs/FACTS.md `demo.*`). Real but simplified: throwaway keys made in
 * this browser, AES-256-CBC for secrecy and HMAC-SHA256 over IV + ciphertext for integrity, verified before
 * decrypting. Educational simulation. Not WhatsApp's actual implementation: no key exchange, no ratchet, no
 * WhatsApp message format.
 *
 * The plaintext lives only in memory. Nothing here stores, logs or sends it.
 */

export const SIMULATION_LABEL = "Educational simulation. Not WhatsApp's actual implementation.";

export interface SealedMessage {
  iv: Uint8Array<ArrayBuffer>;
  ciphertext: Uint8Array<ArrayBuffer>;
  mac: Uint8Array<ArrayBuffer>;
  /** Kept only so scene 8 can open it; a real recipient would derive its own copy. */
  keys: { aes: CryptoKey; hmac: CryptoKey };
}

export class TamperedError extends Error {
  constructor() {
    super("The capsule was changed after it was sealed, so it was rejected.");
    this.name = "TamperedError";
  }
}

function subtle(): SubtleCrypto {
  const s = globalThis.crypto?.subtle;
  if (!s) throw new Error("Web Crypto is not available here.");
  return s;
}

export function cryptoAvailable(): boolean {
  return typeof globalThis.crypto?.subtle?.encrypt === "function";
}

function concat(a: Uint8Array, b: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

/** Encrypts the text with fresh, throwaway keys. */
export async function seal(text: string): Promise<SealedMessage> {
  const s = subtle();
  const aes = await s.generateKey({ name: "AES-CBC", length: 256 }, false, ["encrypt", "decrypt"]);
  const hmac = await s.generateKey({ name: "HMAC", hash: "SHA-256", length: 256 }, false, ["sign", "verify"]);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const plain = new TextEncoder().encode(text);
  const ciphertext = new Uint8Array(await s.encrypt({ name: "AES-CBC", iv }, aes, plain));
  const mac = new Uint8Array(await s.sign("HMAC", hmac, concat(iv, ciphertext)));
  return { iv, ciphertext, mac, keys: { aes, hmac } };
}

/** Verifies the HMAC first; only then decrypts. Throws `TamperedError` if anything was changed. */
export async function open(m: SealedMessage): Promise<string> {
  const s = subtle();
  const ok = await s.verify("HMAC", m.keys.hmac, m.mac, concat(m.iv, m.ciphertext));
  if (!ok) throw new TamperedError();
  const plain = await s.decrypt({ name: "AES-CBC", iv: m.iv }, m.keys.aes, m.ciphertext);
  return new TextDecoder("utf-8", { fatal: true }).decode(plain);
}

export function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

/** Shown, and labelled as a sample, when this browser cannot run Web Crypto (for example on plain http). */
export const SAMPLE_CIPHERTEXT = "89d6sI+y/EyYc1Gwblqt54GLoLwh3OuTocBv96VvuTQ=";
export const SAMPLE_LABEL = "Sample ciphertext: this browser could not run the encryption, so this was made earlier.";

/** Counts what a reader sees as characters (emoji and Indic clusters count once). */
export function graphemes(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

export const MAX_GRAPHEMES = 80;
export const DEFAULT_MESSAGE = "Reached home safe?";

/** Limits typed or pasted text to 80 characters without splitting an emoji or a cluster. */
export function limitMessage(text: string): string {
  const g = graphemes(text.replace(/[\r\n]+/g, " "));
  return g.length > MAX_GRAPHEMES ? g.slice(0, MAX_GRAPHEMES).join("") : g.join("");
}

/** The message that travels: what was typed, or the default if the box is empty. */
export function effectiveMessage(draft: string): string {
  const t = draft.trim();
  return t.length > 0 ? limitMessage(t) : DEFAULT_MESSAGE;
}
