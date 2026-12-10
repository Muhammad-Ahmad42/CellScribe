import type {
  CellState,
  NetworkSite,
  SiteCell,
  SitePage,
} from "../schemas/network-health-schema";
import { HEALTH_LOAD_ID } from "./network-health-heatmap.fixtures";

const SITE_COUNT = 56;
const NO_COORDINATES = new Set([19, 33, 47]);
const AZIMUTHS = [0, 120, 240] as const;
const STATES: readonly CellState[] = [
  "major",
  "minor",
  "normal",
  "normal",
  "normal",
  "minor",
  "no_data",
  "normal",
];
const RANK: Record<CellState, number> = {
  critical: 0,
  major: 1,
  minor: 2,
  normal: 3,
  no_data: 4,
};

const hex = (value: number, length: number) =>
  value.toString(16).padStart(length, "0");

const KNOWN_ISSUES = [
  "019a8c3e-6a23-7c41-8d2f-3e8a5b7c9f02",
  "019a8c3e-7b34-7d52-9e30-4f9b6c8daf03",
  "019a8c3e-8c45-7e63-a041-50ac7d9eb004",
  "019a8c3e-9d56-7f74-b152-61bd8eafc105",
  "019a8c3e-ae67-7085-8263-72ce9fb0d206",
  "019a8c3e-bf78-7196-9374-83dfa0c1e307",
];
const NR_0412_2_ISSUE = "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01";

function issueOf(site: number, sector: number) {
  if (site === 412 && sector === 2) return NR_0412_2_ISSUE;
  return KNOWN_ISSUES[(site + sector) % KNOWN_ISSUES.length] ?? NR_0412_2_ISSUE;
}

function cellOf(site: number, sector: number, state: CellState): SiteCell {
  const code = String(site).padStart(4, "0");
  const open = state !== "normal" && state !== "no_data";
  return {
    id: site === 412 ? 4180 + sector : 5000 + site * 3 + sector,
    name: `NR_${code}_${sector}`,
    band: site % 5 === 0 ? "n41" : "n78",
    azimuth_deg: site % 7 === 0 ? null : (AZIMUTHS[sector - 1] ?? null),
    state,
    top_issue_id: open ? issueOf(site, sector) : null,
  };
}

function cellsOf(site: number, index: number): SiteCell[] {
  if (site === 412) {
    return [
      cellOf(site, 2, "critical"),
      cellOf(site, 1, "normal"),
      cellOf(site, 3, "minor"),
    ].sort((a, b) => a.name.localeCompare(b.name));
  }
  const count = (index % 3) + 1;
  return Array.from({ length: count }, (_, at) =>
    cellOf(site, at + 1, STATES[(index + at) % STATES.length] ?? "normal"),
  );
}

function worstOf(cells: readonly SiteCell[]): CellState {
  return cells.reduce<CellState>(
    (worst, cell) => (RANK[cell.state] < RANK[worst] ? cell.state : worst),
    "no_data",
  );
}

function siteOf(index: number): NetworkSite {
  const number = index === 0 ? 412 : 100 + index * 7;
  const cells = cellsOf(number, index);
  const placed = !NO_COORDINATES.has(index);
  return {
    id: `019a6f45-1b2c-7d3e-8f4a-${hex(number, 12)}`,
    code: String(number).padStart(4, "0"),
    lat: placed ? Number((24.7136 + Math.sin(index) * 0.06).toFixed(4)) : null,
    lon: placed ? Number((46.6753 + Math.cos(index) * 0.08).toFixed(4)) : null,
    state: worstOf(cells),
    cell_count: cells.length,
    cells,
  };
}

const sites = Array.from({ length: SITE_COUNT }, (_, index) =>
  siteOf(index),
).sort((a, b) => RANK[a.state] - RANK[b.state]);

const base: SitePage = {
  data: sites,
  next_cursor: null,
  total: SITE_COUNT,
  day: "2026-11-17",
  without_coordinates: NO_COORDINATES.size,
  group: null,
  ignored_filters: [],
  partial: null,
  stale: null,
};

export const sitesFixtures = {
  sitesNorth: base,
  sitesEmpty: {
    ...base,
    data: [],
    total: 0,
    day: null,
    without_coordinates: 0,
  } satisfies SitePage,
  sitesPartial: {
    ...base,
    partial: {
      files_loaded: 3,
      files_expected: 4,
      load_id: HEALTH_LOAD_ID,
      missing: ["Alarm data"],
    },
  } satisfies SitePage,
  sitesStale: {
    ...base,
    stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
  } satisfies SitePage,
};
// Mock only: D6's sites (D6 §6): 56 worst first, 0412 on top with three cells, three without coordinates; empty, partial, stale.
