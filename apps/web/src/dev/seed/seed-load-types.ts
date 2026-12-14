export interface SeedKpi {
  workspace: string;
  slot: number;
  code: string;
  name: string;
  unit: string;
  better: "higher" | "lower";
  agg: "ratio" | "sum" | "mean" | "max" | "min" | "availability";
  weight_slot: number | null;
  alarm_at: number | null;
}

export interface SeedGroup {
  id: string;
  workspace: string;
  kind: "region" | "cluster" | "vendor" | "custom";
  name: string;
}

export interface SeedSource {
  id: string;
  workspace: string;
  kind: "upload";
  name: string;
  created_at: string;
}

export interface SeedMapColumn {
  header: string;
  kind: string | null;
  slot: number | null;
}

export interface SeedColumnMap {
  id: string;
  workspace: string;
  source: string;
  version: number;
  vendor_pack: string | null;
  columns: SeedMapColumn[];
  saved_at: string;
}

export interface SeedUpload {
  id: string;
  workspace: string;
  source: string;
  name: string;
  media_type: string;
  size_bytes: number;
  sha256: string;
  state: "received" | "checking" | "loaded" | "failed";
  failure_code: "attempts_exhausted" | null;
  failure_trace: string | null;
  job_id: number | null;
  received_at: string;
}

export interface SeedLoad {
  id: string;
  workspace: string;
  file: string;
  source: string;
  column_map: string;
  state: "checking" | "loaded" | "failed";
  failure_code: "attempts_exhausted" | null;
  first_day: string | null;
  last_day: string | null;
  rows_read: number | null;
  rows_loaded: number | null;
  rows_rejected: number | null;
  cells_expected: number | null;
  cells_reported: number | null;
  health_score: number | null;
  slots: number[] | null;
  slash_zero: number;
  nil: number;
  started_at: string;
  finished_at: string | null;
}

export interface SeedHealth {
  workspace: string;
  source: string;
  day: string;
  score: number;
  expected: number;
  reported: number;
  usable: number;
  computed_at: string;
}

export interface SeedReads {
  workspace: string;
  viewer: string;
  listKpis: unknown;
  listGroups: unknown;
  listLoadDays: unknown;
}

// The shapes of the 5.2 records in the seed file: the KPI catalogue, groups, the upload source, its map, files, loads and health.
