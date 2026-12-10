export const SCENARIOS = [
  "default",
  "empty",
  "error",
  "partial",
  "slow",
  "no_permission",
  "stale",
] as const;

export type Scenario = (typeof SCENARIOS)[number];

export type Release = "mvp" | "v1" | "v2";

export interface MockControls {
  scenario: Scenario;
  overrides: Readonly<Record<string, Scenario>>;
  variants: Readonly<Record<string, string>>;
  rolePreset: string;
  workspaceId: string | null;
  release: Release;
  clock: string | null;
  sessionEndsInSeconds: number | null;
}

export const DEFAULT_CONTROLS: MockControls = {
  scenario: "default",
  overrides: {},
  variants: {},
  rolePreset: "manager",
  workspaceId: null,
  release: "v1",
  clock: null,
  sessionEndsInSeconds: null,
};

type Listener = (controls: MockControls) => void;

let current: MockControls = DEFAULT_CONTROLS;
const listeners = new Set<Listener>();

export function getMockControls(): MockControls {
  return current;
}

export function setMockControls(next: Partial<MockControls>) {
  current = { ...current, ...next };
  for (const listener of listeners) listener(current);
}

export function subscribeMockControls(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function scenarioFor(source: string): Scenario {
  return current.overrides[source] ?? current.scenario;
}

export function variantFor(source: string): string | null {
  return current.variants[source] ?? null;
}
// The mock controls the development toolbar sets and mock services read: scenario, overrides, role, workspace, release, clock.
