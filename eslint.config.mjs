import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // three.js objects are mutable by design: R3F code changes cameras, materials and textures inside `useFrame`
    // and effects (the documented pattern, and the only way to animate without React state per frame). The React
    // Compiler's immutability rule cannot tell these apart from React values, so it is off for canvas code only.
    files: ["components/canvas/**/*.tsx"],
    rules: { "react-hooks/immutability": "off" },
  },
  globalIgnores([".next/**", "out/**", "next-env.d.ts", "playwright-report/**", "test-results/**", ".claude/**", "docs/**"]),
]);
