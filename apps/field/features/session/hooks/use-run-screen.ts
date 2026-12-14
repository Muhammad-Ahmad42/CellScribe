import { useTranslations } from "use-intl";

import { barFor, blockedBy, cardFor, pointStateOf } from "../lib/run-view";
import { isPointDone, latestFor, orderedTests } from "../lib/run-plan";
import type { TestKind, VisitContext } from "../schemas/session";
import { useRadioReading } from "./use-live-radio";
import { useCanRecord, usePermissionSteps } from "./use-session";
import {
  useRoute,
  useRunPhase,
  useRunResults,
  useRunningTest,
} from "./use-test-run";

export function useRunScreen(context: VisitContext) {
  const t = useTranslations("session.runActions");
  const results = useRunResults();
  const run = useRunPhase();
  const route = useRoute();
  const running = useRunningTest();
  const steps = usePermissionSteps();
  const canRecord = useCanRecord();
  const signalBack = useRadioReading()?.serving != null;
  const tests = orderedTests(context.plan?.tests ?? []);
  const starting = steps.starting;
  const routeRunning = route.running;
  const input = { context, results, tests, ...run, routeRunning, starting };
  const card = cardFor({ ...input, signalBack });
  const blocked = blockedBy(canRecord, context.environment.server);
  const selectedId = run.selectedPointId;
  return {
    card,
    bar: barFor(card, route.running),
    blocked: blocked ? t(blocked) : null,
    viewOnly: !canRecord,
    selected: context.points.find((point) => point.id === selectedId) ?? null,
    running,
    route,
    run,
    tests,
    pointState: (pointId: string) =>
      pointStateOf(results, tests, pointId, selectedId),
    resultFor: (kind: TestKind) => latestFor(results, selectedId ?? "", kind),
    untested: context.points.filter((p) => !isPointDone(results, p.id, tests))
      .length,
  };
}
// K5's view model: the current test card and action bar from the run's state, what blocks a start, and each point's and test's state.
