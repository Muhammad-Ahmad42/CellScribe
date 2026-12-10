import type { CellDetail } from "../lib/cell-page-types";

export const CELL_NR04122 = 4182;
export const ISSUE_NR04122 = "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01";
export const ISSUE_SGNB = "019a8c3e-6a23-7c51-8d2f-3e8a5b7c9f02";
export const AS_OF = "2026-11-17";

const NORTH_REGION = {
  id: "019a6f41-8d32-7e4f-8a5b-2d3e4f5a6b71",
  name: "North region",
  kind: "region",
} as const;
const NORTH_CLUSTER = {
  id: "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a60",
  name: "North cluster",
  kind: "cluster",
} as const;

const PSCELL = {
  code: "pscell_change_sr",
  name: "PSCell change success",
  unit: "%",
  better: "higher",
} as const;
const SGNB = {
  code: "sgnb_add_sr",
  name: "SgNB addition success",
  unit: "%",
  better: "higher",
} as const;

const site = (code: string, lat: number | null, lon: number | null) => ({
  id: `019a6f45-1b2c-7d3e-8f4a-5b6c7d8e${code.padStart(4, "0")}`,
  code,
  lat,
  lon,
});

export const cellNr04122: CellDetail = {
  id: CELL_NR04122,
  name: "NR_0412_2",
  rat: "NR",
  band: "n78",
  sector: 2,
  pci: 226,
  azimuth_deg: 120,
  site: site("0412", 24.7136, 46.6753),
  groups: [NORTH_REGION, NORTH_CLUSTER],
  first_seen: "2026-09-04",
  last_seen: AS_OF,
  state: "critical",
  as_of_day: AS_OF,
  granularity: "hourly",
  open_issues: [
    {
      id: ISSUE_NR04122,
      kpi: PSCELL,
      value: 51.5,
      normal: 74.5,
      missing_reason: null,
      severity: "critical",
    },
    {
      id: ISSUE_SGNB,
      kpi: SGNB,
      value: 91.2,
      normal: 97.6,
      missing_reason: null,
      severity: "major",
    },
  ],
  stale: null,
  version: 2,
};

type Neighbour = [number, string, string, CellDetail["state"]];

export const NEIGHBOUR_CELLS: readonly Neighbour[] = [
  [4181, "NR_0412_1", "0412", "normal"],
  [4187, "NR_0413_3", "0413", "major"],
  [4190, "NR_0415_1", "0415", "no_data"],
  [4183, "NR_0412_3", "0412", "normal"],
  [4189, "NR_0414_2", "0414", "minor"],
  [5182, "NR_0416_1", "0416", "normal"],
];

function neighbourCell([id, name, code, state]: Neighbour): CellDetail {
  const sector = Number(name.slice(-1));
  return {
    ...cellNr04122,
    id,
    name,
    sector,
    pci: 200 + (id % 100),
    azimuth_deg: id === 4181 ? null : sector * 120 - 120,
    site: code === "0413" ? site(code, null, null) : site(code, 24.71, 46.67),
    first_seen: "2026-08-21",
    state,
    open_issues: [],
    version: 1,
  };
}

const cells = new Map<number, CellDetail>([
  [CELL_NR04122, cellNr04122],
  ...NEIGHBOUR_CELLS.map((entry): [number, CellDetail] => [
    entry[0],
    neighbourCell(entry),
  ]),
]);

export function cellById(id: number): CellDetail | null {
  return cells.get(id) ?? null;
}

export const cellStale: CellDetail = {
  ...cellNr04122,
  stale: { last_file_at: "2026-11-16T03:12:00Z", usual_at: "06:00" },
};

export const ASSIGNED_CELLS: readonly number[] = [CELL_NR04122, 4181];
// D5's cells (D5 §6): NR_0412_2 with D4's values, its six neighbours, and the stale form; the cells a field engineer holds.
