import { location } from "../services";
import { useFieldSessionStore } from "./session-store";
import { armTests, runAt, stopTests } from "./test-run-actions";
import { IDLE_ROUTE, useTestRunStore } from "./test-run-store";

const run = () => useTestRunStore.getState();
const patch = useTestRunStore.setState;
const now = () => new Date().toISOString();

async function cycle(startedAt: string): Promise<boolean> {
  const number = run().route.cycles + 1;
  patch({ selectedPointId: `cycle-${number}` });
  const outcome = await runAt(`cycle-${number}`);
  if (outcome === "error") return false;
  const distance_m = await location.distanceSince(startedAt);
  const route = run().route;
  patch({
    route: { ...route, cycles: number, last_cycle_at: now(), distance_m },
  });
  return route.running;
}

export async function startRoute(): Promise<void> {
  if (run().route.running) return;
  const started = now();
  armTests();
  patch({
    phase: "running",
    route: { ...IDLE_ROUTE, running: true, started_at: started },
  });
  while (await cycle(started));
  patch({ phase: run().phase === "error" ? "error" : "ready", running: null });
  const cycles = run().route.cycles;
  useFieldSessionStore
    .getState()
    .tell({ key: "routeStopped", values: { n: cycles }, tone: "status" });
}

export function stopRoute(): void {
  patch({ route: { ...run().route, running: false } });
  stopTests();
}
// K5's route: the script again and again while the engineer moves, counting cycles, distance and time, until "Stop the route".
