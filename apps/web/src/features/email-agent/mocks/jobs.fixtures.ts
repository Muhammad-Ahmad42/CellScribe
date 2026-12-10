import type { JobsSummary, QueueJob } from "../schemas/job-schema";

export const JOB_RUN_ID = "019a8d10-3c4b-7a5e-9f60-1b2c3d4e5f60";
export const JOB_LTE_LOAD_ID = "019a8d25-6f7a-7b8c-9d9e-0f1a2b3c4d01";
export const JOB_NR_LOAD_ID = "019a8d2f-6d7e-7f8a-9b9c-0d1e2f3a4b01";
export const JOB_EMAIL_ID = "019a8d31-2b3c-7d4e-8f5a-6b7c8d9e0f12";
export const JOB_REPORT_ID = "019a8d33-4c5d-7e6f-9a7b-8c9d0e1f2a34";

const base = {
  step: null,
  started_at: null,
  failed_at: null,
  file: null,
  target: null,
  failure: null,
  allowed_actions: [],
  withheld_actions: [],
} satisfies Partial<QueueJob>;

const waiting = (job: Partial<QueueJob> & Pick<QueueJob, "id" | "label">) =>
  ({
    ...base,
    state: "waiting",
    attempts: 0,
    max_attempts: 5,
    run_after: job.queued_at ?? "",
    queued_at: "",
    ...job,
  }) satisfies QueueJob;

const failedLoad = {
  ...base,
  id: "1838",
  label: "Load a file",
  step: "Read the files",
  state: "failed",
  attempts: 3,
  max_attempts: 3,
  run_after: "2026-11-18T05:12:00Z",
  queued_at: "2026-11-18T04:41:00Z",
  failed_at: "2026-11-18T05:12:00Z",
  file: { name: "KPI_LTE_18Nov.xlsx", load_id: JOB_LTE_LOAD_ID },
  target: { kind: "load", id: JOB_LTE_LOAD_ID },
  failure: { code: "attempts_exhausted", trace_id: "7f3a91c2" },
  allowed_actions: ["retry"],
} satisfies QueueJob;

const running = (job: Partial<QueueJob> & Pick<QueueJob, "id" | "label">) =>
  ({
    ...base,
    state: "running",
    attempts: 1,
    max_attempts: 5,
    run_after: job.started_at ?? "",
    queued_at: job.started_at ?? "",
    ...job,
  }) satisfies QueueJob;

const list: QueueJob[] = [
  failedLoad,
  running({
    id: "1842",
    label: "Load a file",
    step: "Check data health",
    started_at: "2026-11-18T05:34:00Z",
    file: { name: "KPI_NR_18Nov.xlsx", load_id: JOB_NR_LOAD_ID },
    target: { kind: "load", id: JOB_NR_LOAD_ID },
  }),
  running({
    id: "1843",
    label: "Analyse a day",
    step: "Rank by impact",
    started_at: "2026-11-18T05:36:00Z",
    target: { kind: "run", id: JOB_RUN_ID },
  }),
  running({
    id: "1841",
    label: "Write notes",
    step: "Write notes",
    started_at: "2026-11-18T05:38:00Z",
    target: { kind: "run", id: JOB_RUN_ID },
  }),
  waiting({
    id: "1849",
    label: "Receive a file",
    queued_at: "2026-11-18T05:26:00Z",
    run_after: "2026-11-18T05:26:00Z",
    file: { name: "KPI_TA_18Nov.xlsx", load_id: null },
  }),
  waiting({
    id: "1848",
    label: "Write notes",
    step: "Write notes",
    attempts: 1,
    queued_at: "2026-11-18T05:31:00Z",
    run_after: "2026-11-18T05:44:00Z",
    target: { kind: "run", id: JOB_RUN_ID },
  }),
  waiting({
    id: "1850",
    label: "Process an email",
    max_attempts: 3,
    queued_at: "2026-11-18T05:36:00Z",
    target: { kind: "email", id: JOB_EMAIL_ID },
  }),
  waiting({
    id: "1847",
    label: "Build a report",
    queued_at: "2026-11-18T05:37:00Z",
    target: { kind: "report", id: JOB_REPORT_ID },
  }),
];

const summary: JobsSummary = {
  running: 3,
  waiting: 4,
  failed: 1,
  oldest_waiting_at: "2026-11-18T05:26:00Z",
  files_in_progress: [
    {
      name: "KPI_NR_18Nov.xlsx",
      load_id: JOB_NR_LOAD_ID,
      step: "Check data health",
      since: "2026-11-18T05:34:00Z",
    },
    {
      name: "KPI_TA_18Nov.xlsx",
      load_id: null,
      step: "Receive a file",
      since: "2026-11-18T05:26:00Z",
    },
  ],
  checked_at: "2026-11-18T05:40:00Z",
};

const noRetry = (job: QueueJob): QueueJob => ({ ...job, allowed_actions: [] });

export const jobsFixtures = {
  list,
  summary,
  retryNotAllowed: list.map(noRetry),
  empty: { running: 0, waiting: 0, failed: 0 },
};
// F4's fixtures (F4 §6): eight jobs of the reference morning (3 running, 4 waiting, 1 failed), their summary, and the list without Retry.
