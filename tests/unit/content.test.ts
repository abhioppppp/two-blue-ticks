import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SCENE_IDS } from "@/config/journey";
import { tokens } from "@/config/tokens";
import { CAPTIONS } from "@/content/captions";
import { DEEPER } from "@/content/deeper";
import { EXPERIMENTS } from "@/content/experiments";
import { FACTS, SOURCES, type Fact } from "@/content/facts";
import { renderTokensCss } from "@/lib/tokens/renderCss";

const words = (s: string) => s.trim().split(/\s+/).length;

describe("content", () => {
  it("has a caption and a Go deeper panel for every scene", () => {
    for (const id of SCENE_IDS) {
      expect(CAPTIONS[id]).toBeDefined();
      expect(DEEPER[id].paragraphs.length).toBeGreaterThan(0);
    }
  });

  it("keeps every caption sentence to 20 words or fewer", () => {
    for (const id of SCENE_IDS) expect(words(CAPTIONS[id].sentence), id).toBeLessThanOrEqual(20);
  });

  it("cites only facts that exist, and every fact cites sources that exist", () => {
    const cited = [...SCENE_IDS.flatMap((id) => CAPTIONS[id].facts), ...SCENE_IDS.flatMap((id) => DEEPER[id].paragraphs.flatMap((p) => p.facts))];
    for (const f of cited) expect(FACTS, f).toHaveProperty(f);
    for (const [id, fact] of Object.entries(FACTS) as [string, Fact][]) {
      for (const s of fact.sources) expect(SOURCES, `${id} → ${s}`).toHaveProperty(s);
      if (fact.status === "simplified" || fact.status === "general-knowledge") expect(fact.note ?? fact.sources.length, id).toBeTruthy();
    }
  });

  it("keeps the Cloud API and read-receipt exceptions out of the main captions (owner's rule)", () => {
    for (const id of SCENE_IDS) {
      const c = `${CAPTIONS[id].headline} ${CAPTIONS[id].sentence}`.toLowerCase();
      expect(c).not.toMatch(/cloud api|read receipts? (are |is )?off|turned off/);
    }
  });

  it("never claims statistics, latency or server names", () => {
    const all = JSON.stringify({ CAPTIONS, DEEPER, EXPERIMENTS });
    expect(all).not.toMatch(/\b\d+\s?(ms|milliseconds|billion|million)\b/i);
  });
});

describe("design tokens", () => {
  it("styles/tokens.css matches config/tokens.ts (run `npm run tokens`)", () => {
    expect(readFileSync("styles/tokens.css", "utf8")).toBe(renderTokensCss(tokens));
  });
});
