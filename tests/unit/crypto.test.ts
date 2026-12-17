import { describe, expect, it } from "vitest";
import {
  DEFAULT_MESSAGE,
  effectiveMessage,
  graphemes,
  limitMessage,
  MAX_GRAPHEMES,
  open,
  seal,
  TamperedError,
  toBase64,
} from "@/lib/crypto/demo";

const SAMPLES = [
  "Reached home safe?",
  "Pahunch gaye? 🏠✅👍🏽",
  "घर पहुँच गए? सब ठीक है ना?",
  "வீட்டுக்கு பத்திரமா போயிட்டியா?",
  "x".repeat(80),
  "Supercalifragilisticexpialidocious".repeat(2),
  '<img src=x onerror="alert(1)"><b>hi</b>',
  "👨‍👩‍👧‍👦 family emoji and 🇮🇳 flag",
];

describe("encryption demo", () => {
  it.each(SAMPLES)("decrypts back to the exact original: %s", async (text) => {
    const sealed = await seal(text);
    expect(toBase64(sealed.ciphertext)).not.toContain(text);
    expect(await open(sealed)).toBe(text);
  });

  it("uses a fresh key and IV each time, so the same text never gives the same ciphertext", async () => {
    const a = await seal("same");
    const b = await seal("same");
    expect(toBase64(a.ciphertext)).not.toBe(toBase64(b.ciphertext));
    expect(toBase64(a.iv)).not.toBe(toBase64(b.iv));
  });

  it.each(["ciphertext", "iv", "mac"] as const)("rejects a changed %s before decrypting", async (part) => {
    const sealed = await seal("Reached home safe?");
    const bytes = new Uint8Array(sealed[part]);
    bytes[0] = bytes[0]! ^ 0x01;
    await expect(open({ ...sealed, [part]: bytes })).rejects.toBeInstanceOf(TamperedError);
  });
});

describe("message limits", () => {
  it("counts emoji and Indic clusters as one character each", () => {
    expect(graphemes("👨‍👩‍👧‍👦").length).toBe(1);
    expect(graphemes("घर").length).toBe(2);
  });

  it("cuts at 80 characters without breaking a character", () => {
    const long = "🙂".repeat(100);
    expect(graphemes(limitMessage(long)).length).toBe(MAX_GRAPHEMES);
    expect(limitMessage("line one\nline two")).toBe("line one line two");
  });

  it("uses the default for an empty message", () => {
    expect(effectiveMessage("   ")).toBe(DEFAULT_MESSAGE);
    expect(effectiveMessage(" hi ")).toBe("hi");
  });
});
