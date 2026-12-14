import type { TestResult } from "../schemas/results";
import type { TestKind, VisitContext } from "../schemas/session";
import { isPointDone, isPointStarted } from "./run-plan";

export type RunInputs = {
  context: VisitContext;
  results: TestResult[];
  tests: TestKind[];
  phase: "ready" | "running" | "stopped" | "lost" | "error";
  selectedPointId: string | null;
  justDone: string | null;
  routeRunning: boolean;
  starting: boolean;
  signalBack: boolean;
};

export type CardState =
  | { kind: "starting" }
  | { kind: "idle" }
  | { kind: "saved" }
  | { kind: "running" }
  | { kind: "routeReady" }
  | { kind: "noPoints" }
  | { kind: "allDone"; m: number }
  | { kind: "pointDone"; k: number; next: number; distance_m: number }
  | { kind: "ready"; k: number; m: number; distance_m: number }
  | { kind: "halted"; k: number; signalBack: boolean; lost: boolean };

export type BarState =
  | "startSession"
  | "ready"
  | "running"
  | "allDone"
  | "rest"
  | "lostOnly"
  | "route"
  | "routeRunning";

export function cardFor(input: RunInputs): CardState {
  const { context, results, tests } = input;
  const points = context.points;
  const selected = points.find((point) => point.id === input.selectedPointId);
  if (input.starting) return { kind: "starting" };
  if (!context.session) return { kind: "idle" };
  if (context.session.state === "saved" || context.session.state === "synced")
    return { kind: "saved" };
  if (input.phase === "running") return { kind: "running" };
  if (context.plan?.mode === "route") return { kind: "routeReady" };
  if (points.length === 0) return { kind: "noPoints" };
  if (input.phase === "stopped" || input.phase === "lost")
    return {
      kind: "halted",
      k: selected?.number ?? 1,
      signalBack: input.signalBack,
      lost: input.phase === "lost",
    };
  if (points.every((point) => isPointDone(results, point.id, tests)))
    return { kind: "allDone", m: points.length };
  const done = points.find((point) => point.id === input.justDone);
  if (done && selected && selected.id !== done.id)
    return {
      kind: "pointDone",
      k: done.number,
      next: selected.number,
      distance_m: selected.distance_m,
    };
  return {
    kind: "ready",
    k: selected?.number ?? 1,
    m: points.length,
    distance_m: selected?.distance_m ?? 0,
  };
}

export function barFor(card: CardState, routeRunning: boolean): BarState {
  if (routeRunning) return "routeRunning";
  switch (card.kind) {
    case "saved":
    case "idle":
      return "startSession";
    case "running":
      return "running";
    case "routeReady":
      return "route";
    case "allDone":
      return "allDone";
    case "halted":
      return card.lost && !card.signalBack ? "lostOnly" : "rest";
    default:
      return "ready";
  }
}
export function blockedBy(
  canRecord: boolean,
  server: VisitContext["environment"]["server"],
): "viewOnly" | "noServerReason" | "passReason" | null {
  if (!canRecord) return "viewOnly";
  if (!server) return "noServerReason";
  return server.state === "expired" ? "passReason" : null;
}

export function pointStateOf(
  results: TestResult[],
  tests: TestKind[],
  pointId: string,
  selectedId: string | null,
): "done" | "next" | "waiting" | "stopped" {
  if (isPointDone(results, pointId, tests)) return "done";
  if (pointId === selectedId) return "next";
  return isPointStarted(results, pointId) ? "stopped" : "waiting";
}
// What K5 shows from the run's state: the current test card's line and the action bar's buttons, from starting to all points done.
