import { create } from "zustand";

import type { TestResult } from "../schemas/results";
import type { TestKind } from "../schemas/session";

export type RunPhase = "ready" | "running" | "stopped" | "lost" | "error";

export type RunningTest = {
  kind: TestKind;
  index: number;
  total: number;
  elapsed_s: number;
  duration_s: number;
  live_value: number | null;
};

export type RouteRun = {
  running: boolean;
  cycles: number;
  started_at: string | null;
  last_cycle_at: string | null;
  distance_m: number;
};

export type TestRunState = {
  status: "idle" | "loading" | "ready";
  results: TestResult[];
  selectedPointId: string | null;
  running: RunningTest | null;
  phase: RunPhase;
  lostAt: string | null;
  stoppedKind: TestKind | null;
  justDone: string | null;
  route: RouteRun;
  selectPoint: (pointId: string) => void;
  reset: () => void;
};

export const IDLE_ROUTE: RouteRun = {
  running: false,
  cycles: 0,
  started_at: null,
  last_cycle_at: null,
  distance_m: 0,
};

const INITIAL = {
  status: "idle" as const,
  results: [],
  selectedPointId: null,
  running: null,
  phase: "ready" as RunPhase,
  lostAt: null,
  stoppedKind: null,
  justDone: null,
  route: IDLE_ROUTE,
};

export const useTestRunStore = create<TestRunState>((set) => ({
  ...INITIAL,
  selectPoint: (selectedPointId) =>
    set({ selectedPointId, phase: "ready", lostAt: null, justDone: null }),
  reset: () => set(INITIAL),
}));
// K5's test-run store: the session's results, the selected point, the running test and its progress, a stop or lost signal, and the route.
