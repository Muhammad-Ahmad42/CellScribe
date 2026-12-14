import { signalFailure } from "@/lib/errors";
import { onMockControlsChanged, problemFixtures } from "@/lib/mock";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import { failNotFound, readNorth } from "../mocks/analyses-mock-reads";
import {
  analysesVariant,
  pickFixture,
  SOURCE,
} from "../mocks/analyses-mock-variant";
import { RUN_ID } from "../mocks/loads.fixtures";
import { withNoteDecision } from "../mocks/run-decisions";
import { runStateConflicts } from "../mocks/run-commands.fixtures";
import {
  listItemOf,
  runListFixtures,
  runListItems,
} from "../mocks/run-list.fixtures";
import { seededRuns } from "../mocks/run-list-seed";
import { NEWER_RUN_ID, runsFixtures } from "../mocks/runs.fixtures";
import { checkRequest, newRun, startedAnswer } from "../mocks/start-runs";
import {
  addStartedRun,
  cancelStartedRun,
  retryStartedRun,
  startedRun,
  startedRuns,
  subscribeStartedRuns,
} from "../mocks/started-runs";
import type {
  RunCommandAccepted,
  RunsStarted,
} from "../schemas/run-command-schema";
import type { RunListItem } from "../schemas/run-list-schema";
import type { Run } from "../schemas/run-schema";
import type { RunFilters, RunsService } from "./runs-service";

const { running, failed, superseded, noReport, notScored } = runsFixtures;
const { failedRetryable, stopping, cancelled, notEnoughData } = runsFixtures;
const { notesUnavailable } = runsFixtures;
const BY_VARIANT = {
  ...{ running, failed, superseded, noReport, notScored },
  ...{ failedRetryable, stopping, cancelled, notEnoughData },
  notesUnavailable,
};
const { empty, partial, stale } = runsFixtures;
const SHAPES = { empty, partial, stale };
const RUNNING = new Set(["queued", "running", "stopping"]);
const starts = createMockIdempotency<RunsStarted>();
const commands = createMockIdempotency<RunCommandAccepted>();

function run(runId: string): Run {
  if (analysesVariant() === "notFound") failNotFound();
  const mine = startedRun(runId);
  if (mine) return mine;
  if (runId === NEWER_RUN_ID) {
    return withNoteDecision({ ...runsFixtures.day17Nov, id: NEWER_RUN_ID });
  }
  if (runId !== RUN_ID) failNotFound();
  return withNoteDecision(pickFixture(BY_VARIANT, runsFixtures.day17Nov));
}

const START_FAILURES = {
  startFails: problemFixtures.unavailable,
  startTimesOut: problemFixtures.timeout,
  startRateLimited: problemFixtures.rateLimited,
} as const;

function failStart() {
  const chosen = analysesVariant();
  if (!chosen || !(chosen in START_FAILURES)) return;
  const problem = structuredClone(
    START_FAILURES[chosen as keyof typeof START_FAILURES],
  );
  signalFailure(problem, { url: null, method: null, source: SOURCE });
  throw problem;
}

function matches(item: RunListItem, { state, trigger, day }: RunFilters) {
  if (state === "running" && !RUNNING.has(item.state)) return false;
  if (state && state !== "running" && item.state !== state) return false;
  if (trigger?.length && !trigger.includes(item.trigger)) return false;
  return !day || item.day === day;
}

const PAGE_SIZE = 50;

function list(filters: RunFilters) {
  const all = [
    ...startedRuns().map(listItemOf),
    ...runListItems,
    ...seededRuns,
  ];
  const rows = all.filter((item) => matches(item, filters));
  const from = Number(filters.cursor ?? 0) || 0;
  const to = from + (filters.limit ?? PAGE_SIZE);
  const next_cursor = to < rows.length ? String(to) : null;
  return { ...runListFixtures.list, data: rows.slice(from, to), next_cursor };
}

function command(
  runId: string,
  change: (id: string) => Run | null,
  conflict: keyof typeof runStateConflicts,
) {
  if (!startedRun(runId)) {
    const fixture = run(runId);
    if (fixture.allowed_actions.length > 0) addStartedRun(fixture);
  }
  const changed = change(runId);
  if (changed) return { run: changed, job: { id: "1851" } };
  throw structuredClone(runStateConflicts[conflict]);
}

export const runsService: RunsService = {
  listRuns: (workspaceId, filters) =>
    readNorth(workspaceId, () => list(filters), {
      empty: runListFixtures.empty,
      stale: runListFixtures.stale,
      partial: runListFixtures.partial,
    }),
  getRun: (workspaceId, runId) =>
    readNorth(workspaceId, () => run(runId), runId === RUN_ID ? SHAPES : {}),
  startRuns: (workspaceId, request, { idempotencyKey }) =>
    readNorth(workspaceId, () =>
      starts.run(idempotencyKey, request, () => {
        failStart();
        const now = Date.now();
        const made = checkRequest(request).map((day) =>
          newRun(request, day, now),
        );
        made.forEach(addStartedRun);
        return startedAnswer(made);
      }),
    ),
  cancelRun: (workspaceId, runId, { idempotencyKey }) =>
    readNorth(workspaceId, () =>
      commands.run(idempotencyKey, { runId, act: "cancel" }, () =>
        command(runId, cancelStartedRun, "notCancellable"),
      ),
    ),
  retryRun: (workspaceId, runId, { idempotencyKey }) =>
    readNorth(workspaceId, () =>
      commands.run(idempotencyKey, { runId, act: "retry" }, () =>
        command(runId, retryStartedRun, "notRetryable"),
      ),
    ),
  subscribe: (listener) => {
    const controls = onMockControlsChanged(listener, SOURCE);
    const runs = subscribeStartedRuns(listener);
    return () => {
      controls();
      runs();
    };
  },
};
// The mock runs service: North's list with E1's filters, its runs and the ones started here, start with the API's checks, cancel, retry.
