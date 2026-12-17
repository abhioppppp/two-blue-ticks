import type { DesignTokens } from "../../config/tokens.ts";

/** camelCase to kebab-case ("amberInk" → "amber-ink"). */
export function kebab(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

/** Renders the Tailwind v4 theme for the tokens. Pure, so the drift test can compare it with styles/tokens.css. */
export function renderTokensCss(t: DesignTokens): string {
  const lines: string[] = ["/* Generated from config/tokens.ts by `npm run tokens`. Do not edit by hand. */", "", "@theme {"];
  for (const [name, value] of Object.entries({ ...t.meaning, ...t.neutral })) lines.push(`  --color-${kebab(name)}: ${value};`);
  for (const [name, value] of Object.entries(t.daylight)) lines.push(`  --color-${kebab(name)}: ${value};`);
  lines.push("");
  for (const [name, value] of Object.entries(t.typeScale)) lines.push(`  --text-${name}: ${value}rem;`);
  lines.push("");
  for (const [name, value] of Object.entries(t.radii)) lines.push(`  --radius-${name}: ${value === 999 ? "999px" : `${value}rem`};`);
  lines.push("");
  for (const [name, px] of Object.entries(t.breakpoints)) lines.push(`  --breakpoint-${name}: ${px / 16}rem;`);
  lines.push("");
  for (const [name, m] of Object.entries(t.motion)) lines.push(`  --ease-${kebab(name)}: ${m.css};`);
  lines.push("}", "", "@theme inline {");
  lines.push("  --font-display: var(--font-bricolage), ui-sans-serif, system-ui, sans-serif;");
  lines.push("  --font-sans: var(--font-atkinson), var(--font-noto-deva), var(--font-noto-taml), ui-sans-serif, system-ui, sans-serif;");
  lines.push("  --font-mono: var(--font-jetbrains), ui-monospace, monospace;");
  lines.push("}", "", ":root {");
  for (const [name, m] of Object.entries(t.motion)) lines.push(`  --duration-${kebab(name)}: ${m.ms}ms;`);
  lines.push("}", "");
  return lines.join("\n");
}
