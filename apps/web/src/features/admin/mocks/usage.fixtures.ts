import type { UsageReport, UsageRow } from "../schemas/usage-schema";

const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const SOUTH = "019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35";
const PERIODS = ["2026-11", "2026-10", "2026-09"];

const row = (
  workspace_id: string,
  workspace_name: string,
  counts: [number, number, number],
): UsageRow => ({
  workspace_id,
  workspace_name,
  active_cells: counts[0],
  reports: counts[1],
  model_tokens: counts[2],
  missing_reason: null,
});

const report = (
  period: string,
  north: [number, number, number],
  south: [number, number, number],
): UsageReport => ({
  period,
  periods: PERIODS,
  data: [row(NORTH, "North region", north), row(SOUTH, "South region", south)],
  totals: {
    active_cells: north[0] + south[0],
    reports: north[1] + south[1],
    model_tokens: north[2] + south[2],
  },
  complete: true,
  counted_to: null,
});

export const usageSample: UsageReport = {
  ...report("2026-11", [956, 31, 184200], [640, 21, 117200]),
  counted_to: "2026-11-17",
};

export const usageByPeriod: Record<string, UsageReport> = {
  "2026-11": usageSample,
  "2026-10": report("2026-10", [940, 29, 170000], [610, 18, 101500]),
  "2026-09": report("2026-09", [900, 27, 150400], [590, 16, 90100]),
};

export const usagePartial: UsageReport = {
  ...usageSample,
  data: [
    usageSample.data[0]!,
    {
      ...usageSample.data[1]!,
      reports: null,
      model_tokens: null,
      missing_reason: { code: "not_counted", text: "Not counted yet" },
    },
  ],
  totals: { active_cells: 1596, reports: 31, model_tokens: 184200 },
  complete: false,
  counted_to: "2026-11-16",
};

export const usageEmpty: UsageReport = {
  period: "2026-11",
  periods: [],
  data: [],
  totals: { active_cells: 0, reports: 0, model_tokens: 0 },
  complete: true,
  counted_to: null,
};
// The usage fixtures of J18 (J18 §6): three months for two workspaces, a partial month with a figure not counted, and none.
