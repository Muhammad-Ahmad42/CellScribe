import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
    environment: "node",
    testTimeout: 20000,
  },
});
// The emails package's Vitest setup: render tests in Node; the accessibility test opts into jsdom per file.
