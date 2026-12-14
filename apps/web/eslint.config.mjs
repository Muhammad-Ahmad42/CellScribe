import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

import { boundariesConfig } from "./lint/boundaries.mjs";
import { restrictionConfigs } from "./lint/restrictions.mjs";
import { tailwindConfigs } from "./lint/tailwind.mjs";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { settings: { next: { rootDir: import.meta.dirname } } },
  boundariesConfig,
  ...restrictionConfigs,
  ...tailwindConfigs,
  {
    files: ["**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    rules: { "no-console": "error" },
  },
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  globalIgnores([
    ".next/**",
    ".next-agents/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "playwright-report-live/**",
    "test-results/**",
    "test-results-live/**",
  ]),
]);
// ESLint for the web app: Next's rules, the 06d rules and the import boundaries.
