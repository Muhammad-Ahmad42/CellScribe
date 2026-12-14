export interface SeedRunScope {
  cells: {
    kind: "all" | "group" | "list";
    group_id: string | null;
    group_name: string | null;
  };
  cell_ids: number[] | null;
  excluded_cell_ids: number[];
  kpi_slots: number[] | null;
  trigger: "manual" | "email" | "schedule";
}

export interface SeedRun {
  id: string;
  workspace: string;
  kind: "daily" | "ad_hoc" | "verification";
  scope_kind: "day" | "scoped";
  day: string;
  scope: SeedRunScope;
  state: "running" | "done" | "failed" | "cancelled" | "superseded";
  failed_step: string | null;
  health_score: number | null;
  superseded_by: string | null;
  started_at: string;
  finished_at: string | null;
  cell_count: number;
  job_id: number | null;
}

export interface SeedRunStep {
  workspace: string;
  run: string;
  key: string;
  state: "waiting" | "running" | "done" | "failed" | "not_run";
  started_at: string | null;
  finished_at: string | null;
  figure: { value: number; of: number | null; unit: string } | null;
  warnings: never[];
  failure: Readonly<Record<string, unknown>> | null;
  done_by_load: boolean;
}

export interface SeedRunLoad {
  workspace: string;
  run: string;
  load: string;
}

export interface SeedRuns {
  workspace: string;
  viewer: string;
  listRuns: unknown;
  getRun: unknown;
  jobRunId: string;
}

// The shapes of the 5.3 records in the seed file: runs, their steps and the loads they read, and the run answers to match.
