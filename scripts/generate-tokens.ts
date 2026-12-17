/** Writes styles/tokens.css from config/tokens.ts. Run with `npm run tokens` (Node's built-in type stripping). */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { tokens } from "../config/tokens.ts";
import { renderTokensCss } from "../lib/tokens/renderCss.ts";

const outFile = fileURLToPath(new URL("../styles/tokens.css", import.meta.url));
mkdirSync(fileURLToPath(new URL("../styles/", import.meta.url)), { recursive: true });
writeFileSync(outFile, renderTokensCss(tokens), "utf8");
console.log(`Wrote ${outFile}`);
