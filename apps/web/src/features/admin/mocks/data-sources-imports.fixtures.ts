import type {
  TopologyImport,
  TopologyImportPage,
  TopologyRejectedRow,
} from "../schemas/data-sources-import-schema";

export const BAD_ROWS_MARK = "bad-rows";
const AZIZ = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
  name: "Muhammad Aziz",
};
const TOTALS = { sites: 318, cells: 956, groups: 6 };

const lastImport: TopologyImport = {
  id: "019a8d43-4d5e-7f6a-8b7c-8d9e0f1a2b34",
  file_name: "sites-north.xlsx",
  size_bytes: 1153434,
  state: "imported",
  started_at: "2026-11-18T04:55:00Z",
  finished_at: "2026-11-18T04:55:40Z",
  imported_by: AZIZ,
  sites: 318,
  cells: 956,
  groups: 6,
  rows_rejected: 0,
  reason: null,
};

const withRejects: TopologyImport = {
  ...lastImport,
  id: "019a8d43-4d5e-7f6a-8b7c-8d9e0f1a2b35",
  file_name: "sites-north-bad-rows.xlsx",
  sites: 316,
  cells: 952,
  rows_rejected: 4,
};

const page = (data: TopologyImport[]): TopologyImportPage => ({
  data,
  next_cursor: null,
  totals: data.length ? TOTALS : { sites: 0, cells: 0, groups: 0 },
});

const rejects: TopologyRejectedRow[] = [
  {
    row: 41,
    column: "Latitude",
    reason: {
      code: "missing_coordinates",
      text: "Latitude or longitude is missing",
    },
  },
  {
    row: 87,
    column: "Site",
    reason: { code: "missing_site", text: "The site code is missing" },
  },
  {
    row: 132,
    column: "Longitude",
    reason: {
      code: "bad_coordinates",
      text: "The coordinates are out of range",
    },
  },
  {
    row: 205,
    column: "Cell",
    reason: { code: "repeated_cell", text: "The same cell appears twice" },
  },
];

export const topologyImportsFixtures = {
  lastImport: page([lastImport]),
  none: page([]),
  withRejects: page([withRejects]),
  imported: lastImport,
  rejected: withRejects,
  rejects,
  progressScript: [20, 45, 70, 100],
  limits: { media_types: ["text/csv"], max_bytes: 52428800 },
};
// J7's site list fixtures (J7 §6): the last import, none yet, one with four rejected rows, and the upload's progress steps.
