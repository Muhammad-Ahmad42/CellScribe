import type { Deployment } from "../schemas/deployment-schema";

const connected: Deployment = {
  version: "1.4.2",
  mode: "connected",
  model: { name: "Gemma 4", runtime: "ollama" },
  updates: [{ version: "1.5.0", released_at: "2026-11-10T00:00:00Z" }],
  checked_at: "2026-11-18T03:00:00Z",
  stale: false,
};

export const deploymentFixtures = {
  deploymentConnected: connected,
  deploymentUpToDate: { ...connected, updates: [] },
  deploymentAirGapped: {
    ...connected,
    mode: "air_gapped",
    model: { name: "Qwen3", runtime: "vllm" },
    updates: [],
    checked_at: null,
  },
  deploymentStale: {
    ...connected,
    checked_at: "2026-11-15T03:00:00Z",
    stale: true,
  },
} satisfies Record<string, Deployment>;

export type DeploymentFixture = keyof typeof deploymentFixtures;
// The deployment fixtures of J17 (J17 §6): connected with one update, up to date, air-gapped, and stale.
