export type VisitRow = {
  id: string;
  state: string;
  downloaded_at: string;
  data: unknown;
};

export type SessionRow = {
  id: string;
  visit_id: string;
  state: string;
  started_at: string;
  stopped_at: string | null;
  synced_at: string | null;
  data: unknown;
};

export type SampleRow = {
  id: string;
  session_id: string;
  taken_at: string;
  data: unknown;
};

export type ResultRow = {
  id: string;
  session_id: string;
  point_id: string;
  data: unknown;
};

export type MarkedPointRow = {
  id: string;
  session_id: string;
  number: number;
  data: unknown;
};

export type OutboxKind = "session" | "visit_finish";
export type OutboxState = "queued" | "failed" | "done";
export type OutboxStage = "session" | "samples" | "results" | "done";

export type OutboxFailure = {
  status: number;
  detail: string;
  trace_id: string;
  failed_at: string;
  stage: OutboxStage;
  from: number | null;
  to: number | null;
};

export type OutboxItem = {
  id: string;
  kind: OutboxKind;
  ref_id: string;
  visit_id: string;
  label: string;
  plan_name: string;
  state: OutboxState;
  stage: OutboxStage;
  attempts: number;
  next_try_at: string | null;
  created_at: string;
  done_at: string | null;
  samples_sent: number;
  results_sent: number;
  finished_at: string | null;
  failure: OutboxFailure | null;
};

export type MetaRow = { id: string; value: string };
// The rows the phone keeps: visits, sessions, samples, results, marked points, the outbox of uploads, and settings such as the sync cursor.
