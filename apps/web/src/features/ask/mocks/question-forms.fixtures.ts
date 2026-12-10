import type { Answer, IssueCitation } from "../schemas/question";
import {
  answerIssueNr0412 as base,
  ISSUE_NR0412,
  LOAD_17_NOV,
} from "./questions.fixtures";

const [issue, cell] = base.citations as [IssueCitation, Answer["citations"][1]];

const plain = {
  segments: [],
  confidence: null,
  number_check: null,
} satisfies Partial<Answer>;

export const answerNotEnoughData: Answer = {
  ...base,
  text: "Does NR_0412_2 drop every evening?",
  status: "not_enough_data",
  segments: base.segments.slice(0, 4),
  number_check: { matched: 2, total: 2, mismatches: [] },
  confidence: null,
  not_enough_data: {
    reason:
      "The files hold daily data only, so CellScribe cannot confirm an evening pattern.",
  },
};

export const answerFactsOnly: Answer = {
  ...base,
  ...plain,
  status: "facts_only",
  facts_only: { reason: "number_check" },
};

export const answerHeldNoModel: Answer = {
  ...answerFactsOnly,
  facts_only: { reason: "model_unavailable" },
};

export const answerFailed: Answer = {
  ...base,
  ...plain,
  status: "failed",
  steps: base.steps.slice(0, 3),
  facts: [],
  data_used: [],
  not_checked: [],
  citations: [],
  trace_id: "a1c3e5f7b9d24f6081a3c5e7f9b1d3e5",
};

export const answerStale: Answer = {
  ...base,
  stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
};

export const answerPartial: Answer = {
  ...base,
  partial: {
    files_loaded: 3,
    files_expected: 4,
    load_id: LOAD_17_NOV,
    missing: ["Alarm data"],
  },
};

const otherIssue: IssueCitation = {
  kind: "issue",
  id: "019a8c3e-6a23-7c51-9e2f-3e8f5b7c9f02",
  cell_name: "NR_0413_1",
  kpi_name: "PSCell change success",
  day: "2026-11-17",
  note: {
    id: "019a8c41-8c33-7d44-9e55-af66b077c802",
    version: 2,
    allowed_actions: ["edit"],
    withheld_actions: [],
  },
};

export const answerManyNotes: Answer = {
  ...base,
  citations: [
    issue,
    otherIssue,
    cell,
    {
      kind: "document",
      id: "019a8e40-1a2b-7c3d-8e4f-5a6b7c8d9e01",
      title: "Transport fault handling procedure",
    },
  ],
};

export const answerNoteSent: Answer = {
  ...base,
  citations: [
    {
      ...issue,
      note: issue.note && {
        ...issue.note,
        allowed_actions: [],
        withheld_actions: [
          {
            action: "edit",
            code: "already_sent",
            reason: "This note went out in the 17 Nov report.",
            required_roles: [],
          },
        ],
      },
    },
    cell,
  ],
};

export const answerNoNote: Answer = {
  ...base,
  issue_id: null,
  citations: [cell],
};

export const answerRunningSteps: Answer["steps"] = base.steps.map(
  (step, index) => ({
    ...step,
    state: index < 2 ? "done" : index === 2 ? "current" : "to_do",
  }),
);

export { ISSUE_NR0412 };
// Mock only: D11's other answers (D11 §6, §8): not enough data, held back twice, failed, stale, partial, and the notes it may target.
