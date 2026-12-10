import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";
import type { ReactElement } from "react";

import { Toaster } from "@/components/feedback/toaster";
import { renderInPage } from "@/lib/reads/mocks/page-test-kit";

import { type ProgressWords, progressWords } from "../lib/progress-words";
import { type RunsWords, runsWords } from "../lib/runs-words";
import type { RunListItem, RunPage } from "../schemas/run-list-schema";
import type { RunStep } from "../schemas/run-parts-schema";
import type { Run } from "../schemas/run-schema";
import { readMessages } from "./analyses-test-kit";
import { runListFixtures } from "./run-list.fixtures";
import { runsFixtures } from "./runs.fixtures";

export { holdReferenceMorning, RUN, settled, WS } from "./analyses-test-kit";

export const testRunsWords = (): RunsWords =>
  runsWords(readMessages("analyses"));

export const testProgressWords = (): ProgressWords =>
  progressWords(readMessages("analyses"));

type Opening = { search?: string; onUrlUpdate?: OnUrlUpdateFunction };

export function renderWithUrl(ui: ReactElement, opening: Opening = {}) {
  const { search = "", onUrlUpdate } = opening;
  return renderInPage(
    <NuqsTestingAdapter
      hasMemory
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      {ui}
      <Toaster label="Message" regionLabel="Messages" />
    </NuqsTestingAdapter>,
  );
}

export function pageOf(
  data: readonly RunListItem[],
  more: Partial<RunPage> = {},
): RunPage {
  return { ...runListFixtures.list, data: [...data], ...more };
}

export function withSteps(run: Run, steps: Run["steps"]): Run {
  return { ...run, steps };
}

const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";

export function retryableFailure(): Run {
  const steps = runsFixtures.running.steps.map((step, index): RunStep => {
    if (index === 3) {
      const reason = {
        code: "attempts_exhausted" as const,
        text: "Stopped after 3 attempts.",
        file_name: null,
        load_id: null,
        rows_rejected: null,
        attempts: 3,
        trace_id: TRACE,
      };
      return { ...step, state: "failed", finished_at: step.started_at, reason };
    }
    return index > 3 ? { ...step, state: "not_run" } : step;
  });
  return {
    ...runsFixtures.running,
    state: "failed",
    steps,
    failure: "Stopped after 3 attempts.",
    allowed_actions: ["retry"],
  };
}
// Test kit for E1 and E5: their words from the message file, a page rendered with an address, a list page and a run with other steps.
