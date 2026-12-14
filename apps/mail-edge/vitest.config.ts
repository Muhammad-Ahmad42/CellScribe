import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { include: ["test/**/*.test.ts"], environment: "node" },
});
// The mail edge's Vitest setup: Node 22, which has Web Crypto and fetch built in.
