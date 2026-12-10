import type {
  GroupPage,
  KpiPage,
  LoadDay,
  LoadDayPage,
} from "../schemas/start-reads-schema";
import { NORTH_CLUSTER_ID } from "./run-commands.fixtures";

const NEWEST = Date.parse("2026-11-17T00:00:00Z");
const DAY_MS = 86_400_000;
const DAYS = 30;
const RUN_17_NOV = "019a8c3a-4e65-7f76-b087-c19daebfc005";
const RUN_16_NOV = "019a8778-8c9d-7e0f-a1b2-c3d4e5f6a7b8";
const FAILED_DAY = "2026-11-09";
const HEALTH = [92, 95, 90, 88, 94, 91, 86, 93, 89, 96];

function runId(index: number) {
  if (index === 0) return RUN_17_NOV;
  if (index === 1) return RUN_16_NOV;
  const tail = String(index).padStart(4, "0");
  return `019a8700-${tail}-7a00-8b00-0c0d0e0f${tail}`;
}

function loadDay(index: number): LoadDay {
  const day = new Date(NEWEST - index * DAY_MS).toISOString().slice(0, 10);
  const state = day === FAILED_DAY ? "failed" : "done";
  return {
    day,
    file_count: 4,
    cells_reported: 944 + (index % 12),
    cells_expected: 956,
    health_score: HEALTH[index % HEALTH.length] ?? null,
    run: { id: runId(index), state },
  };
}

const recent: LoadDayPage = {
  data: Array.from({ length: DAYS }, (_, index) => loadDay(index)),
  next_cursor: null,
  allowed_actions: ["start", "upload"],
  withheld_actions: [],
};

const none: LoadDayPage = { ...recent, data: [] };

const groups: GroupPage = {
  data: [
    {
      id: "019a6f41-8d32-7e4f-8a5b-2d3e4f5a6b71",
      kind: "region",
      name: "Central",
      cell_count: 318,
    },
    {
      id: NORTH_CLUSTER_ID,
      kind: "cluster",
      name: "North cluster",
      cell_count: 214,
    },
    {
      id: "019a6f42-9e43-7f50-9b6c-3e4f5a6b7c82",
      kind: "cluster",
      name: "South cluster",
      cell_count: 187,
    },
  ],
  next_cursor: null,
};

const catalogue: KpiPage = {
  data: [
    ["availability", "Availability", "%", "higher"],
    ["rrc_setup_sr", "RRC setup success", "%", "higher"],
    ["call_drop_rate", "Call drop rate", "%", "lower"],
    ["ho_sr", "Handover success", "%", "higher"],
    ["pscell_change_sr", "PSCell change success", "%", "higher"],
    ["sgnb_add_sr", "SgNB addition success", "%", "higher"],
    ["dl_throughput", "Downlink throughput", "Mbps", "higher"],
  ].map(([code = "", name = "", unit = "", better], index) => ({
    slot: index + 1,
    code,
    name,
    unit,
    better: better === "lower" ? "lower" : "higher",
  })),
  next_cursor: null,
};

export const loadDaysFixtures = { recent, none };
export const groupsFixtures = { list: groups, none: { ...groups, data: [] } };
export const kpisFixtures = { catalogue };
// E2's read fixtures (E2 §6): 30 loaded days to 17 Nov 2026 with their runs, North's three groups and the seven KPIs.
