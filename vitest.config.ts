import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Windows: started from a lowercase drive letter ("d:\…", as VS Code and Git Bash open it), Vitest loads its own
// module twice under two file URLs and every file fails before a test runs. Normalise it (fix from the portfolio).
const cwd = process.cwd();
if (process.platform === "win32" && /^[a-z]:/.test(cwd)) process.chdir(cwd.charAt(0).toUpperCase() + cwd.slice(1));

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  test: { environment: "node", include: ["tests/unit/**/*.test.ts"] },
});
